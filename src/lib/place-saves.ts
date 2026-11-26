export function placesBySaveCount<T extends { id: string }>(places: T[], counts: Record<string, number>) {
  return places
    .map((place, index) => ({ place, index, saves: counts[place.id] ?? 0 }))
    .sort((a, b) => b.saves - a.saves || a.index - b.index)
    .map(({ place, saves }) => ({ place, saves }));
}
