'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CourseRouteMap, routeForStops } from '@/components/google-map';
import { CreateCourseLink } from '@/components/create-course-link';
import { MapPin, Photo, ProgressRate } from '@/components/photo';
import { dropMissingStops, loadCourses, loadVisits, subscribeCourses, type MyCourse, type PlaceVisit } from '@/lib/course-store';
import { courseSummary, placeOf, publicCourses, regionOf } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';

const CARD_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };

function CourseCard({ title, region, count, href, author, progress, route = [], cover }: { title: string; region: string; count: string; href: string; author: string; progress?: number; route?: ReturnType<typeof routeForStops>; cover?: string }) {
  return (
    <article className="overflow-hidden rounded-[20px] border border-[#e8eef2]">
      <div className="relative h-40 bg-[#d9e2ea]">
        {cover ? <Photo src={cover} alt={title} /> : <CourseRouteMap days={route} markerScale={8} padding={CARD_PADDING} />}
      </div>
      <div className="px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-bold">
          <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author} alt="" />
          </span>
          {author}
        </p>
        <Link href={href} className="mt-1 block text-lg font-bold">
          {title}
        </Link>
        <p className="mt-1 flex items-center gap-0.5 text-sm font-bold">
          <MapPin />
          <span className="truncate">{region} ·</span>
          <span className="shrink-0 text-[#6f31f9]">{count}</span>
        </p>
        {progress === undefined ? (
          <Link href="/login" className="mt-3 ml-auto flex w-fit rounded-lg bg-[#6f31f9] px-3 py-2 text-sm font-bold text-white">
            이 코스 저장하기
          </Link>
        ) : (
          <div className="mt-3">
            <ProgressRate rate={progress} />
          </div>
        )}
      </div>
    </article>
  );
}

function CoursesBody() {
  const tab = useSearchParams().get('tab');
  const mine = tab === 'mine' || tab === 'empty';
  const { catalog } = useCatalog();
  const published = publicCourses(catalog);
  const routeFor = (stops: { placeId: string; day: number; order: number }[]) => routeForStops(stops, (placeId) => placeOf(catalog, placeId));
  const [saved, setSaved] = useState<MyCourse[]>([]);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);

  useEffect(() => {
    const load = () => {
      setSaved(loadCourses());
      setVisits(loadVisits());
    };
    load();
    return subscribeCourses(load);
  }, []);

  useEffect(() => {
    if (!catalog) return;
    const ids = catalog.places.map((place) => place.id);
    saved.forEach((course) => dropMissingStops(course.id, ids));
  }, [catalog, saved]);

  return (
    <div className="px-4 pb-8 pt-3">
      <div className="flex h-10 rounded-[9px] bg-black/5 p-0.5 text-sm font-bold">
        <Link href="/courses" className={`flex flex-1 items-center justify-center rounded-lg ${mine ? '' : 'border border-[#e8eef2] bg-white'}`}>
          사용자 코스
        </Link>
        <Link href="/courses?tab=mine" className={`flex flex-1 items-center justify-center rounded-lg ${mine ? 'border border-[#e8eef2] bg-white' : ''}`}>
          내 코스
        </Link>
      </div>
      <div className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-[#e8eef2] px-3 text-base font-bold text-[#a4adb2]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        작품명으로 검색
      </div>
      <button type="button" className="mt-3 inline-flex h-9 items-center gap-1 rounded-full border border-[#e8eef2] px-3 text-sm font-bold text-[#464a4d]">
        국가, 지역 선택
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {mine && saved.length === 0 ? (
        <section className="mt-10 text-center">
          <p className="text-lg font-bold">아직 담은 코스가 없어요.</p>
          <p className="mt-2 text-sm font-bold text-[#464a4d]">나만의 성지순례 지도를 제작해보세요.</p>
          <CreateCourseLink className="mt-4 flex h-10 items-center justify-center rounded-lg bg-[#6f31f9] text-sm font-bold text-white">
            나만의 코스 만들기
          </CreateCourseLink>
        </section>
      ) : null}

      {mine && saved.length > 0 ? (
        <div className="mt-4 flex flex-col gap-4">
          {saved.map((course) => {
            const visited = course.stops.filter((stop) => visits.some((visit) => visit.placeId === stop.placeId)).length;
            const progress = course.stops.length ? Math.round((visited / course.stops.length) * 100) : 0;
            const place = placeOf(catalog, course.stops[0]?.placeId ?? '');
            const region = place ? regionOf(catalog, place.regionId)?.label : '';
            return (
              <CourseCard
                key={course.id}
                title={course.title || '제목 없는 코스'}
                region={region || '장소 없음'}
                count={`총 ${course.stops.length}곳`}
                href={`/courses/mine/${course.id}`}
                author="sojuhanjan"
                progress={progress}
                cover={course.cover}
                route={routeFor(course.stops)}
              />
            );
          })}
          <CreateCourseLink className="flex h-10 items-center justify-center rounded-lg bg-[#6f31f9] text-sm font-bold text-white">
            나만의 코스 만들기
          </CreateCourseLink>
        </div>
      ) : null}

      {mine && saved.length === 0 && published[0] ? (
        <>
          <h2 className="mt-8 text-xl font-bold">처음이라면 이 코스부터</h2>
          <div className="mt-4 flex flex-col gap-4">
            <CourseCard
              title={published[0].title}
              region={courseSummary(catalog, published[0]).region}
              count={`총 ${courseSummary(catalog, published[0]).count}곳`}
              href={`/courses/${published[0].id}`}
              author={published[0].author || '콘팟'}
              cover={published[0].cover}
              route={routeFor(published[0].stops)}
            />
          </div>
        </>
      ) : null}

      {mine ? null : !catalog ? (
        <p className="mt-10 text-center text-sm font-bold text-[#8b9399]">코스를 불러오는 중...</p>
      ) : published.length === 0 ? (
        <p className="mt-10 text-center text-sm font-bold text-[#8b9399]">아직 공개된 코스가 없어요.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          {published.map((course) => {
            const summary = courseSummary(catalog, course);
            return (
              <CourseCard
                key={course.id}
                title={course.title}
                region={summary.region}
                count={`총 ${summary.count}곳`}
                href={`/courses/${course.id}`}
                author={course.author || '콘팟'}
                cover={course.cover}
                route={routeFor(course.stops)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<div className="p-4">코스를 불러오는 중...</div>}>
      <CoursesBody />
    </Suspense>
  );
}
