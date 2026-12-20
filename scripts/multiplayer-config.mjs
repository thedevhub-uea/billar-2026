import { networkInterfaces } from 'node:os';
import { isIPv4 } from 'node:net';
import { readFileSync } from 'node:fs';
import { X509Certificate, createPrivateKey } from 'node:crypto';
import { URL } from 'node:url';

export function privateV4(host) {
  return isIPv4(host) && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host);
}
export function config(mode, env, interfaces = networkInterfaces()) {
  const read = (key) => env['IGNITE_' + key];
  const limit = (key, fallback, min, max) => {
    const raw = read(key) ?? String(fallback),
      n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < min || n > max) throw Error(key);
    return n;
  };
  if (
    !['local', 'lan', 'online'].includes(mode) ||
    (read('NETWORK_MODE') && mode !== read('NETWORK_MODE'))
  )
    throw Error('NETWORK_MODE');
  const port = limit('PORT', 4286, 1024, 65535);
  const bind = read('BIND_HOST') ?? '127.0.0.1';
  const local = mode === 'local';
  const online = mode === 'online';
  if (mode === 'lan') {
    if (
      !privateV4(bind) ||
      !Object.values(interfaces)
        .flat()
        .some((n) => n.address === bind && !n.internal)
    )
      throw Error('BIND_HOST');
  } else if (bind !== '127.0.0.1') throw Error('BIND_HOST');
  if (online && read('ALLOW_ONLINE') !== 'private-test') throw Error('ALLOW_ONLINE');
  const access = read('ACCESS_KEY') ?? '';
  if (!local && !/^[A-Za-z0-9_-]{32,128}$/.test(access)) throw Error('ACCESS_KEY');
  const expected = 'http://127.0.0.1:' + port;
  const origin = read('PUBLIC_URL') ?? (local ? expected : '');
  if (!origin) throw Error('PUBLIC_URL');
  const url = new URL(origin);
  if (
    origin !== url.origin ||
    (local ? origin !== expected : url.protocol !== 'https:') ||
    (!online && url.host !== bind + ':' + port)
  )
    throw Error('PUBLIC_URL');
  if (
    online &&
    (!/^[a-z0-9.-]+$/.test(url.hostname) || !url.hostname.includes('.') || isIPv4(url.hostname))
  )
    throw Error('PUBLIC_URL');
  if (
    (read('ALLOWED_HOSTS') ?? url.host) !== url.host ||
    (read('ALLOWED_ORIGINS') ?? origin) !== origin
  )
    throw Error('HOST/ORIGIN');
  let tls;
  if (!local) {
    if (!read('TLS_CERT') || !read('TLS_KEY')) throw Error('TLS_CERT/TLS_KEY');
    const cert = readFileSync(read('TLS_CERT')),
      key = readFileSync(read('TLS_KEY'));
    const x = new X509Certificate(cert);
    if (
      Date.now() >= Date.parse(x.validTo) ||
      Date.now() < Date.parse(x.validFrom) ||
      !(online ? x.checkHost(url.hostname) : x.checkIP(bind)) ||
      !x.checkPrivateKey(createPrivateKey(key))
    )
      throw Error('TLS certificate');
    tls = { cert, key };
  }
  const persist = read('PERSISTENCE_ENABLED') ?? 'false';
  const secret = read('STORAGE_KEY');
  if (
    !['true', 'false'].includes(persist) ||
    (persist === 'true' &&
      (!secret || secret === access || !/^[A-Za-z0-9_-]{32,128}$/.test(secret)))
  )
    throw Error('STORAGE_KEY');
  const ttl = 1000 * limit('SESSION_TTL', 7200, 60, 86400);
  const grace = 1000 * limit('RECONNECT_TIMEOUT', 90, 5, Math.min(ttl / 1000, 600));
  const connections = limit('MAX_CONNECTIONS', 16, 2, 256);
  const rooms = limit('MAX_ROOMS', 4, 1, 128);
  const log = read('LOG_LEVEL') ?? 'info';
  if (
    !['info', 'error'].includes(log) ||
    limit('ROOM_CAPACITY', 2, 2, 2) !== 2 ||
    rooms * 2 > connections
  )
    throw Error('Room or log limits');
  return {
    mode,
    bind,
    port,
    origin,
    address: url.host,
    access,
    secret: persist === 'true' ? secret : undefined,
    tls,
    connections,
    rooms,
    ttl,
    grace,
    log,
    allow: (peer) => (mode === 'lan' ? privateV4(peer) : peer === '127.0.0.1'),
    csp:
      "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' " +
      origin.replace(/^http/, 'ws') +
      "; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  };
}
