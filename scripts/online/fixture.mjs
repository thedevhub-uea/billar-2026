import { generateKeyPairSync, sign, randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
export function fixture(origin = 'https://game.test', port = 4297) {
  const dir = mkdtempSync(resolve('.ignite/qa-'));
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const pem = join(dir, 'verify.pem');
  writeFileSync(pem, publicKey.export({ format: 'pem', type: 'spki' }));
  const env = {
    IGNITE_ENV: 'test',
    IGNITE_PORT: String(port),
    IGNITE_STORAGE_KEY: randomBytes(32).toString('hex'),
    IGNITE_ORIGIN: origin,
    IGNITE_IDENTITY_KEY: pem,
    IGNITE_AUDIENCE: 'pocket-qa',
    IGNITE_ISSUER: 'qa',
    IGNITE_DATA: join(dir, 'data'),
  };
  return {
    dir,
    env,
    assertion(sub, iat = Date.now(), extra = {}) {
      const data = Buffer.from(
        JSON.stringify({
          iss: env.IGNITE_ISSUER,
          aud: env.IGNITE_AUDIENCE,
          sub,
          jti: randomBytes(32).toString('hex'),
          iat,
          exp: iat + 30000,
          ...extra,
        }),
      );
      return data.toString('base64url') + '.' + sign(null, data, privateKey).toString('base64url');
    },
  };
}
