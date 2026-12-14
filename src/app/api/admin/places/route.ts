import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { deletePlace, savePlace } from '@/lib/catalog-store';
import type { Place } from '@/lib/catalog';

async function denied() {
  if (await isAdminRequest()) return null;
  return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
}

export async function PUT(request: Request) {
  const block = await denied();
  if (block) return block;
  const place = (await request.json()) as Place;
  const result = await savePlace(place);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result.value);
}

export async function DELETE(request: Request) {
  const block = await denied();
  if (block) return block;
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const result = await deletePlace(id);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ ok: true });
}
