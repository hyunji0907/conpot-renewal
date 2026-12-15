import { auth } from '@/auth';
import { courseSaveCounts, setUserCourseSaves } from '@/lib/course-save-store';
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ counts: courseSaveCounts() });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.email || session?.user?.name || '';
  if (!userId) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { courseIds?: unknown } | null;
  if (!Array.isArray(body?.courseIds)) return NextResponse.json({ error: '저장한 코스를 확인해 주세요.' }, { status: 400 });

  const courseIds = body.courseIds.filter((id): id is string => typeof id === 'string').slice(0, 500);
  return NextResponse.json({ counts: setUserCourseSaves(userId, courseIds) });
}
