export type CourseStop = { placeId: string; day: number; order: number };

export type PlaceEntry = {
  rating: number;
  description: string;
  tips: string[];
  photos: string[];
};

export type MyCourse = {
  id: string;
  title: string;
  intro: string;
  dayCount: number;
  links: string[];
  cover?: string;
  stops: CourseStop[];
  entries: Record<string, PlaceEntry>;
  updatedAt: string;
};

export type PlaceVisit = { placeId: string; date: string };

const COURSE_KEY = 'conpot.courses';
const VISIT_KEY = 'conpot.visits';
const SAVED_PLACE_KEY = 'conpot.saved-places';
const EVENT = 'conpot-course';

export function emptyEntry(): PlaceEntry {
  return { rating: 0, description: '', tips: [], photos: [] };
}

export function formatVisitDate(date = new Date()) {
  const yy = String(date.getFullYear()).slice(2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}.${mm}.${dd}`;
}

export function createCourseId() {
  return `c${Date.now().toString(36)}`;
}

function emptyCourse(id: string): MyCourse {
  return {
    id,
    title: '',
    intro: '',
    dayCount: 1,
    links: [],
    cover: '',
    stops: [],
    entries: {},
    updatedAt: new Date().toISOString(),
  };
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
}

export function loadCourses() {
  return readJson<MyCourse[]>(COURSE_KEY, []);
}

export function getCourse(id: string) {
  return loadCourses().find((course) => course.id === id) ?? null;
}

export function saveCourse(course: MyCourse) {
  const courses = loadCourses().filter((item) => item.id !== course.id);
  courses.unshift({ ...course, updatedAt: new Date().toISOString() });
  writeJson(COURSE_KEY, courses);
}

export function deleteCourse(id: string) {
  writeJson(
    COURSE_KEY,
    loadCourses().filter((course) => course.id !== id),
  );
}

export function saveCourseMeta(id: string, meta: { title: string; intro: string; dayCount: number; links: string[]; cover: string }) {
  const current = getCourse(id) ?? emptyCourse(id);
  const stops = current.stops.filter((stop) => stop.day <= meta.dayCount);
  const placeIds = new Set(stops.map((stop) => stop.placeId));
  const entries = Object.fromEntries(Object.entries(current.entries).filter(([placeId]) => placeIds.has(placeId)));
  saveCourse({ ...current, ...meta, stops, entries });
}

export function addStop(courseId: string, placeId: string, day: number) {
  const current = getCourse(courseId) ?? emptyCourse(courseId);
  if (current.stops.some((stop) => stop.placeId === placeId)) return;
  const order = current.stops.filter((stop) => stop.day === day).length + 1;
  saveCourse({
    ...current,
    stops: [...current.stops, { placeId, day, order }],
    entries: { ...current.entries, [placeId]: current.entries[placeId] ?? emptyEntry() },
  });
}

export function removeStop(courseId: string, placeId: string) {
  const current = getCourse(courseId);
  if (!current) return;
  const removed = current.stops.find((stop) => stop.placeId === placeId);
  if (!removed) return;
  const stops = current.stops
    .filter((stop) => stop.placeId !== placeId)
    .map((stop) => (stop.day === removed.day && stop.order > removed.order ? { ...stop, order: stop.order - 1 } : stop));
  const entries = { ...current.entries };
  delete entries[placeId];
  saveCourse({ ...current, stops, entries });
}

export function dropMissingStops(courseId: string, placeIds: string[]) {
  const current = getCourse(courseId);
  if (!current || placeIds.length === 0) return;
  const known = new Set(placeIds);
  if (current.stops.every((stop) => known.has(stop.placeId))) return;
  const days = [...new Set(current.stops.map((stop) => stop.day))];
  const stops = days.flatMap((day) =>
    current.stops
      .filter((stop) => stop.day === day && known.has(stop.placeId))
      .sort((a, b) => a.order - b.order)
      .map((stop, index) => ({ ...stop, order: index + 1 })),
  );
  const kept = new Set(stops.map((stop) => stop.placeId));
  const entries = Object.fromEntries(Object.entries(current.entries).filter(([placeId]) => kept.has(placeId)));
  saveCourse({ ...current, stops, entries });
}

export function reorderDay(courseId: string, day: number, placeIds: string[]) {
  const current = getCourse(courseId);
  if (!current) return;
  const others = current.stops.filter((stop) => stop.day !== day);
  const stops = [
    ...others,
    ...placeIds.map((placeId, index) => ({ placeId, day, order: index + 1 })),
  ];
  saveCourse({ ...current, stops });
}

export function updateEntry(courseId: string, placeId: string, patch: Partial<PlaceEntry>) {
  const current = getCourse(courseId);
  if (!current) return;
  const prev = current.entries[placeId] ?? emptyEntry();
  saveCourse({
    ...current,
    entries: { ...current.entries, [placeId]: { ...prev, ...patch } },
  });
}

const RATING_KEY = 'conpot.place-ratings';

export function loadPlaceRatings() {
  return readJson<Record<string, number>>(RATING_KEY, {});
}

export function placeRating(placeId: string) {
  const stored = loadPlaceRatings()[placeId] ?? 0;
  if (stored > 0) return stored;
  for (const course of loadCourses()) {
    const rating = course.entries[placeId]?.rating ?? 0;
    if (rating > 0) return rating;
  }
  return 0;
}

export function setPlaceRating(placeId: string, rating: number) {
  writeJson(RATING_KEY, { ...loadPlaceRatings(), [placeId]: rating });
}

export function loadSavedPlaces() {
  return readJson<string[]>(SAVED_PLACE_KEY, []);
}

export function isPlaceSaved(placeId: string) {
  return loadSavedPlaces().includes(placeId);
}

export function togglePlaceSave(placeId: string) {
  const saved = loadSavedPlaces();
  const next = saved.includes(placeId) ? saved.filter((id) => id !== placeId) : [placeId, ...saved];
  writeJson(SAVED_PLACE_KEY, next);
}

export function loadVisits() {
  return readJson<PlaceVisit[]>(VISIT_KEY, []);
}

export function visitFor(placeId: string) {
  return loadVisits().find((visit) => visit.placeId === placeId) ?? null;
}

export function markVisit(placeId: string) {
  const visits = loadVisits();
  if (visits.some((visit) => visit.placeId === placeId)) return;
  writeJson(VISIT_KEY, [...visits, { placeId, date: formatVisitDate() }]);
}

export function subscribeCourses(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
