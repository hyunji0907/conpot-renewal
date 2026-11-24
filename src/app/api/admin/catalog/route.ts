import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { readCatalog } from '@/lib/catalog-store';

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  return NextResponse.json(readCatalog());
}
