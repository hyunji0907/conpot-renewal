import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { storeImageData } from '@/lib/media-files';

export async function POST(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { dataUrl?: string } | null;
  if (!body?.dataUrl?.startsWith('data:image/')) return NextResponse.json({ error: '사진을 확인해 주세요.' }, { status: 400 });
  try {
    return NextResponse.json({ url: storeImageData(body.dataUrl) });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    const message = code === 'EROFS' || code === 'EPERM' || code === 'EACCES' ? '배포된 사이트에서는 사진 파일을 저장할 수 없습니다.' : error instanceof Error ? error.message : '사진을 저장하지 못했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
