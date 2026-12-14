import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { deleteOperatorCourse, moveOperatorCourse, saveOperatorCourse } from '@/lib/catalog-store';
import type { OperatorCourse } from '@/lib/catalog';

export const maxDuration = 60;

async function denied() {
  if (await isAdminRequest()) return null;
  return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
}

export async function PUT(request: Request) {
  const block = await denied();
  if (block) return block;
  try {
    const course = (await request.json()) as OperatorCourse;
    const result = await saveOperatorCourse(course);
    if ('error' in result) return NextResponse.json(result, { status: 400 });
    return NextResponse.json(result.value);
  } catch {
    return NextResponse.json({ error: '저장에 실패했습니다.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const block = await denied();
  if (block) return block;
  const body = (await request.json()) as { id?: string; direction?: number };
  const direction = body.direction === -1 || body.direction === 1 ? body.direction : null;
  if (!body.id || direction == null) return NextResponse.json({ error: '순서를 바꿀 수 없습니다.' }, { status: 400 });
  const result = await moveOperatorCourse(body.id, direction);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const block = await denied();
  if (block) return block;
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const result = await deleteOperatorCourse(id);
  if ('error' in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ ok: true });
}
