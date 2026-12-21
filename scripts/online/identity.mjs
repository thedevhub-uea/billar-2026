import { Buffer } from 'node:buffer';
import { createHash, createHmac, randomBytes, verify } from 'node:crypto';
import { z } from 'zod';

export const token = () => randomBytes(32).toString('hex');
export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const credential = z.string().regex(/^[a-f0-9]{64}$/);
export const roomCode = z.string().regex(/^[a-f0-9]{12}$/);
const claims = z.strictObject({
  iss: z.string().min(1).max(128),
  aud: z.string().min(1).max(256),
  sub: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
  jti: credential,
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
});

// Only a trusted gateway can issue an account assertion. It is never a browser message.
export function accountIdentity(header, policy, now) {
  if (
    !policy.key ||
    typeof header !== 'string' ||
    header.length > 1536 ||
    !/^[\w-]+\.[\w-]{86}$/.test(header)
  )
    throw Error('Identity');
  const [encoded, signature] = header.split('.');
  const data = Buffer.from(encoded, 'base64url');
  if (!verify(null, data, policy.key, Buffer.from(signature, 'base64url'))) throw Error('Identity');
  const c = claims.parse(JSON.parse(data.toString('utf8')));
  if (
    c.iss !== policy.issuer ||
    c.aud !== policy.audience ||
    c.iat > now + 5000 ||
    c.exp <= now ||
    c.exp <= c.iat ||
    c.exp - c.iat > 60000
  )
    throw Error('Identity');
  const id = createHmac('sha256', policy.storageKey)
    .update(JSON.stringify(['subject', c.iss, c.sub]))
    .digest('hex');
  return { id, label: 'Club-' + id.slice(0, 10), account: 1, nonce: c.jti, until: c.exp };
}

export function sessions(db, policy, clock = Date.now) {
  const put = db.prepare('INSERT INTO sessions(digest,player,expires,previous) VALUES(?,?,?,?)');
  const find = db.prepare(
    'SELECT p.id,p.label,p.account,s.expires FROM sessions s JOIN players p ON p.id=s.player WHERE (digest=?1 OR previous=?1) AND expires>?2',
  );
  const settle = db.prepare(
    'UPDATE sessions SET previous=NULL WHERE player=? AND previous IS NOT NULL',
  );
  const revoke = db.prepare('DELETE FROM sessions WHERE player=?');
  const spend = db.prepare('INSERT OR IGNORE INTO assertions VALUES(?,?)');
  const update = db.prepare(
    'INSERT INTO players(id,label,account,updated) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated',
  );
  const issue = (p, expires, proof = null) => {
    const session = token();
    revoke.run(p.id);
    put.run(digest(session), p.id, expires, proof);
    return { id: p.id, account: !!p.account, label: p.label, expires, session };
  };
  return {
    login(m, assertion) {
      const now = clock();
      if (m.kind === 'resume') {
        const proof = digest(m.session);
        const current = find.get(proof, now);
        if (!current || (current.account ? !policy.key : !policy.guests)) throw Error('Expired');
        if (current.account) {
          const account = accountIdentity(assertion, policy, now);
          if (account.id !== current.id || !spend.run(account.nonce, account.until).changes)
            throw Error('Identity');
        }
        return issue(current, current.expires, proof);
      }
      const p =
        m.kind === 'account'
          ? accountIdentity(assertion, policy, now)
          : { id: token(), account: 0 };
      if (!p.account) {
        if (!policy.guests) throw Error('Denied');
        p.label = 'G-' + m.name + '-' + p.id.slice(0, 5);
      }
      if (p.nonce && !spend.run(p.nonce, p.until).changes) throw Error('Replay');
      update.run(p.id, p.label, p.account, now);
      return issue(p, now + policy.sessionMs);
    },
    revoke: (id) => revoke.run(id),
    // The browser used the new session, so the previous one is no longer needed.
    confirm: (id) => settle.run(id),
    purge() {
      db.prepare('DELETE FROM assertions WHERE expires<=?').run(clock());
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(clock());
    },
  };
}
