import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, isAbsolute, join } from 'node:path';
import { z } from 'zod';
import { Fault } from './fault.mjs';

const number = (fallback, max, min = 1) =>
  z
    .string()
    .regex(/^[0-9]+$/)
    .default(String(fallback))
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
/** Listener chosen by a hosting platform. It is valid even when the online settings are not. */
export function listener(env) {
  const data = env.DATA_DIR;
  if (!data || !isAbsolute(data)) throw new Fault('DATA_DIR must be an absolute path');
  return { port: number(3000, 65535, 1024).parse(env.PORT), data };
}
export function settings(env, local = false, platform = undefined) {
  const mode = local
    ? 'development'
    : z.enum(['production', 'test']).parse(env.IGNITE_ENV ?? (platform ? 'production' : undefined));
  const port = platform?.port ?? number(4286, 65535, 1024).parse(env.IGNITE_PORT);
  // A container publishes its port on the host loopback only, so it has to listen on every interface.
  const loopback = '127.0.0.1';
  const bind = platform ? '0.0.0.0' : loopback;
  const origin = local ? 'http://' + bind + ':' + port : env.IGNITE_ORIGIN;
  const url = new URL(origin);
  if (
    mode === 'production' &&
    (url.hostname.endsWith('.invalid') || url.hostname === 'localhost' || url.hostname === loopback)
  )
    throw new Fault('IGNITE_ORIGIN is an example or local address');
  if (url.origin !== origin || (!local && url.protocol !== 'https:'))
    throw new Fault('IGNITE_ORIGIN must be an exact https origin without a path');
  const rooms = number(2, 2).parse(env.IGNITE_MAX_ROOMS);
  const connections = number(12, 12, 2).parse(env.IGNITE_MAX_CONNECTIONS);
  const grace = number(90, 600, 5).parse(env.IGNITE_RECONNECT_TIMEOUT) * 1000;
  const ttl = number(7200, 10800, 60).parse(env.IGNITE_SESSION_TTL) * 1000;
  const idle = {
    turn: number(180, 900, 30).parse(env.IGNITE_TURN_TIMEOUT) * 1000,
    lobby: number(600, 3600, 60).parse(env.IGNITE_LOBBY_TIMEOUT) * 1000,
  };
  const sessionMs = 14400000;
  const perAddress = number(8, 12, 2).parse(env.IGNITE_MAX_PER_ADDRESS);
  if (rooms * 2 > connections || grace >= ttl)
    throw new Fault('The connection, room and time limits contradict each other');
  const data = local
    ? resolve('.ignite/online-local')
    : platform
      ? join(platform.data, 'online')
      : env.IGNITE_DATA;
  if (!data || !isAbsolute(data)) throw new Fault('IGNITE_DATA must be an absolute path');
  const storageKey = local
    ? 'development-only-key'
    : z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .parse(env.IGNITE_STORAGE_KEY);
  const guests = z.enum(['true', 'false']).default('true').parse(env.IGNITE_GUESTS) === 'true';
  // The platform of the club gives each container its public key and says which game it is.
  const club = env.IGNITE_IDENTITY_KEY ? {} : env;
  const file = env.IGNITE_IDENTITY_KEY ?? club.DEVHUB_GAMING_PUBLIC_KEY;
  const key = file ? createPublicKey(readFileSync(file)) : null;
  const issuer = env.IGNITE_ISSUER ?? club.DEVHUB_GAMING_ISSUER;
  const audience = env.IGNITE_AUDIENCE ?? club.DEVHUB_GAMING_GAME;
  if (
    (!guests && !key) ||
    (key && (key.asymmetricKeyType !== 'ed25519' || !issuer || !audience)) ||
    (!key && (issuer || audience))
  )
    throw new Fault('Account settings are incomplete');
  return {
    mode,
    local,
    port,
    bind,
    origin,
    rooms,
    connections,
    perAddress,
    ttl,
    sessionMs,
    grace,
    idle,
    guests,
    key,
    issuer,
    audience,
    storageKey,
    data,
    address: url.host,
    embedded: !!platform,
    // The sandboxed pages of the platform have an opaque origin. No cookie authorizes a socket,
    // so a foreign page gains nothing that a plain client could not already send.
    origins: platform ? [origin, 'null'] : [origin],
    hosts: platform ? [url.host, url.hostname] : [url.host],
    allow: (peer) => !!platform || peer === loopback,
    csp:
      "default-src 'self'; style-src 'self'; connect-src 'self' " +
      origin.replace(/^http/, 'ws') +
      "; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  };
}
