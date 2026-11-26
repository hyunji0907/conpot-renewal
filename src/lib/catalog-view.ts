import { TRANSIT_KINDS, type Catalog, type Content, type OperatorCourse, type Place, type PlaceTransit } from '@/lib/catalog';

export function courseAuthor(catalog: Catalog | null | undefined, author: string | undefined, viewer?: { name: string; image: string; photo?: string; operator: boolean }) {
  const fallback = author?.trim() || '콘팟';
  const nickname = catalog?.profile?.nickname?.trim() || '';
  const photo = catalog?.profile?.photo || '';
  const operatorCourse = fallback === '콘팟' || (nickname !== '' && fallback === nickname);
  if (viewer?.operator && operatorCourse) {
    return { name: viewer.name || nickname || fallback, image: viewer.photo || photo || viewer.image };
  }
  if (operatorCourse && (nickname || photo)) return { name: nickname || fallback, image: photo };
  return { name: fallback, image: '' };
}

export function placeThumbnail(place: { photos?: { url: string }[] } | null | undefined) {
  const photos = place?.photos ?? [];
  return photos[1]?.url || photos[0]?.url || '';
}

export function placeOf(catalog: Catalog | null, id: string) {
  if (!catalog || !id) return null;
  return catalog.places.find((place) => place.id === id) ?? catalog.courses.flatMap((course) => course.places ?? []).find((place) => place.id === id) ?? null;
}

export function isRegisteredPlace(catalog: Catalog | null | undefined, placeId: string | null | undefined) {
  if (!catalog || !placeId || placeId.startsWith('g-')) return false;
  return catalog.places.some((place) => place.id === placeId);
}

export function regionOf(catalog: Catalog | null, regionId: string) {
  return catalog?.regions.find((region) => region.id === regionId) ?? null;
}

export function contentOf(catalog: Catalog | null, contentId: string | null) {
  if (!contentId) return null;
  return catalog?.contents.find((content) => content.id === contentId) ?? null;
}

export function contentLabel(content: Content | null) {
  if (!content) return '';
  return content.year ? `${content.title}(${content.year})` : content.title;
}

export function matchesQuery(text: string, query: string) {
  const needle = query.toLowerCase().replace(/\s+/g, '');
  if (!needle) return false;
  return text.toLowerCase().replace(/\s+/g, '').includes(needle);
}

export function placeKeywords(catalog: Catalog, place: Place) {
  const titles = place.contentIds.flatMap((id) => {
    const content = contentOf(catalog, id);
    return content ? [content.title, ...content.aliases] : [];
  });
  return [...new Set(titles)];
}

export function formatMeters(meters: number | null) {
  if (meters == null) return '';
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)}km`;
  return `${Math.round(meters)}m`;
}

export function transitLabel(item: PlaceTransit) {
  const kind = TRANSIT_KINDS.find((option) => option.value === item.kind)?.label ?? '기타';
  return `${kind} · ${item.name}`;
}

export function publicCourses(catalog: Catalog | null) {
  return (catalog?.courses ?? []).filter((course) => course.published && course.stops.length > 0);
}

export function featuredCourse(catalog: Catalog | null) {
  return publicCourses(catalog).find((course) => course.featured) ?? null;
}

export function courseOf(catalog: Catalog | null, id: string) {
  return catalog?.courses.find((course) => course.id === id) ?? null;
}

export function knownPlaceIds(catalog: Catalog | null) {
  if (!catalog) return [];
  return [...catalog.places.map((place) => place.id), ...catalog.courses.flatMap((course) => (course.places ?? []).map((place) => place.id))];
}

export function dominantRegion(catalog: Catalog | null, stops: { placeId: string }[]) {
  const counts = new Map<string, number>();
  for (const stop of stops) {
    const place = placeOf(catalog, stop.placeId);
    const label = place ? regionOf(catalog, place.regionId)?.label : '';
    if (!label) continue;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  let region = '';
  let best = 0;
  for (const [label, count] of counts) {
    if (count > best) {
      region = label;
      best = count;
    }
  }
  return region;
}

export function courseSummary(catalog: Catalog | null, course: OperatorCourse) {
  return { region: dominantRegion(catalog, course.stops) || '지역 없음', count: course.stops.length };
}

export function courseUpdatedLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function markerPosition(places: Place[], place: Place) {
  const located = places.filter((item) => item.lat != null && item.lng != null);
  if (located.length === places.length && place.lat != null && place.lng != null) {
    const lats = located.map((item) => item.lat as number);
    const lngs = located.map((item) => item.lng as number);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const x = maxLng === minLng ? 50 : ((place.lng - minLng) / (maxLng - minLng)) * 64 + 12;
    const y = maxLat === minLat ? 36 : (1 - (place.lat - minLat) / (maxLat - minLat)) * 42 + 18;
    return { left: `${x}%`, top: `${y}%` };
  }
  const index = Math.max(0, places.findIndex((item) => item.id === place.id));
  return { left: `${10 + (index % 3) * 28}%`, top: `${24 + Math.floor(index / 3) * 16}%` };
}
