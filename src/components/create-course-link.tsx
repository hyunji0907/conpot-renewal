'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export const CREATE_COURSE_PATH = '/courses/mine/new/edit';

export function createCourseHref(signedIn: boolean) {
  if (signedIn) return CREATE_COURSE_PATH;
  return `/login?callbackUrl=${encodeURIComponent(CREATE_COURSE_PATH)}`;
}

export function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) => response.json())
      .then((session) => {
        if (!cancelled) setSignedIn(Boolean(session?.user));
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return signedIn;
}

export function CreateCourseLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const signedIn = useSignedIn();
  return (
    <Link href={createCourseHref(signedIn)} className={className}>
      {children}
    </Link>
  );
}
