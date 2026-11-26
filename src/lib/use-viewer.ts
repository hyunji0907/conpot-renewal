'use client';

import { useEffect, useState } from 'react';
import { bindViewerAccount } from '@/lib/course-store';
import { displayName, loadProfile, OPERATOR_EMAIL, PROFILE_EVENT, publishOperatorProfile } from '@/lib/profile-store';

export function useViewer() {
  const [viewer, setViewer] = useState({ name: '콘팟', image: '', photo: '', operator: false, signedIn: false, ready: false });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch('/api/auth/session')
        .then((response) => response.json())
        .then((session) => {
          if (cancelled) return;
          const user = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
          if (!user) {
            setViewer({ name: '콘팟', image: '', photo: '', operator: false, signedIn: false, ready: true });
            return;
          }
          const accountId = user.email || user.name || 'user';
          bindViewerAccount(accountId);
          const profile = loadProfile(accountId);
          if (user.email === OPERATOR_EMAIL) {
            void publishOperatorProfile({ nickname: profile.nickname, photo: profile.photo || user.image || '' });
          }
          setViewer({
            name: displayName(user, profile.nickname),
            image: profile.photo || user.image || '',
            photo: profile.photo || '',
            operator: user.email === OPERATOR_EMAIL,
            signedIn: true,
            ready: true,
          });
        })
        .catch(() => {
          if (!cancelled) setViewer((current) => ({ ...current, ready: true }));
        });
    };
    load();
    window.addEventListener(PROFILE_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(PROFILE_EVENT, load);
    };
  }, []);

  return viewer;
}
