'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CoursePhotoReel, courseGallery } from '@/components/course-cover';
import { CourseItinerary } from '@/components/course-stops';
import { CourseLinkChip } from '@/components/course-link';
import { SaveCourseButton } from '@/components/save-course-button';
import { MapPin, Photo } from '@/components/photo';
import { contentOf, courseAuthor, courseOf, courseSummary } from '@/lib/catalog-view';
import { loadCourses, loadVisits, subscribeCourses, type PlaceVisit } from '@/lib/course-store';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';

type PageProps = { params: Promise<{ id: string }> };

export default function CourseDetailPage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const { catalog, error } = useCatalog();
  const viewer = useViewer();
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [savedTick, setSavedTick] = useState(0);
  const course = courseOf(catalog, id);
  const savedCopyId = viewer.signedIn ? (loadCourses().find((item) => item.sourceId === id)?.id ?? null) : null;
  void savedTick;

  useEffect(() => subscribeCourses(() => setSavedTick((value) => value + 1)), []);

  useEffect(() => {
    if (savedCopyId) router.replace(`/courses/mine/${savedCopyId}`);
  }, [savedCopyId, router]);

  useEffect(() => {
    if (!viewer.signedIn || savedCopyId) {
      setVisits([]);
      return;
    }
    const load = () => setVisits(loadVisits());
    load();
    return subscribeCourses(load);
  }, [viewer.signedIn, savedCopyId]);

  if (!viewer.ready || savedCopyId) {
    return <div className="p-4 text-sm font-bold text-[#464a4d]">코스를 불러오는 중...</div>;
  }

  if (!catalog) {
    return <div className="p-4 text-sm font-bold text-[#464a4d]">{error || '코스를 불러오는 중...'}</div>;
  }

  if (!course) {
    return (
      <div className="px-4 pt-4">
        <button type="button" onClick={() => router.push('/courses')} className="mb-8 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a]" aria-label="뒤로">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="text-center text-lg font-bold">코스를 찾지 못했습니다.</p>
      </div>
    );
  }

  const summary = courseSummary(catalog, course);
  const author = courseAuthor(catalog, course.author, viewer);
  const content = contentOf(catalog, course.contentId);
  const photos = courseGallery(course.stops, course.entries, course.cover);

  return (
    <div className="pb-28">
      <div className="relative h-56 bg-[#d9e2ea]">
        <CoursePhotoReel photos={photos} label={course.title} />
        <button
          type="button"
          onClick={() => router.back()}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a] shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
          aria-label="뒤로"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="px-4 pt-4">
        {!course.published ? <p className="mb-3 rounded-lg bg-[#fff6e8] px-3 py-2 text-xs font-bold text-[#8a5a00]">비공개 코스입니다. 앱 목록에는 나오지 않습니다.</p> : null}
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author.name} src={author.image || undefined} alt="" />
          </span>
          <p className="text-sm font-bold">{author.name}</p>
        </div>

        <p className="mt-3 flex items-center gap-1 text-sm font-bold text-[#464a4d]">
          <MapPin />
          {summary.region} · <span className="text-[#6f31f9]">총 {summary.count}곳</span>
        </p>
        <h1 className="mt-1 text-xl font-bold">{course.title}</h1>
        {course.subtitle ? <p className="mt-1 text-sm font-bold text-[#464a4d]">{course.subtitle}</p> : null}
        {content ? <p className="mt-1 text-sm font-bold text-[#6f31f9]">{content.title}</p> : null}
        {course.intro ? <p className="mt-2 text-sm font-bold text-[#464a4d]">{course.intro}</p> : null}
        {course.links.map((link) => (
          <CourseLinkChip key={link} link={link} />
        ))}
      </div>

      <CourseItinerary catalog={catalog} dayCount={course.dayCount} stops={course.stops} entries={course.entries} visits={visits} />
      <div className="fixed bottom-14 left-1/2 z-20 w-full max-w-[360px] -translate-x-1/2 bg-white px-4 py-3">
        <SaveCourseButton course={course} className="flex h-12 w-full items-center justify-center rounded-xl text-base font-bold" />
      </div>
    </div>
  );
}
