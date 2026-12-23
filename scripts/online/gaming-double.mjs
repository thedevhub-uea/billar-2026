import { Buffer } from 'node:buffer';
import { createHash, randomUUID } from 'node:crypto';

/**
 * Test double of the club's player accounts, with the answers the game depends on: the entry approved on
 * another page, the identity behind a pass and versioned saves that refuse an old base.
 * The rehearsal of the platform runs the real service instead.
 */
export function gamingDouble() {
  const devices = new Map(),
    passes = new Map(),
    slots = new Map(),
    tickets = new Map();
  const state = { down: false, reads: 0, writes: 0 };
  const error = (status, code) => [status, { success: false, code, status, message: code }];
  const ok = (data, status = 200) => [status, { success: true, code: 'OK', status, data }];
  const describe = ({ version, sha256, saved_at }) => ({ slot: 1, version, sha256, saved_at });

  function answer(method, path, token, body) {
    if (state.down) return error(503, 'UNAVAILABLE');
    if (method === 'POST' && path === 'games/pocket-chaos/device') {
      const code = randomUUID(),
        letters = code
          .slice(0, 8)
          .toUpperCase()
          .replace(/(.{4})/, '$1-');
      devices.set(code, { letters });
      return ok({
        device_code: code,
        user_code: letters,
        verification_url_complete: 'https://club.example/jugar/dispositivo?codigo=' + letters,
        interval: 0.2,
        expires_in: 600,
      });
    }
    if (method === 'POST' && path === 'games/pocket-chaos/device/token') {
      const player = devices.get(body.device_code)?.player;
      if (!player) return error(400, 'DEVICE_PENDING');
      const pass = 'gp_' + randomUUID();
      passes.set(pass, player);
      return ok({ token: pass });
    }
    const player = passes.get(token);
    if (!player) return error(401, 'SESSION_EXPIRED');
    if (path === 'auth/logout') return (passes.delete(token), ok({ ok: true }));
    if (path === 'play/me')
      return ok({
        subject: player.id,
        player: { display_name: player.name, guest: !!player.guest },
        expires_at: new Date(Date.now() + 4.32e7).toISOString(),
      });
    if (path === 'play/ticket') {
      const ticket = randomUUID();
      tickets.set(ticket, player);
      return ok({ ticket, parameter: 'club_ticket' });
    }
    if (path !== 'play/saves/1') return error(404, 'NOT_FOUND');
    const slot = slots.get(player.id);
    if (method === 'GET') {
      state.reads++;
      return slot ? ok({ ...describe(slot), data: slot.data }) : error(404, 'NOT_FOUND');
    }
    const bytes = Buffer.from(body.data, 'base64');
    if (createHash('sha256').update(bytes).digest('hex') !== body.sha256)
      return error(400, 'INVALID_REQUEST');
    if (body.base_version !== (slot?.version ?? 0)) return error(409, 'SAVE_CONFLICT');
    state.writes++;
    const next = {
      version: body.base_version + 1,
      data: body.data,
      sha256: body.sha256,
      saved_at: new Date().toISOString(),
    };
    slots.set(player.id, next);
    return ok(describe(next));
  }
  return {
    state,
    /** The player says yes on the page of the club, where the same letters appear. */
    approve(letters, player) {
      for (const device of devices.values()) if (device.letters === letters) device.player = player;
    },
    /** What the gateway does with the ticket of a connection. It works once. */
    spend(address) {
      const ticket = new URL(address, 'http://game').searchParams.get('club_ticket');
      const player = tickets.get(ticket);
      tickets.delete(ticket);
      return player;
    },
    /** Ends every pass, or those of one player. */
    expire(id) {
      for (const [pass, player] of passes) if (!id || player.id === id) passes.delete(pass);
    },
    /** Another device saves. */
    touch: (id) => slots.get(id).version++,
    values: (id) =>
      JSON.parse(Buffer.from(slots.get(id)?.data ?? 'e30=', 'base64').toString()).values,
    async handle(req, res) {
      const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, content-type',
      };
      if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
      let text = '';
      for await (const part of req) text += part;
      const [status, reply] = answer(
        req.method,
        req.url.replace('/gaming/api/v1/', ''),
        req.headers.authorization?.replace('Bearer ', ''),
        text ? JSON.parse(text) : {},
      );
      res.writeHead(status, { ...cors, 'Content-Type': 'application/json' });
      res.end(JSON.stringify(reply));
    },
  };
}
