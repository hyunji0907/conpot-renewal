import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { saveHome } from '@/lib/catalog-store';
import type { HomeContent } from '@/lib/catalog';

export async function PUT(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  const home = (await request.json()) as HomeContent;
  const result = await saveHome(home);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result.value);
}
