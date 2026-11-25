import { NextResponse } from 'next/server';

type TransitKind = 'airport' | 'subway' | 'station';
type TransitStop = { kind: TransitKind; name: string; distanceM: number };
type GooglePlace = { displayName?: { text?: string }; location?: { latitude?: number; longitude?: number } };

const cache = new Map<string, { at: number; transit: TransitStop[] }>();
const CACHE_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ transit: [] });
  }

  const key = `v6:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return NextResponse.json({ transit: cached.transit });

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return NextResponse.json({ transit: [] });

  const [airport, subway, station] = await Promise.all([
    labeled('airport', textNearest(apiKey, lat, lng, '국제공항', 'airport', (name) => /공항/.test(name) && !isHelipad(name))),
    labeled('subway', nearbyNearest(apiKey, lat, lng, 'subway_station', (name) => !isHelipad(name))),
    labeled('station', nearestStation(apiKey, lat, lng)),
  ]);
  if ([airport, subway, station].some((item) => item === 'denied')) {
    return NextResponse.json({ transit: [], error: 'places-denied' }, { status: 403 });
  }

  const transit = [airport, subway, station].filter((item): item is TransitStop => item !== null && item !== 'denied');
  cache.set(key, { at: Date.now(), transit });
  return NextResponse.json({ transit });
}

async function labeled(kind: TransitKind, search: Promise<{ name: string; distanceM: number } | 'denied' | null>) {
  const found = await search;
  if (found === 'denied' || found == null) return found;
  return { kind, name: found.name, distanceM: found.distanceM };
}

async function nearestStation(apiKey: string, lat: number, lng: number) {
  const named = await textNearest(apiKey, lat, lng, '기차역', 'train_station', (name) => /역/.test(name) && !isHelipad(name));
  if (named) return named;
  return nearbyNearest(apiKey, lat, lng, 'train_station', (name) => !isHelipad(name));
}

async function nearbyNearest(apiKey: string, lat: number, lng: number, type: string, accept: (name: string) => boolean) {
  const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.displayName,places.location',
    },
    body: JSON.stringify({
      includedTypes: [type],
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
      languageCode: 'ko',
      locationRestriction: {
        circle: { center: { latitude: lat, longitude: lng }, radius: 50000 },
      },
    }),
  });
  if (response.status === 403) return 'denied' as const;
  if (!response.ok) return null;
  const body = (await response.json()) as { places?: GooglePlace[] };
  return closest(lat, lng, body.places ?? [], accept);
}

async function textNearest(apiKey: string, lat: number, lng: number, query: string, type: string, accept: (name: string) => boolean) {
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.displayName,places.location',
    },
    body: JSON.stringify({
      textQuery: query,
      pageSize: 10,
      languageCode: 'ko',
      includedType: type,
      rankPreference: 'DISTANCE',
      locationBias: {
        circle: { center: { latitude: lat, longitude: lng }, radius: 50000 },
      },
    }),
  });
  if (response.status === 403) return 'denied' as const;
  if (!response.ok) return null;
  const body = (await response.json()) as { places?: GooglePlace[] };
  return closest(lat, lng, body.places ?? [], accept);
}

function closest(lat: number, lng: number, places: GooglePlace[], accept: (name: string) => boolean) {
  const ranked = places
    .flatMap((place) => {
      const name = place.displayName?.text ?? '';
      const placeLat = place.location?.latitude;
      const placeLng = place.location?.longitude;
      if (!name || placeLat == null || placeLng == null || !accept(name)) return [];
      const distanceM = distanceMeters(lat, lng, placeLat, placeLng);
      if (distanceM > 50000) return [];
      return [{ name, distanceM }];
    })
    .sort((a, b) => a.distanceM - b.distanceM);
  return ranked[0] ?? null;
}

function isHelipad(name: string) {
  return /helipad|heliport|헬기|헬리/i.test(name);
}

function distanceMeters(lat: number, lng: number, otherLat: number, otherLng: number) {
  const earth = 6371000;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(otherLat - lat);
  const dLng = radians(otherLng - lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat)) * Math.cos(radians(otherLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * earth * Math.asin(Math.min(1, Math.sqrt(a))));
}
