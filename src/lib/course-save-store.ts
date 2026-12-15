import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'data', 'course-saves.json');

type Ledger = { byUser: Record<string, string[]> };

function readLedger(): Ledger {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || !('byUser' in parsed)) return { byUser: {} };
    const byUser = (parsed as Ledger).byUser;
    if (!byUser || typeof byUser !== 'object') return { byUser: {} };
    return { byUser };
  } catch {
    return { byUser: {} };
  }
}

function writeLedger(ledger: Ledger) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(ledger, null, 2)}\n`, 'utf8');
}

export function courseSaveCounts() {
  const counts: Record<string, number> = {};
  for (const ids of Object.values(readLedger().byUser)) {
    if (!Array.isArray(ids)) continue;
    for (const id of ids) {
      if (typeof id !== 'string') continue;
      counts[id] = (counts[id] ?? 0) + 1;
    }
  }
  return counts;
}

export function setUserCourseSaves(userId: string, courseIds: string[]) {
  const ledger = readLedger();
  const unique = [...new Set(courseIds.filter((id) => typeof id === 'string' && id.trim().length > 0 && id.length <= 80))];
  ledger.byUser[userId] = unique;
  writeLedger(ledger);
  return courseSaveCounts();
}
