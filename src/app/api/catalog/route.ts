import { NextResponse } from 'next/server';
import { publicCatalogBody } from '@/lib/public-catalog';

export async function GET() {
  try {
    return new NextResponse(publicCatalogBody(), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: '목록을 불러오지 못했습니다.' }, { status: 500 });
  }
}
