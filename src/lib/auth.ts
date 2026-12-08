import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'chichi_admin_session';

function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'chichi2311@gmail.com').trim().toLowerCase();
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'chichi@123456';
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'chichi-shop-default-hmac-secret-change-in-prod-2026';
}

function signPayload(payload: string): string {
  return crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('hex');
}

export function verifyCredentials(email: string, password: string): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  return cleanEmail === getAdminEmail() && password === getAdminPassword();
}

export function createSessionToken(email: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = `${email.toLowerCase()}|${exp}`;
  const sig = signPayload(payload);
  return Buffer.from(`${payload}|${sig}`, 'utf8').toString('base64url');
}

export function verifySessionToken(token: string | undefined): { email: string } | null {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split('|');
    if (parts.length !== 3) return null;
    const [email, expStr, sig] = parts;
    const exp = Number(expStr);
    if (!email || !Number.isFinite(exp) || Date.now() > exp) return null;
    const expected = signPayload(`${email}|${expStr}`);
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    if (email !== getAdminEmail()) return null;
    return { email };
  } catch {
    return null;
  }
}

export function getAdminSession(): { email: string } | null {
  const store = cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
