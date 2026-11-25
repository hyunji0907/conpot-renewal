import { NextResponse } from 'next/server';

type Prediction = {
  placeId?: string;
  structuredFormat?: {
    mainText?: { text?: string };
    secondaryText?: { text?: string };
  };
  text?: { text?: string };
};

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (!query || query.length > 80) return NextResponse.json({ places: [] });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return NextResponse.json({ places: [] });

  const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key },
    body: JSON.stringify({ input: query, languageCode: 'ko' }),
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as { error?: { details?: { reason?: string }[] } } | null;
    const reason = failure?.error?.details?.find((detail) => detail.reason)?.reason ?? '';
    return NextResponse.json({ places: [], error: response.status === 403 ? 'places-denied' : 'places-failed', reason });
  }

  const body = (await response.json()) as { suggestions?: { placePrediction?: Prediction }[] };
  const places = (body.suggestions ?? []).flatMap((suggestion) => {
    const prediction = suggestion.placePrediction;
    const placeId = prediction?.placeId ?? '';
    const name = prediction?.structuredFormat?.mainText?.text ?? prediction?.text?.text ?? '';
    const address = prediction?.structuredFormat?.secondaryText?.text ?? '';
    if (!placeId || !name) return [];
    return [{ placeId, name, address }];
  });
  return NextResponse.json({ places });
}
