import { timingSafeEqual } from 'node:crypto';

export interface ClientRequest {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
}

/**
 * The visitor's address. The site passes it in x-client-ip together with a shared
 * key. Without the right key the header is ignored, so nobody can invent addresses
 * to get around the limits.
 */
export function clientIp(req: ClientRequest, key: string | undefined): string {
  const given = req.headers['x-proxy-key'];
  const ip = req.headers['x-client-ip'];
  if (key && typeof given === 'string' && typeof ip === 'string' && ip) {
    const a = Buffer.from(given);
    const b = Buffer.from(key);
    if (a.length === b.length && timingSafeEqual(a, b)) return ip;
  }
  return req.ip ?? 'unknown';
}
