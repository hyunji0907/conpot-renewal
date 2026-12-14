import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, adminToken, isAdminRequest } from '@/lib/admin-auth';

export async function POST(request: Request) {
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'ADMIN_PASSWORD가 설정되어 있지 않습니다.' }, { status: 500 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  if (!body?.password || body.password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: '비밀번호가 올바르지 않습니다.' }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, adminToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.headers.get('x-forwarded-proto') === 'https' || new URL(request.url).protocol === 'https:',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}

export async function GET() {
  return NextResponse.json({ ok: await isAdminRequest() });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return response;
}
