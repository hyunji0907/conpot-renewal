import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'conpot_admin';

export function adminToken() {
  const password = process.env.ADMIN_PASSWORD ?? '';
  return createHmac('sha256', 'conpot-admin-session').update(password).digest('hex');
}

export function isAdminToken(value: string | undefined) {
  if (!process.env.ADMIN_PASSWORD || !value) return false;
  const expected = Buffer.from(adminToken());
  const actual = Buffer.from(value);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export async function isAdminRequest() {
  const jar = await cookies();
  return isAdminToken(jar.get(ADMIN_COOKIE)?.value);
}
