import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { readLatestCatalog } from '@/lib/catalog-store';

export const maxDuration = 60;

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  try {
    return NextResponse.json(await readLatestCatalog());
  } catch {
    return NextResponse.json({ error: '목록을 불러오지 못했습니다.' }, { status: 500 });
  }
}
