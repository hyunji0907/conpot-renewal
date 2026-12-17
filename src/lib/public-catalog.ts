import fs from 'fs';
import path from 'path';
import type { Catalog } from '@/lib/catalog';
import { readCatalog } from '@/lib/catalog-store';

const filePath = path.join(process.cwd(), 'data', 'catalog.json');

function revision(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 4096) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= value.length;
  return (hash >>> 0).toString(36);
}

function publishImage(value: string, key: string) {
  if (!value.startsWith('data:')) return value;
  return `/api/media/${key}?v=${revision(value)}`;
}

export function toPublicCatalog(catalog: Catalog): Catalog {
  return {
    ...catalog,
    places: catalog.places.map((place) => ({
      ...place,
      photos: place.photos.map((photo, index) => ({ ...photo, url: publishImage(photo.url, `place/${place.id}/${index}`) })),
      videos: (place.videos ?? []).map((video, index) => ({ ...video, thumbnail: publishImage(video.thumbnail, `video/${place.id}/${index}`) })),
    })),
    courses: catalog.courses.map((course) => ({
      ...course,
      cover: publishImage(course.cover, `course/${course.id}/cover`),
      entries: Object.fromEntries(
        Object.entries(course.entries).map(([placeId, entry]) => [
          placeId,
          { ...entry, photos: entry.photos.map((photo, index) => publishImage(photo, `course/${course.id}/${placeId}/${index}`)) },
        ]),
      ),
    })),
    home: {
      ...catalog.home,
      heroPhotos: catalog.home.heroPhotos.map((photo, index) => publishImage(photo, `home/hero/${index}`)),
      magazineCards: catalog.home.magazineCards.map((card, index) => ({ ...card, image: publishImage(card.image, `home/card/${index}`) })),
    },
  };
}

export function findMedia(catalog: Catalog, key: string[]) {
  const [kind, first, second, third] = key;
  if (kind === 'place' && first && second != null) return catalog.places.find((place) => place.id === first)?.photos[Number(second)]?.url ?? null;
  if (kind === 'video' && first && second != null) return catalog.places.find((place) => place.id === first)?.videos?.[Number(second)]?.thumbnail ?? null;
  if (kind === 'course' && first && second === 'cover') return catalog.courses.find((course) => course.id === first)?.cover ?? null;
  if (kind === 'course' && first && second && third != null) return catalog.courses.find((course) => course.id === first)?.entries[second]?.photos[Number(third)] ?? null;
  if (kind === 'home' && first === 'hero' && second != null) return catalog.home.heroPhotos[Number(second)] ?? null;
  if (kind === 'home' && first === 'card' && second != null) return catalog.home.magazineCards[Number(second)]?.image ?? null;
  return null;
}

type Cache = { mtimeMs: number; catalog: Catalog; body: string };
let cache: Cache | null = null;

function current() {
  const mtimeMs = fs.statSync(filePath).mtimeMs;
  if (cache && cache.mtimeMs === mtimeMs) return cache;
  const catalog = readCatalog();
  const body = JSON.stringify(toPublicCatalog(catalog));
  cache = { mtimeMs, catalog, body };
  return cache;
}

export function publicCatalogBody() {
  return current().body;
}

export function mediaSource(key: string[]): { data: string } | { redirect: string } | null {
  const value = findMedia(current().catalog, key);
  if (!value) return null;
  if (value.startsWith('data:')) return { data: value };
  if (value.startsWith('/media/') || value.startsWith('https://') || value.startsWith('http://')) return { redirect: value };
  return null;
}
