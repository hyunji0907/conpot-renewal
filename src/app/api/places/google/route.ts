import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const placeId = new URL(request.url).searchParams.get('placeId')?.trim() ?? '';
  if (!/^[A-Za-z0-9_-]+$/.test(placeId)) return NextResponse.json({ error: '장소를 찾지 못했습니다.' }, { status: 400 });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return NextResponse.json({ error: '구글 장소 검색을 사용할 수 없습니다.' }, { status: 500 });

  const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}?languageCode=ko`, {
    headers: {
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'id,displayName,formattedAddress,location',
    },
  });
  if (!response.ok) return NextResponse.json({ error: '장소 정보를 가져오지 못했습니다.' }, { status: 502 });

  const body = (await response.json()) as {
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    location?: { latitude?: number; longitude?: number };
  };
  const name = body.displayName?.text ?? '';
  const lat = body.location?.latitude;
  const lng = body.location?.longitude;
  if (!body.id || !name || lat == null || lng == null) return NextResponse.json({ error: '장소 정보를 가져오지 못했습니다.' }, { status: 502 });

  return NextResponse.json({
    id: body.id,
    name,
    address: body.formattedAddress ?? '',
    lat,
    lng,
  });
}
