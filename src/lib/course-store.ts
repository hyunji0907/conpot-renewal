import { GENERAL_PLACES_EVENT } from '@/lib/general-places';
import { applyCourseSaveRead, beginCourseSaveWrite, courseSaveEpoch, finishCourseSaveWrite } from '@/lib/course-save-counts';
import { applyPlaceSaveRead, beginPlaceSaveWrite, finishPlaceSaveWrite, placeSaveEpoch } from '@/lib/place-save-counts';
import { OPERATOR_EMAIL } from '@/lib/profile-store';

export type CourseStop = { placeId: string; day: number; order: number };

export type PlaceEntry = {
  rating: number;
  description: string;
  tips: string[];
  photos: string[];
  name?: string;
  filming?: boolean;
};

export type MyCourse = {
  id: string;
  sourceId?: string;
  title: string;
  intro: string;
  dayCount: number;
  links: string[];
  cover?: string;
  stops: CourseStop[];
  entries: Record<string, PlaceEntry>;
  updatedAt: string;
  savedAt?: string;
  draft?: boolean;
};

export type PlaceVisit = { placeId: string; date: string; at?: string };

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
    draft: true,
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

export function isSavedCourse(course: { sourceId?: string } | null | undefined) {
  return Boolean(course?.sourceId);
}

export function saveCourse(course: MyCourse) {
  const courses = loadCourses().filter((item) => item.id !== course.id);
  courses.unshift({ ...course, updatedAt: new Date().toISOString() });
  writeJson(COURSE_KEY, courses);
}

export function repairSavedCopy(source: {
  id: string;
  dayCount: number;
  stops: CourseStop[];
  entries?: Record<string, PlaceEntry>;
}) {
  const current = loadCourses().find((course) => course.sourceId === source.id);
  if (!current || source.stops.length === 0) return;
  const sourceIds = new Set(source.stops.map((stop) => stop.placeId));
  const missing = source.stops.some((stop) => !current.stops.some((item) => item.placeId === stop.placeId));
  if (!missing || !current.stops.every((stop) => sourceIds.has(stop.placeId))) return;
  const entries = Object.fromEntries(
    source.stops.map((stop) => [stop.placeId, current.entries[stop.placeId] ?? emptyEntry()]),
  );
  saveCourse({ ...current, dayCount: Math.max(current.dayCount, source.dayCount), stops: source.stops, entries });
}

export function saveCourseCopy(source: {
  id: string;
  title: string;
  intro?: string;
  dayCount: number;
  links?: string[];
  cover?: string;
  stops: CourseStop[];
  entries?: Record<string, PlaceEntry>;
}) {
  const existing = loadCourses().find((course) => course.sourceId === source.id);
  const entries = Object.fromEntries(source.stops.map((stop) => [stop.placeId, existing?.entries[stop.placeId] ?? emptyEntry()]));
  const next: MyCourse = {
    id: existing?.id ?? createCourseId(),
    sourceId: source.id,
    title: source.title,
    intro: source.intro ?? '',
    dayCount: source.dayCount,
    links: source.links ?? [],
    cover: source.cover ?? '',
    stops: source.stops,
    entries,
    updatedAt: new Date().toISOString(),
    savedAt: existing?.savedAt ?? new Date().toISOString(),
  };
  saveCourse(next);
  return next.id;
}

export function courseVisits(course: { sourceId?: string; savedAt?: string }, visits: PlaceVisit[]) {
  if (!course.sourceId) return visits;
  if (!course.savedAt) return [];
  return visits.filter((visit) => Boolean(visit.at && visit.at >= course.savedAt!));
}

export function stampSavedCourses() {
  const courses = loadCourses();
  if (courses.every((course) => !course.sourceId || course.savedAt)) return;
  const savedAt = new Date().toISOString();
  writeJson(
    COURSE_KEY,
    courses.map((course) => (course.sourceId && !course.savedAt ? { ...course, savedAt } : course)),
  );
}

export function commitCourse(id: string) {
  const current = getCourse(id);
  if (!current) return;
  saveCourse({ ...current, draft: false });
}

export function discardEmptyDrafts() {
  const courses = loadCourses();
  const next = courses.filter((course) => {
    if (course.sourceId || course.draft) return true;
    return Boolean(course.title.trim() || course.stops.length > 0);
  });
  if (next.length !== courses.length) writeJson(COURSE_KEY, next);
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

type RatedCourse = { entries?: Record<string, { rating?: number }> };

export function placeRating(
  placeId: string,
  sources?: { personal?: RatedCourse[]; catalog?: RatedCourse[]; includePersonal?: boolean },
) {
  const includePersonal = sources?.includePersonal !== false;
  const personal = includePersonal ? (sources?.personal ?? loadCourses()) : [];
  for (const course of personal) {
    const rating = course.entries?.[placeId]?.rating ?? 0;
    if (rating > 0) return rating;
  }
  if (includePersonal) {
    const stored = loadPlaceRatings()[placeId] ?? 0;
    if (stored > 0) return stored;
  }
  for (const course of sources?.catalog ?? []) {
    const rating = course.entries?.[placeId]?.rating ?? 0;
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

export function publishPlaceSaves() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const ticket = beginPlaceSaveWrite();
  return fetch('/api/places/saves', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ placeIds: loadSavedPlaces() }),
  })
    .then((response) => (response.ok ? (response.json() as Promise<{ counts?: Record<string, number> }>) : null))
    .then((body) => {
      finishPlaceSaveWrite(body?.counts, ticket);
      return body;
    })
    .catch(() => null);
}

export function savedCourseSourceIds() {
  return [...new Set(loadCourses().flatMap((course) => (course.sourceId ? [course.sourceId] : [])))];
}

export function publishCourseSaves() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const ticket = beginCourseSaveWrite();
  return fetch('/api/courses/saves', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ courseIds: savedCourseSourceIds() }),
  })
    .then((response) => (response.ok ? (response.json() as Promise<{ counts?: Record<string, number> }>) : null))
    .then((body) => {
      finishCourseSaveWrite(body?.counts, ticket);
      return body;
    })
    .catch(() => null);
}

export function loadCourseSaveCounts() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const seen = courseSaveEpoch();
  return fetch('/api/courses/saves')
    .then((response) => (response.ok ? (response.json() as Promise<{ counts?: Record<string, number> }>) : null))
    .then((body) => {
      applyCourseSaveRead(body?.counts, seen);
      return body;
    })
    .catch(() => null);
}

export function loadPlaceSaveCounts() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const seen = placeSaveEpoch();
  return fetch('/api/places/saves')
    .then((response) => (response.ok ? (response.json() as Promise<{ counts?: Record<string, number> }>) : null))
    .then((body) => {
      applyPlaceSaveRead(body?.counts, seen);
      return body;
    })
    .catch(() => null);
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
  writeJson(VISIT_KEY, [...visits, { placeId, date: formatVisitDate(), at: new Date().toISOString() }]);
}

export function clearVisit(placeId: string) {
  writeJson(
    VISIT_KEY,
    loadVisits().filter((visit) => visit.placeId !== placeId),
  );
}

const OWNER_KEY = 'conpot.data-owner';
const PLACES_KEY = 'conpot.general-places';

type ViewerBucket = {
  courses: string | null;
  visits: string | null;
  saved: string | null;
  ratings: string | null;
  places: string | null;
};

function bucketKey(email: string) {
  return `conpot.bucket.${email}`;
}

function readBucket(): ViewerBucket {
  return {
    courses: window.localStorage.getItem(COURSE_KEY),
    visits: window.localStorage.getItem(VISIT_KEY),
    saved: window.localStorage.getItem(SAVED_PLACE_KEY),
    ratings: window.localStorage.getItem(RATING_KEY),
    places: window.localStorage.getItem(PLACES_KEY),
  };
}

function bucketHasData(bucket: ViewerBucket) {
  return [bucket.courses, bucket.visits, bucket.saved, bucket.ratings, bucket.places].some((value) => value && value !== '[]' && value !== '{}');
}

function writeBucket(email: string, bucket: ViewerBucket) {
  window.localStorage.setItem(bucketKey(email), JSON.stringify(bucket));
}

function readStoredBucket(email: string) {
  const raw = window.localStorage.getItem(bucketKey(email));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ViewerBucket;
  } catch {
    return null;
  }
}

function notifyViewerData() {
  window.dispatchEvent(new Event(EVENT));
  window.dispatchEvent(new Event(GENERAL_PLACES_EVENT));
}

function applyBucket(bucket: ViewerBucket | null) {
  const next = bucket ?? { courses: '[]', visits: '[]', saved: '[]', ratings: '{}', places: '[]' };
  const pairs: [string, string | null][] = [
    [COURSE_KEY, next.courses],
    [VISIT_KEY, next.visits],
    [SAVED_PLACE_KEY, next.saved],
    [RATING_KEY, next.ratings],
    [PLACES_KEY, next.places],
  ];
  pairs.forEach(([key, value]) => {
    if (!value) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  });
}

export function bindViewerAccount(email: string) {
  if (typeof window === 'undefined' || !email) return;
  const owner = window.localStorage.getItem(OWNER_KEY) || '';
  const current = readBucket();
  const stored = readStoredBucket(email);
  if (owner === email) {
    if (!bucketHasData(current) && stored && bucketHasData(stored)) {
      applyBucket(stored);
      notifyViewerData();
    }
    return;
  }
  if (owner) {
    const previous = readStoredBucket(owner);
    if (bucketHasData(current) || !previous || !bucketHasData(previous)) writeBucket(owner, current);
  } else if (bucketHasData(current) && email !== OPERATOR_EMAIL) {
    const operatorArchive = readStoredBucket(OPERATOR_EMAIL);
    if (!operatorArchive || !bucketHasData(operatorArchive)) writeBucket(OPERATOR_EMAIL, current);
  } else if (!owner && email === OPERATOR_EMAIL && bucketHasData(current)) {
    window.localStorage.setItem(OWNER_KEY, email);
    notifyViewerData();
    return;
  }
  applyBucket(stored);
  window.localStorage.setItem(OWNER_KEY, email);
  notifyViewerData();
}

export function subscribeCourses(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
