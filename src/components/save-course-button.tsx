'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { noteCourseSaveChange } from '@/lib/course-save-counts';
import { loadCourses, publishCourseSaves, saveCourseCopy, subscribeCourses, type CourseStop, type PlaceEntry } from '@/lib/course-store';

function savedAlready(sourceId: string) {
  return loadCourses().some((course) => course.sourceId === sourceId);
}

export function SaveCourseButton({
  course,
  className,
}: {
  course: {
    id: string;
    title: string;
    intro?: string;
    dayCount: number;
    links?: string[];
    cover?: string;
    stops: CourseStop[];
    entries?: Record<string, PlaceEntry>;
  };
  className?: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const load = () => setSaved(savedAlready(course.id));
    load();
    return subscribeCourses(load);
  }, [course.id]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) => (response.ok ? response.json() : null))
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

  const visibleSaved = signedIn && saved;

  return (
    <button
      type="button"
      aria-pressed={visibleSaved}
      disabled={visibleSaved}
      className={`${className ?? ''} ${visibleSaved ? 'border border-[#6f31f9] bg-white text-[#6f31f9]' : 'bg-[#6f31f9] text-white transition-colors active:bg-[#5319c8]'} disabled:cursor-default`}
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        let authed = signedIn;
        if (!authed) {
          try {
            const response = await fetch('/api/auth/session');
            const session = response.ok ? await response.json() : null;
            authed = Boolean(session?.user);
            if (authed) setSignedIn(true);
          } catch {
            authed = false;
          }
        }
        if (!authed) {
          const returnTo = `${window.location.pathname}${window.location.search}` || '/';
          router.push(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
          return;
        }
        if (saved || savedAlready(course.id)) {
          setSaved(true);
          return;
        }
        saveCourseCopy(course);
        setSaved(true);
        noteCourseSaveChange(course.id, true);
        const body = await publishCourseSaves();
        if (!body?.counts) noteCourseSaveChange(course.id, false);
      }}
    >
      {visibleSaved ? '저장됨' : '이 코스 저장하기'}
    </button>
  );
}
