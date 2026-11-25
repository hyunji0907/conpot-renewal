'use client';

import { useRouter } from 'next/navigation';
import { routeForStops } from '@/components/google-map';
import { CourseRow } from '@/components/photo';
import { courseUpdatedLabel, placeOf, publicCourses } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';

export default function MoreCoursesPage() {
  const router = useRouter();
  const { catalog } = useCatalog();
  const courses = publicCourses(catalog);

  return (
    <div className="pb-6">
      <div className="flex h-14 items-center px-3">
        <button type="button" onClick={() => router.back()} className="text-base font-bold" aria-label="뒤로">
          ←
        </button>
      </div>
      <div className="flex flex-col gap-4 px-4">
        {courses.map((course) => (
          <CourseRow
            key={course.id}
            href={`/courses/${course.id}`}
            title={course.title}
            subtitle={course.subtitle}
            author={course.author || '콘팟'}
            meta={courseUpdatedLabel(course.updatedAt)}
            cover={course.cover}
            route={routeForStops(course.stops, (placeId) => placeOf(catalog, placeId))}
          />
        ))}
        {catalog && courses.length === 0 ? <p className="text-sm font-bold text-[#8b9399]">공개된 코스가 없어요.</p> : null}
      </div>
    </div>
  );
}
