import type { Catalog, Place } from '@/lib/catalog';

const KEY = 'conpot.general-places';
export const GENERAL_PLACES_EVENT = 'conpot-general-places';

export function loadGeneralPlaces(): Place[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Place[]) : [];
  } catch {
    return [];
  }
}

export function saveGeneralPlace(place: Place) {
  const places = loadGeneralPlaces().filter((item) => item.id !== place.id);
  places.unshift(place);
  window.localStorage.setItem(KEY, JSON.stringify(places));
  window.dispatchEvent(new Event(GENERAL_PLACES_EVENT));
}

export function withGeneralPlaces(catalog: Catalog): Catalog {
  const ids = new Set(catalog.places.map((place) => place.id));
  const googleIds = new Set(catalog.places.map((place) => place.googlePlaceId).filter(Boolean));
  const extra = loadGeneralPlaces().filter((place) => !ids.has(place.id) && !googleIds.has(place.googlePlaceId));
  if (!extra.length) return catalog;
  return { ...catalog, places: [...catalog.places, ...extra] };
}
