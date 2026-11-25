import { NextResponse } from 'next/server';
import { youtubeId, youtubeThumbnail } from '@/lib/video';

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get('url')?.trim() ?? '';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return NextResponse.json({ error: '영상 주소를 확인해 주세요.' }, { status: 400 });
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return NextResponse.json({ error: '영상 주소를 확인해 주세요.' }, { status: 400 });
  }

  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
  if (!response.ok) return NextResponse.json({ error: '영상 정보를 가져오지 못했습니다.' }, { status: 502 });
  const body = (await response.json()) as { title?: string; thumbnail_url?: string };
  const title = body.title?.trim() ?? '';
  const id = youtubeId(url);
  const thumbnail = body.thumbnail_url?.trim() || (id ? youtubeThumbnail(id) : '');
  if (!title || !thumbnail) return NextResponse.json({ error: '영상 정보를 가져오지 못했습니다.' }, { status: 502 });
  return NextResponse.json({ title, thumbnail });
}
