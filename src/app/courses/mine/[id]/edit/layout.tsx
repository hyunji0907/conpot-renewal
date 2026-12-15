'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { getCourse, isSavedCourse } from '@/lib/course-store';

export default function CourseEditLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const courseId = pathname.match(/^\/courses\/mine\/([^/]+)\/edit/)?.[1];
    if (courseId && courseId !== 'new' && isSavedCourse(getCourse(courseId))) {
      router.replace(`/courses/mine/${courseId}`);
      return;
    }
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) => response.json())
      .then((session) => {
        if (cancelled) return;
        if (!session?.user) router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      })
      .catch(() => {
        if (!cancelled) router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  return children;
}
