'use client';

import { useRouter } from 'next/navigation';
import { routeForStops } from '@/components/google-map';
import { CourseRow, PhotoBatch } from '@/components/photo';
import { CourseRowSkeleton } from '@/components/skeleton';
import { courseAuthor, courseUpdatedLabel, placeOf, publicCourses } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';
import { slideAway } from '@/lib/slide-away';

export default function MoreCoursesPage() {
  const router = useRouter();
  const { catalog } = useCatalog();
  const viewer = useViewer();
  const courses = publicCourses(catalog);

  return (
    <div className="pb-6">
      <div className="flex h-14 items-center px-3">
        <button type="button" onClick={() => slideAway(() => router.back())} className="text-base font-bold" aria-label="뒤로">
          ←
        </button>
      </div>
      <div className="flex flex-col gap-4 px-4">
        {!catalog ? Array.from({ length: 4 }, (_, index) => <CourseRowSkeleton key={index} />) : (
        <PhotoBatch
          fallback={
            <>
              <CourseRowSkeleton />
              <CourseRowSkeleton />
              <CourseRowSkeleton />
              <CourseRowSkeleton />
            </>
          }
          watchKey={courses.map((course) => course.id).join()}
        >
        {courses.map((course) => {
          const author = courseAuthor(catalog, course.author, viewer);
          return (
            <CourseRow
              key={course.id}
              href={`/courses/${course.id}`}
              title={course.title}
              subtitle={course.subtitle}
              author={author.name}
              authorImage={author.image}
              meta={courseUpdatedLabel(course.updatedAt)}
              cover={course.cover}
              route={routeForStops(course.stops, (placeId) => placeOf(catalog, placeId))}
            />
          );
        })}
        </PhotoBatch>
        )}
        {catalog && courses.length === 0 ? <p className="text-sm font-bold text-[#8b9399]">공개된 코스가 없어요.</p> : null}
      </div>
    </div>
  );
}
