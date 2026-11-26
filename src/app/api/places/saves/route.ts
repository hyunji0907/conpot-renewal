import { auth } from '@/auth';
import { placeSaveCounts, setUserPlaceSaves } from '@/lib/place-save-store';
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ counts: placeSaveCounts() });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.email || session?.user?.name || '';
  if (!userId) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { placeIds?: unknown } | null;
  if (!Array.isArray(body?.placeIds)) return NextResponse.json({ error: '저장한 장소를 확인해 주세요.' }, { status: 400 });

  const placeIds = body.placeIds.filter((id): id is string => typeof id === 'string').slice(0, 500);
  return NextResponse.json({ counts: setUserPlaceSaves(userId, placeIds) });
}
