export type UserProfile = { nickname: string; photo: string };

export const PROFILE_EVENT = 'conpot-profile';
export const OPERATOR_EMAIL = 'conpot.official@gmail.com';

export function displayName(user: { name?: string | null; email?: string | null } | null, nickname = '') {
  const custom = nickname.trim();
  const accountName = user?.name?.trim() || '';
  const operator = user?.email === OPERATOR_EMAIL;
  if (custom && custom !== accountName) return custom;
  if (operator) return '콘팟';
  return accountName || '콘팟';
}

function key(userId: string) {
  return `conpot.profile.${userId}`;
}

export function loadProfile(userId: string): UserProfile {
  if (typeof window === 'undefined') return { nickname: '', photo: '' };
  try {
    const raw = window.localStorage.getItem(key(userId));
    const parsed = raw ? (JSON.parse(raw) as Partial<UserProfile>) : {};
    return { nickname: parsed.nickname?.trim() ?? '', photo: parsed.photo ?? '' };
  } catch {
    return { nickname: '', photo: '' };
  }
}

export function saveProfile(userId: string, profile: UserProfile) {
  window.localStorage.setItem(key(userId), JSON.stringify(profile));
  window.dispatchEvent(new Event(PROFILE_EVENT));
}

export function publishOperatorProfile(profile: UserProfile) {
  return fetch('/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname: profile.nickname, photo: profile.photo }),
  }).catch(() => undefined);
}
