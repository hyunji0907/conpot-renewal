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

export function CreateCourseLabel() {
  return (
    <>
      <span
        aria-hidden
        className="h-5 w-5 shrink-0 bg-white"
        style={{
          WebkitMask: 'url(/nav/route-fill.png) center / contain no-repeat',
          mask: 'url(/nav/route-fill.png) center / contain no-repeat',
        }}
      />
      나만의 코스 만들기
    </>
  );
}

export function CreateCourseLink({ className, children, label }: { className?: string; children: React.ReactNode; label?: string }) {
  const signedIn = useSignedIn();
  const press = className?.includes('bg-[#6f31f9]') ? 'transition-colors active:bg-[#5319c8]' : '';
  return (
    <Link href={createCourseHref(signedIn)} aria-label={label} className={`${className ?? ''} ${press}`}>
      {children}
    </Link>
  );
}
