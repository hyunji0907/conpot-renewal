'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CoursePhotoReel, courseGallery } from '@/components/course-cover';
import { CourseItinerary } from '@/components/course-stops';
import { CourseLinkChip } from '@/components/course-link';
import { MapPin, Photo, PhotoBatch, ProgressRate } from '@/components/photo';
import { CourseDetailSkeleton } from '@/components/skeleton';
import { noteCourseSaveChange } from '@/lib/course-save-counts';
import { courseVisits, deleteCourse, dropMissingStops, getCourse, isSavedCourse, loadCourses, loadVisits, publishCourseSaves, stampSavedCourses, subscribeCourses, type MyCourse, type PlaceVisit } from '@/lib/course-store';
import { courseAuthor, courseOf, dominantRegion, knownPlaceIds, placeOf } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';
import { slideAway } from '@/lib/slide-away';

type PageProps = { params: Promise<{ id: string }> };

function displayEntries(
  local: MyCourse['entries'],
  remote?: MyCourse['entries'],
) {
  const ids = new Set([...Object.keys(local), ...Object.keys(remote ?? {})]);
  return Object.fromEntries(
    [...ids].map((id) => {
      const mine = local[id];
      const source = remote?.[id];
      const photos = mine?.photos.filter(Boolean) ?? [];
      return [
        id,
        {
          rating: mine?.rating || source?.rating || 0,
          description: mine?.description || source?.description || '',
          tips: mine?.tips.length ? mine.tips : source?.tips ?? [],
          photos: photos.length ? photos : source?.photos ?? [],
          name: mine?.name?.trim() || '',
          filming: Boolean(mine?.filming),
        },
      ];
    }),
  );
}

export default function MyCoursePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const { catalog } = useCatalog();
  const viewer = useViewer();
  const [course, setCourse] = useState<MyCourse | null>(null);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [record, setRecord] = useState({ courses: 0, photos: 0 });
  const [ready, setReady] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const load = () => {
      stampSavedCourses();
      setCourse(getCourse(id));
      if (viewer.signedIn) {
        setVisits(loadVisits());
        const created = loadCourses().filter((item) => !item.sourceId && !item.draft);
        const photos = created.reduce((sum, item) => sum + Object.values(item.entries).reduce((count, entry) => count + entry.photos.length, 0), 0);
        setRecord({ courses: created.length, photos });
      } else {
        setVisits([]);
        setRecord({ courses: 0, photos: 0 });
      }
      setReady(true);
    };
    load();
    return subscribeCourses(load);
  }, [id, viewer.signedIn]);

  useEffect(() => {
    if (!viewer.ready || viewer.signedIn) return;
    router.replace(`/login?callbackUrl=${encodeURIComponent(`/courses/mine/${id}`)}`);
  }, [viewer.ready, viewer.signedIn, id, router]);

  useEffect(() => {
    if (!catalog) return;
    dropMissingStops(id, knownPlaceIds(catalog));
  }, [catalog, id]);

  useEffect(() => {
    if (ready && viewer.ready && viewer.signedIn && !course) router.replace('/courses?tab=mine');
  }, [ready, viewer.ready, viewer.signedIn, course, router]);

  if (!ready || !viewer.ready || !viewer.signedIn || leaving || !course) return <CourseDetailSkeleton />;

  const keptStops = course.stops.filter((stop) => !catalog || placeOf(catalog, stop.placeId));
  const courseVisitsForProgress = courseVisits(course, visits);
  const visitedCount = keptStops.filter((stop) => courseVisitsForProgress.some((visit) => visit.placeId === stop.placeId)).length;
  const progress = keptStops.length ? Math.round((visitedCount / keptStops.length) * 100) : 0;
  const region = dominantRegion(catalog, keptStops) || '장소 없음';
  const source = course.sourceId ? courseOf(catalog, course.sourceId) : null;
  const saved = isSavedCourse(course);
  const entries = saved ? {} : displayEntries(course.entries, source?.entries);
  const photos = courseGallery(keptStops, entries, course.cover || source?.cover || '');
  const author = saved ? courseAuthor(catalog, source?.author, viewer) : { name: viewer.name, image: viewer.image };

  return (
    <PhotoBatch fallback={<CourseDetailSkeleton />} watchKey={photos.join('\n')}>
    <div className="pb-8">
      <div className="relative h-56 bg-[#d9e2ea]">
        <button
          type="button"
          onClick={() => slideAway(() => router.push('/courses?tab=mine'))}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a] shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
          aria-label="뒤로"
        >
          <span className="text-lg font-bold leading-none" aria-hidden="true">←</span>
        </button>
        <CoursePhotoReel photos={photos} label={course.title || '내 코스'} />
      </div>
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author.name} src={author.image || undefined} alt="" />
          </span>
          <div>
            <p className="text-sm font-bold">{author.name}</p>
            {!saved && !viewer.operator ? <p className="text-sm font-bold text-[#464a4d]">코스 {record.courses}개, 사진 {record.photos}장</p> : null}
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1 text-sm font-bold text-[#464a4d]">
          <MapPin />
          {region} · <span className="text-[#6f31f9]">총 {keptStops.length}곳</span>
        </p>
        <p className={`mt-3 text-xs font-bold ${saved ? 'text-[#757b80]' : 'text-[#6f31f9]'}`}>{saved ? '저장한 코스' : '내가 만든 코스'}</p>
        <h1 className="mt-1 text-xl font-bold">{course.title || '제목 없는 코스'}</h1>
        <div className="mt-3">
          <ProgressRate rate={progress} />
        </div>
        {course.intro ? <p className="mt-4 text-sm font-bold text-[#464a4d]">{course.intro}</p> : null}
        {course.links.map((link) => (
          <CourseLinkChip key={link} link={link} />
        ))}
      </div>
      <CourseItinerary catalog={catalog} dayCount={course.dayCount} stops={keptStops} entries={entries} visits={courseVisitsForProgress} />
      <div className="px-4 pt-8">
        {saved ? null : (
          <Link href={`/courses/mine/${id}/edit`} className="press-wash mb-2 flex h-12 items-center justify-center rounded-xl border border-[#e8eef2] bg-white text-base font-bold">
            코스 수정하기
          </Link>
        )}
        {confirmDelete ? (
          <div>
            <p className="pb-2 text-center text-sm font-bold text-[#464a4d]">코스와 장소 기록이 함께 삭제됩니다.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)} className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#e8eef2] text-base font-bold">
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  const sourceId = course.sourceId;
                  setLeaving(true);
                  deleteCourse(id);
                  if (sourceId) {
                    noteCourseSaveChange(sourceId, false);
                    void publishCourseSaves().then((body) => {
                      if (!body?.counts) noteCourseSaveChange(sourceId, true);
                    });
                  }
                  router.replace('/courses?tab=mine');
                }}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-[#17191a] text-base font-bold text-white"
              >
                삭제
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="flex h-12 w-full items-center justify-center text-base font-bold text-[#d92d20]">
            코스 삭제
          </button>
        )}
      </div>
    </div>
    </PhotoBatch>
  );
}
