import { TRANSIT_KINDS, type Catalog, type Content, type Place, type PlaceTransit } from '@/lib/catalog';

export function placeOf(catalog: Catalog | null, id: string) {
  return catalog?.places.find((place) => place.id === id) ?? null;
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
