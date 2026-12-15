const EVENT = 'conpot-course-save-counts';

let counts: Record<string, number> = {};
let epoch = 0;

export function courseSaveCounts() {
  return counts;
}

export function subscribeCourseSaveCounts(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

function replace(next: Record<string, number>) {
  counts = next;
  window.dispatchEvent(new Event(EVENT));
}

export function noteCourseSaveChange(courseId: string, saved: boolean) {
  epoch += 1;
  const current = counts[courseId] ?? 0;
  replace({ ...counts, [courseId]: Math.max(0, current + (saved ? 1 : -1)) });
}

export function beginCourseSaveWrite() {
  epoch += 1;
  return epoch;
}

export function finishCourseSaveWrite(next: Record<string, number> | undefined, ticket: number) {
  if (!next || ticket !== epoch) return;
  replace(next);
  if (ticket === epoch) epoch += 1;
}

export function applyCourseSaveRead(next: Record<string, number> | undefined, seen: number) {
  if (!next || seen !== epoch) return;
  replace(next);
}

export function courseSaveEpoch() {
  return epoch;
}
