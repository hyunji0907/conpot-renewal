import { auth } from '@/auth';
import { saveOperatorProfile } from '@/lib/catalog-store';
import { OPERATOR_EMAIL } from '@/lib/profile-store';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.email !== OPERATOR_EMAIL) {
    return NextResponse.json({ error: '프로필을 코스에 반영할 수 없습니다.' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { nickname?: unknown; photo?: unknown } | null;
  const nickname = typeof body?.nickname === 'string' ? body.nickname.trim() : '';
  const photo = typeof body?.photo === 'string' ? body.photo : '';
  if (nickname.length > 20) return NextResponse.json({ error: '닉네임은 20자까지 입력할 수 있습니다.' }, { status: 400 });
  if (photo && !photo.startsWith('data:image/') && !photo.startsWith('https://') && !photo.startsWith('/media/')) {
    return NextResponse.json({ error: '프로필 사진을 확인해 주세요.' }, { status: 400 });
  }
  if (photo.length > 400_000) return NextResponse.json({ error: '프로필 사진 용량이 너무 큽니다.' }, { status: 400 });

  const saved = await saveOperatorProfile({ nickname, photo });
  if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
  return NextResponse.json({ ok: true, profile: saved.value });
}
