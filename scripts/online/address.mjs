/**
 * Network client behind the trusted proxy. Only the last hop of X-Forwarded-For was written by it.
 * An IPv6 client controls a whole /64, so the prefix is the identity.
 */
export function clientAddress(req) {
  const address =
    req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress || '';
  if (!address.includes(':') || address.includes('.')) return address;
  const [head, tail] = address.split('::');
  const left = head.split(':').filter(Boolean),
    right = tail?.split(':').filter(Boolean) ?? [];
  const middle = Array(Math.max(0, 8 - left.length - right.length)).fill('0');
  return [...left, ...middle, ...right]
    .slice(0, 4)
    .map((part) => parseInt(part, 16).toString(16))
    .join(':');
}
