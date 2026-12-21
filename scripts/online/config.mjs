import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';
import { z } from 'zod';

const number = (fallback, max, min = 1) =>
  z
    .string()
    .regex(/^[0-9]+$/)
    .default(String(fallback))
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
export function settings(env, local = false) {
  const mode = local ? 'development' : z.enum(['production', 'test']).parse(env.IGNITE_ENV);
  const port = number(4286, 65535, 1024).parse(env.IGNITE_PORT);
  const bind = '127.0.0.1';
  const origin = local ? 'http://' + bind + ':' + port : env.IGNITE_ORIGIN;
  const url = new URL(origin);
  if (
    mode === 'production' &&
    (url.hostname.endsWith('.invalid') || url.hostname === 'localhost' || url.hostname === bind)
  )
    throw Error('Production origin');
  if (url.origin !== origin || (!local && url.protocol !== 'https:')) throw Error('Origin');
  const rooms = number(2, 2).parse(env.IGNITE_MAX_ROOMS);
  const connections = number(12, 12, 2).parse(env.IGNITE_MAX_CONNECTIONS);
  const grace = number(90, 600, 5).parse(env.IGNITE_RECONNECT_TIMEOUT) * 1000;
  const ttl = number(7200, 10800, 60).parse(env.IGNITE_SESSION_TTL) * 1000;
  const sessionMs = 14400000;
  if (rooms * 2 > connections || grace >= ttl) throw Error('Limits');
  const data = local ? resolve('.ignite/online-local') : env.IGNITE_DATA;
  if (!data || !isAbsolute(data)) throw Error('Storage');
  const storageKey = local
    ? 'development-only-key'
    : z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .parse(env.IGNITE_STORAGE_KEY);
  const guests = z.enum(['true', 'false']).default('true').parse(env.IGNITE_GUESTS) === 'true';
  const key = env.IGNITE_IDENTITY_KEY
    ? createPublicKey(readFileSync(env.IGNITE_IDENTITY_KEY))
    : null;
  const issuer = env.IGNITE_ISSUER;
  const audience = env.IGNITE_AUDIENCE;
  if (
    (!guests && !key) ||
    (key && (key.asymmetricKeyType !== 'ed25519' || !issuer || !audience)) ||
    (!key && (issuer || audience))
  )
    throw Error('Identity policy');
  return {
    mode,
    local,
    port,
    bind,
    origin,
    rooms,
    connections,
    ttl,
    sessionMs,
    grace,
    guests,
    key,
    issuer,
    audience,
    storageKey,
    data,
    address: url.host,
    allow: (peer) => peer === bind,
    csp:
      "default-src 'self'; style-src 'self'; connect-src 'self' " +
      origin.replace(/^http/, 'ws') +
      "; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  };
}
