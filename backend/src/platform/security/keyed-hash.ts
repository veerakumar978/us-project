import { createHmac, timingSafeEqual } from 'node:crypto';

/** A fingerprint that nobody can reproduce or guess from without the application secret. */
export const keyedHash = (secret: string, purpose: string, ...parts: string[]) =>
  createHmac('sha256', secret)
    .update(JSON.stringify([purpose, ...parts]))
    .digest('base64url');

export function sameHash(a: string, b: string): boolean {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}
