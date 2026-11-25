export type UserProfile = { nickname: string; photo: string };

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
}
