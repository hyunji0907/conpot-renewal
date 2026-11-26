'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getCourse, isSavedCourse } from '@/lib/course-store';

export default function CourseEditLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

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
        if (session?.user) setAllowed(true);
        else router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      })
      .catch(() => {
        if (!cancelled) router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (!allowed) return <div className="p-4 text-sm font-bold text-[#464a4d]">로그인 확인 중...</div>;
  return children;
}
