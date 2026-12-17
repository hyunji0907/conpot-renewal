'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CourseRouteMap, routeForStops } from '@/components/google-map';
import { CreateCourseLink } from '@/components/create-course-link';
import { SaveCourseButton } from '@/components/save-course-button';
import { MapPin, Photo, PhotoBatch, ProgressRate } from '@/components/photo';
import { CourseCardSkeleton } from '@/components/skeleton';
import { courseVisits, discardEmptyDrafts, dropMissingStops, isSavedCourse, loadCourses, loadVisits, repairSavedCopy, stampSavedCourses, subscribeCourses, type MyCourse, type PlaceVisit } from '@/lib/course-store';
import { courseAuthor, courseOf, courseSummary, dominantRegion, knownPlaceIds, placeOf, publicCourses } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';

const CARD_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };

function CourseCard({ title, region, count, href, author, image, progress, route = [], cover, save, kind }: { title: string; region: string; count: string; href: string; author: string; image?: string; progress?: number; route?: ReturnType<typeof routeForStops>; cover?: string; save?: { id: string; title: string; intro: string; dayCount: number; links: string[]; cover: string; stops: { placeId: string; day: number; order: number }[]; entries: Record<string, { rating: number; description: string; tips: string[]; photos: string[] }> }; kind?: 'created' | 'saved' }) {
  const router = useRouter();
  return (
    <article
      className="press-wash cursor-pointer overflow-hidden rounded-[20px] border border-[#e8eef2]"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('button, a')) return;
        router.push(href);
      }}
    >
      <div className="relative h-40 bg-[#d9e2ea]">
        {cover ? <Photo src={cover} alt={title} /> : <CourseRouteMap days={route} markerScale={8} padding={CARD_PADDING} />}
      </div>
      <div className="px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-bold">
          <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author} src={image || undefined} alt="" />
          </span>
          {author}
        </p>
        {kind ? <p className={`mt-2 text-xs font-bold ${kind === 'saved' ? 'text-[#757b80]' : 'text-[#6f31f9]'}`}>{kind === 'saved' ? '저장한 코스' : '내가 만든 코스'}</p> : null}
        <Link href={href} className="mt-2 block text-lg font-bold leading-[1.2]">
          {title}
        </Link>
        <p className="mt-2 flex items-center gap-0.5 text-sm font-bold">
          <MapPin />
          <span className="truncate text-[#5c6368]">{region} ·</span>
          <span className="shrink-0 text-[#6f31f9]">{count}</span>
        </p>
        {progress === undefined && save ? (
          <SaveCourseButton course={save} className="mt-1 ml-auto flex h-11 w-fit items-center rounded-lg px-4 text-base font-bold" />
        ) : progress === undefined ? null : (
          <div className="mt-3">
            <ProgressRate rate={progress} />
          </div>
        )}
      </div>
    </article>
  );
}

function savedCourseState(courseId: string, stops: { placeId: string }[], copies: MyCourse[], visits: PlaceVisit[], signedIn: boolean) {
  if (!signedIn) return null;
  const copy = copies.find((item) => item.sourceId === courseId);
  if (!copy) return null;
  const matched = stops.filter((stop) => courseVisits(copy, visits).some((visit) => visit.placeId === stop.placeId)).length;
  return { href: `/courses/mine/${copy.id}`, progress: stops.length ? Math.round((matched / stops.length) * 100) : 0 };
}

function CoursesBody() {
  const tab = useSearchParams().get('tab');
  const mine = tab === 'mine' || tab === 'empty';
  const { catalog } = useCatalog();
  const viewer = useViewer();
  const published = publicCourses(catalog);
  const routeFor = (stops: { placeId: string; day: number; order: number }[]) => routeForStops(stops, (placeId) => placeOf(catalog, placeId));
  const [saved, setSaved] = useState<MyCourse[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [sort, setSort] = useState<'latest' | 'popular'>('latest');
  const created = viewer.signedIn ? saved.filter((course) => !isSavedCourse(course) && !course.draft) : [];
  const visible = saved.filter((course) => !course.draft);

  useEffect(() => {
    const load = () => {
      stampSavedCourses();
      discardEmptyDrafts();
      setSaved(loadCourses());
      setVisits(loadVisits());
      setSavedReady(true);
    };
    load();
    return subscribeCourses(load);
  }, []);

  useEffect(() => {
    if (!catalog) return;
    catalog.courses.forEach((course) => repairSavedCopy(course));
    const ids = knownPlaceIds(catalog);
    loadCourses().forEach((course) => dropMissingStops(course.id, ids));
  }, [catalog]);

  return (
    <div className="px-4 pb-8 pt-3">
      <div className="relative flex h-10 rounded-[9px] bg-black/5 p-0.5 text-sm font-bold">
        <span
          aria-hidden
          className="tab-indicator-slide pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg border border-[#e8eef2] bg-white"
          style={{ transform: `translateX(${mine ? '100%' : '0'})` }}
        />
        <Link href="/courses" className="relative z-10 flex flex-1 items-center justify-center rounded-lg">
          사용자 코스
        </Link>
        <Link href="/courses?tab=mine" className="relative z-10 flex flex-1 items-center justify-center rounded-lg">
          내 코스
        </Link>
      </div>
      <div className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-[#e8eef2] px-3 text-base font-bold text-[#a4adb2]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        코스명 검색
      </div>
      {mine ? null : (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setSort('latest')} className={`h-9 rounded-full px-4 text-sm font-bold ${sort === 'latest' ? 'bg-[#6f31f9] text-white' : 'press-wash border border-[#e8eef2] bg-white'}`}>
            최신순
          </button>
          <button type="button" onClick={() => setSort('popular')} className={`h-9 rounded-full px-4 text-sm font-bold ${sort === 'popular' ? 'bg-[#6f31f9] text-white' : 'press-wash border border-[#e8eef2] bg-white'}`}>
            인기순
          </button>
        </div>
      )}

      {mine && (!viewer.ready || (viewer.signedIn && !savedReady)) ? (
        <div className="mt-4 flex flex-col gap-4">
          <CourseCardSkeleton />
          <CourseCardSkeleton />
          <CourseCardSkeleton />
        </div>
      ) : null}

      {mine && viewer.ready && !viewer.signedIn ? (
        <section className="fixed inset-x-0 top-0 bottom-[calc(3.5rem-var(--keyboard-cover))] z-10 flex w-full flex-col items-center justify-center px-4 text-center md:left-1/2 md:right-auto md:max-w-[360px] md:-translate-x-1/2">
          <p className="text-lg font-bold">로그인하면 내 코스를 볼 수 있어요.</p>
          <p className="mt-2 text-sm font-bold text-[#464a4d]">저장한 코스와 직접 만든 코스는 로그인한 뒤에 열려요.</p>
          <Link href="/login?callbackUrl=%2Fcourses%3Ftab%3Dmine" className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-[#6f31f9] text-base font-bold text-white">
            로그인
          </Link>
        </section>
      ) : null}

      {mine && viewer.signedIn && savedReady && visible.length === 0 ? (
        <section className="mt-10 text-center">
          <p className="text-lg font-bold">아직 담은 코스가 없어요.</p>
          <p className="mt-2 text-sm font-bold text-[#464a4d]">나만의 성지순례 지도를 제작해보세요.</p>
        </section>
      ) : null}

      {mine && viewer.signedIn && visible.length > 0 ? (
        <PhotoBatch
          fallback={
            <div className="mt-4 flex flex-col gap-4">
              <CourseCardSkeleton />
              <CourseCardSkeleton />
              <CourseCardSkeleton />
            </div>
          }
          watchKey={visible.map((course) => course.id).join()}
        >
        <div className="mt-4 flex flex-col gap-4">
          {visible.map((course) => {
            const visited = course.stops.filter((stop) => courseVisits(course, visits).some((visit) => visit.placeId === stop.placeId)).length;
            const progress = course.stops.length ? Math.round((visited / course.stops.length) * 100) : 0;
            const region = dominantRegion(catalog, course.stops);
            const source = course.sourceId ? courseOf(catalog, course.sourceId) : null;
            const author = source ? courseAuthor(catalog, source.author, viewer) : { name: viewer.name, image: viewer.image };
            return (
              <CourseCard
                key={course.id}
                title={course.title || '제목 없는 코스'}
                region={region || '장소 없음'}
                count={`총 ${course.stops.length}곳`}
                href={`/courses/mine/${course.id}`}
                author={author.name}
                image={author.image}
                progress={progress}
                cover={course.cover}
                route={routeFor(course.stops)}
                kind={isSavedCourse(course) ? 'saved' : 'created'}
              />
            );
          })}
        </div>
        </PhotoBatch>
      ) : null}

      {mine && viewer.signedIn && savedReady && visible.length === 0 && published[0] ? (
        <>
          <div className="mt-8 -mx-4 h-4 bg-[#f3f5f7]" />
          <h2 className="mt-8 text-xl font-bold">처음이라면 이 코스부터</h2>
          <div className="mt-4 flex flex-col gap-4">
            {(() => {
              const savedState = savedCourseState(published[0].id, published[0].stops, saved, visits, viewer.signedIn);
              return (
                <CourseCard
                  title={published[0].title}
                  region={courseSummary(catalog, published[0]).region}
                  count={`총 ${courseSummary(catalog, published[0]).count}곳`}
                  href={savedState?.href ?? `/courses/${published[0].id}`}
                  author={courseAuthor(catalog, published[0].author, viewer).name}
                  image={courseAuthor(catalog, published[0].author, viewer).image}
                  cover={published[0].cover}
                  route={routeFor(published[0].stops)}
                  save={savedState ? undefined : published[0]}
                  kind={savedState ? 'saved' : undefined}
                  progress={savedState?.progress}
                />
              );
            })()}
          </div>
        </>
      ) : null}

      {mine ? null : !catalog ? (
        <div className="mt-4 flex flex-col gap-4">
          <CourseCardSkeleton />
          <CourseCardSkeleton />
          <CourseCardSkeleton />
        </div>
      ) : published.length === 0 && created.length === 0 ? (
        <p className="mt-10 text-center text-sm font-bold text-[#8b9399]">아직 공개된 코스가 없어요.</p>
      ) : (
        <PhotoBatch
          fallback={
            <div className="mt-4 flex flex-col gap-4">
              <CourseCardSkeleton />
              <CourseCardSkeleton />
              <CourseCardSkeleton />
            </div>
          }
          watchKey={[...created, ...published].map((course) => course.id).join()}
        >
        <div className="mt-4 flex flex-col gap-4">
          {created.map((course) => {
            const visited = course.stops.filter((stop) => courseVisits(course, visits).some((visit) => visit.placeId === stop.placeId)).length;
            const progress = course.stops.length ? Math.round((visited / course.stops.length) * 100) : 0;
            const region = dominantRegion(catalog, course.stops);
            return (
              <CourseCard
                key={course.id}
                title={course.title || '제목 없는 코스'}
                region={region || '장소 없음'}
                count={`총 ${course.stops.length}곳`}
                href={`/courses/mine/${course.id}`}
                author={viewer.name}
                image={viewer.image}
                progress={progress}
                cover={course.cover}
                route={routeFor(course.stops)}
                kind="created"
              />
            );
          })}
          {published.map((course) => {
            const summary = courseSummary(catalog, course);
            const author = courseAuthor(catalog, course.author, viewer);
            const savedState = savedCourseState(course.id, course.stops, saved, visits, viewer.signedIn);
            return (
              <CourseCard
                key={course.id}
                title={course.title}
                region={summary.region}
                count={`총 ${summary.count}곳`}
                href={savedState?.href ?? `/courses/${course.id}`}
                author={author.name}
                image={author.image}
                cover={course.cover}
                route={routeFor(course.stops)}
                save={savedState ? undefined : course}
                kind={savedState ? 'saved' : undefined}
                progress={savedState?.progress}
              />
            );
          })}
        </div>
        </PhotoBatch>
      )}
      <div className="pointer-events-none fixed inset-x-0 bottom-14 z-30 h-0 md:left-1/2 md:right-auto md:w-full md:max-w-[360px] md:-translate-x-1/2">
        <CreateCourseLink label="나만의 코스 만들기" className="pointer-events-auto absolute bottom-4 right-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#6f31f9] text-white shadow-[0_8px_16px_rgba(111,49,249,0.28)]">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M14 6v16M6 14h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </CreateCourseLink>
      </div>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 pb-8 pt-3">
          <div className="h-10 rounded-[9px] bg-[#e4e7ea]" />
          <div className="mt-3 h-10 rounded-xl bg-[#e4e7ea]" />
          <div className="mt-4 flex flex-col gap-4">
            <CourseCardSkeleton />
            <CourseCardSkeleton />
          </div>
        </div>
      }
    >
      <CoursesBody />
    </Suspense>
  );
}
