import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { deleteRegion, saveRegion } from '@/lib/catalog-store';
import type { Region } from '@/lib/catalog';

async function denied() {
  if (await isAdminRequest()) return null;
  return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
}

export async function PUT(request: Request) {
  const block = await denied();
  if (block) return block;
  const region = (await request.json()) as Region;
  const result = await saveRegion(region);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result.value);
}

export async function DELETE(request: Request) {
  const block = await denied();
  if (block) return block;
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const result = await deleteRegion(id);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ ok: true });
}
