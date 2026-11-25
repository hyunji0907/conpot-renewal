'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CourseRouteMap, routeForStops } from '@/components/google-map';
import { CoursePhotoReel, courseGallery } from '@/components/course-cover';
import { CourseLinkChip } from '@/components/course-link';
import { MapPin, Photo } from '@/components/photo';
import { contentOf, courseOf, courseSummary, placeOf } from '@/lib/catalog-view';
import { emptyStopNote } from '@/lib/catalog';
import { useCatalog } from '@/lib/use-catalog';

type PageProps = { params: Promise<{ id: string }> };

const MAP_PADDING = { top: 24, right: 24, bottom: 24, left: 24 };

export default function CourseDetailPage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const { catalog, error } = useCatalog();
  const [tab, setTab] = useState('all');
  const course = courseOf(catalog, id);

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
  const content = contentOf(catalog, course.contentId);
  const days = Array.from({ length: course.dayCount }, (_, index) => index + 1);
  const visibleDays = tab === 'all' ? days : days.filter((day) => String(day) === tab);
  const routeStops = tab === 'all' ? course.stops : course.stops.filter((stop) => String(stop.day) === tab);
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
            <Photo seed={course.author || '콘팟'} alt="" />
          </span>
          <p className="text-sm font-bold">{course.author || '콘팟'}</p>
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

        <div className="scrollbar-none mt-5 flex gap-4 overflow-x-auto text-base font-bold">
          <button type="button" onClick={() => setTab('all')} className={tab === 'all' ? 'border-b-2 border-[#17191a] pb-1 text-[#17191a]' : 'pb-1 text-[#a4adb2]'}>
            전체
          </button>
          {days.map((day) => (
            <button key={day} type="button" onClick={() => setTab(String(day))} className={tab === String(day) ? 'border-b-2 border-[#17191a] pb-1 text-[#17191a]' : 'pb-1 text-[#a4adb2]'}>
              {day}일차
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4 h-44 overflow-hidden bg-[#d9e2ea]">
        <CourseRouteMap days={routeForStops(routeStops, (placeId) => placeOf(catalog, placeId))} padding={MAP_PADDING} markerScale={8} />
      </div>

      <div className="flex flex-col gap-8 px-4 pb-4 pt-4">
        {visibleDays.map((day) => {
          const stops = course.stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
          return (
            <section key={day}>
              <p className="text-sm font-bold">
                {day}일차 <span className="text-[#6f31f9]">{stops.length}곳</span>
              </p>
              {stops.length === 0 ? <p className="mt-3 text-sm font-bold text-[#8b9399]">이 일차에 장소가 없어요.</p> : null}
              <div className="mt-4 flex flex-col gap-5">
                {stops.map((stop, index) => {
                  const place = placeOf(catalog, stop.placeId);
                  if (!place) return null;
                  const note = course.entries?.[stop.placeId] ?? emptyStopNote();
                  const photos = note.photos;
                  return (
                    <article key={stop.placeId} className="flex gap-3">
                      <span className="w-4 pt-0.5 text-lg font-bold">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        {catalog?.places.some((item) => item.id === place.id) ? (
                          <Link href={`/places/${place.id}`} className="text-base font-bold">
                            {place.name}
                          </Link>
                        ) : (
                          <p className="text-base font-bold">{place.name}</p>
                        )}
                        <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
                        {note.rating > 0 ? <p className="mt-1 text-sm font-bold text-[#6f31f9]">{'★'.repeat(note.rating)}{'☆'.repeat(5 - note.rating)}</p> : null}
                        {photos.length > 0 ? (
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {photos.slice(0, 3).map((photo) => (
                              <div key={photo} className="h-20 overflow-hidden rounded-lg bg-[#d9e2ea]">
                                <Photo src={photo} alt={place.name} />
                              </div>
                            ))}
                          </div>
                        ) : null}
                        {note.description ? <p className="mt-2 text-sm font-bold">{note.description}</p> : null}
                        {note.tips.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {note.tips.map((tip) => (
                              <span key={tip} className="rounded-full border border-[#6f31f9] bg-[#f5f1ff] px-2 py-1 text-xs font-bold text-[#6f31f9]">
                                {tip}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="fixed bottom-14 left-1/2 z-20 w-full max-w-[360px] -translate-x-1/2 bg-white px-4 py-3">
        <Link href="/login" className="flex h-12 items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white">
          이 코스 저장하기
        </Link>
      </div>
    </div>
  );
}
