const EVENT = 'conpot-place-save-counts';

let counts: Record<string, number> = {};
let epoch = 0;

export function placeSaveCounts() {
  return counts;
}

export function subscribePlaceSaveCounts(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

function replace(next: Record<string, number>) {
  counts = next;
  window.dispatchEvent(new Event(EVENT));
}

export function notePlaceSaveChange(placeId: string, saved: boolean) {
  epoch += 1;
  const current = counts[placeId] ?? 0;
  replace({ ...counts, [placeId]: Math.max(0, current + (saved ? 1 : -1)) });
}

export function beginPlaceSaveWrite() {
  epoch += 1;
  return epoch;
}

export function finishPlaceSaveWrite(next: Record<string, number> | undefined, ticket: number) {
  if (!next || ticket !== epoch) return;
  replace(next);
  if (ticket === epoch) epoch += 1;
}

export function applyPlaceSaveRead(next: Record<string, number> | undefined, seen: number) {
  if (!next || seen !== epoch) return;
  replace(next);
}

export function placeSaveEpoch() {
  return epoch;
}
