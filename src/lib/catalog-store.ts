import fs from 'fs';
import path from 'path';
import { defaultCatalog, type Catalog, type Content, type Place, type Region } from '@/lib/catalog';

const filePath = path.join(process.cwd(), 'data', 'catalog.json');

function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== 'object') return false;
  const catalog = value as Catalog;
  return Array.isArray(catalog.regions) && Array.isArray(catalog.contents) && Array.isArray(catalog.places);
}

export function readCatalog(): Catalog {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (isCatalog(parsed)) return parsed;
  } catch {
    // Missing or broken file falls through to the starter catalog.
  }
  writeCatalog(defaultCatalog);
  return structuredClone(defaultCatalog);
}

export function writeCatalog(catalog: Catalog) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
}

function update<T>(change: (catalog: Catalog) => { error: string } | { value: T }) {
  const catalog = readCatalog();
  const result = change(catalog);
  if ('error' in result) return result;
  writeCatalog(catalog);
  return result;
}

export function saveRegion(region: Region) {
  return update((catalog) => {
    if (!region.country.trim() || !region.name.trim()) return { error: '국가와 지역명을 입력해 주세요.' };
    const next = {
      ...region,
      country: region.country.trim(),
      name: region.name.trim(),
      label: region.label.trim() || `${region.country.trim()} ${region.name.trim()}`,
    };
    if (!next.id) next.id = createId('region');
    const index = catalog.regions.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.regions[index] = next;
    else catalog.regions.push(next);
    return { value: next };
  });
}

export function deleteRegion(id: string) {
  return update((catalog) => {
    if (catalog.places.some((place) => place.regionId === id)) return { error: '이 지역을 쓰는 장소가 있어 지울 수 없습니다.' };
    catalog.regions = catalog.regions.filter((region) => region.id !== id);
    return { value: id };
  });
}

export function saveContent(content: Content) {
  return update((catalog) => {
    if (!content.title.trim()) return { error: '작품 제목을 입력해 주세요.' };
    const next = {
      ...content,
      title: content.title.trim(),
      aliases: content.aliases.map((alias) => alias.trim()).filter(Boolean),
      year: content.year,
    };
    if (!next.id) next.id = createId('content');
    const index = catalog.contents.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.contents[index] = next;
    else catalog.contents.push(next);
    return { value: next };
  });
}

export function deleteContent(id: string) {
  return update((catalog) => {
    if (catalog.places.some((place) => place.contentIds.includes(id) || place.featuredContentId === id)) {
      return { error: '이 작품을 쓰는 장소가 있어 지울 수 없습니다.' };
    }
    catalog.contents = catalog.contents.filter((content) => content.id !== id);
    return { value: id };
  });
}

export function savePlace(place: Place) {
  return update((catalog) => {
    if (!place.name.trim()) return { error: '장소 이름을 입력해 주세요.' };
    if (!catalog.regions.some((region) => region.id === place.regionId)) return { error: '지역을 선택해 주세요.' };
    const contentIds = place.contentIds.filter((id) => catalog.contents.some((content) => content.id === id));
    const next: Place = {
      ...place,
      name: place.name.trim(),
      nameLocal: place.nameLocal.trim(),
      address: place.address.trim(),
      googlePlaceId: place.googlePlaceId.trim(),
      contentIds,
      featuredContentId: place.featuredContentId && contentIds.includes(place.featuredContentId) ? place.featuredContentId : contentIds[0] ?? null,
      hashtags: place.hashtags.map((tag) => tag.replace(/^#/, '').trim()).filter(Boolean),
      nearbyName: place.nearbyName.trim(),
      photos: place.photos.map((item) => ({ url: item.url.trim() })).filter((item) => item.url),
      videos: place.videos
        .map((item) => ({ label: item.label.trim(), url: item.url.trim(), thumbnail: item.thumbnail.trim() }))
        .filter((item) => item.label || item.url),
      transit: place.transit
        .map((item) => ({ ...item, name: item.name.trim() }))
        .filter((item) => item.name),
    };
    if (!next.id) next.id = createId('place');
    const index = catalog.places.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.places[index] = next;
    else catalog.places.unshift(next);
    return { value: next };
  });
}

export function deletePlace(id: string) {
  return update((catalog) => {
    catalog.places = catalog.places.filter((place) => place.id !== id);
    return { value: id };
  });
}

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`;
}
