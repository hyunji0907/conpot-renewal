import { NextResponse } from 'next/server';
import { mediaSource } from '@/lib/public-catalog';

type RouteContext = { params: Promise<{ key: string[] }> };

export async function GET(request: Request, context: RouteContext) {
  const { key } = await context.params;
  const source = mediaSource(key);
  if (source && 'redirect' in source) return NextResponse.redirect(new URL(source.redirect, request.url), 307);
  const matched = source && 'data' in source ? source.data.match(/^data:(image\/[\w.+-]+);base64,([\s\S]+)$/) : null;
  if (!matched) return NextResponse.json({ error: '사진을 찾지 못했습니다.' }, { status: 404 });
  const bytes = Buffer.from(matched[2], 'base64');
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      'Content-Type': matched[1],
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
