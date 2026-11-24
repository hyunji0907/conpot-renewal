'use client';

import { useRouter } from 'next/navigation';
import { CourseRow } from '@/components/photo';
import { SUGGESTED_COURSES } from '@/app/page';

export default function MoreCoursesPage() {
  const router = useRouter();

  return (
    <div className="pb-6">
      <div className="flex h-14 items-center px-3">
        <button type="button" onClick={() => router.back()} className="text-base font-bold" aria-label="뒤로">
          ←
        </button>
      </div>
      <div className="flex flex-col gap-4 px-4">
        {SUGGESTED_COURSES.map((course) => (
          <CourseRow key={course.seed} href="/courses/jeonju-2521" author="dokbokki" {...course} />
        ))}
      </div>
    </div>
  );
}
