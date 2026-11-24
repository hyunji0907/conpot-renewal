'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Photo, ProgressRate } from '@/components/photo';
import { deleteCourse, getCourse, loadVisits, placeById, regionName, subscribeCourses, type MyCourse, type PlaceVisit } from '@/lib/course-store';

type PageProps = { params: Promise<{ id: string }> };

export default function MyCoursePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const [course, setCourse] = useState<MyCourse | null>(null);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [ready, setReady] = useState(false);
  const [day, setDay] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const load = () => {
      setCourse(getCourse(id));
      setVisits(loadVisits());
      setReady(true);
    };
    load();
    return subscribeCourses(load);
  }, [id]);

  if (!ready) return <div className="p-4 text-sm font-bold text-[#464a4d]">코스를 불러오는 중...</div>;

  if (!course) {
    return (
      <div className="px-4 pt-4 text-center">
        <button type="button" onClick={() => router.push('/courses?tab=mine')} className="mb-8 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a]" aria-label="뒤로">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="text-lg font-bold">저장된 코스가 없어요.</p>
        <Link href={`/courses/mine/${id}/edit`} className="mt-4 inline-flex h-10 items-center rounded-lg bg-[#6f31f9] px-4 text-sm font-bold text-white">
          코스 만들기
        </Link>
      </div>
    );
  }

  const days = Array.from({ length: course.dayCount }, (_, index) => index + 1);
  const stops = course.stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
  const visitedCount = course.stops.filter((stop) => visits.some((visit) => visit.placeId === stop.placeId)).length;
  const progress = course.stops.length ? Math.round((visitedCount / course.stops.length) * 100) : 0;
  const cover = placeById(course.stops[0]?.placeId)?.seed ?? 'my-course-cover';
  const address = placeById(course.stops[0]?.placeId)?.address;
  const region = address ? regionName(address) : '장소 없음';

  return (
    <div className="pb-28">
      <div className="relative h-[260px] bg-[#d9e2ea]">
        <button
          type="button"
          onClick={() => router.push('/courses?tab=mine')}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a] shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
          aria-label="뒤로"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <Photo seed={cover} alt={course.title || '내 코스'} />
        <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
          {visitedCount}/{Math.max(course.stops.length, 1)}
        </span>
      </div>
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed="sojuhanjan" alt="" />
          </span>
          <div>
            <p className="text-sm font-bold">sojuhanjan</p>
            <p className="text-sm font-bold text-[#464a4d]">리뷰 473개 · 사진 722장</p>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1 text-sm font-bold text-[#464a4d]">
          <MapPin />
          {region} · <span className="text-[#6f31f9]">총 {course.stops.length}곳</span>
        </p>
        <h1 className="mt-1 text-xl font-bold">{course.title || '제목 없는 코스'}</h1>
        <div className="mt-3">
          <ProgressRate rate={progress} />
        </div>
        {course.intro ? <p className="mt-3 rounded-xl border border-[#e8eef2] px-3 py-2 text-center text-sm">{course.intro}</p> : null}
        {course.links.map((link) => (
          <p key={link} className="mt-3 truncate rounded-xl bg-[#f5f1ff] px-3 py-2 text-base font-bold text-[#6f31f9]">
            {link}
          </p>
        ))}
      </div>
      <div className="scrollbar-none mt-4 flex gap-4 overflow-x-auto border-b border-[#e8eef2] px-4 text-base font-bold">
        {days.map((item) => (
          <button key={item} type="button" onClick={() => setDay(item)} className={day === item ? 'shrink-0 whitespace-nowrap border-b-2 border-[#17191a] pb-3' : 'shrink-0 whitespace-nowrap pb-3 text-[#a4adb2]'}>
            {item}일차
          </button>
        ))}
      </div>
      <div className="mx-4 mt-4 h-[180px] overflow-hidden rounded-lg bg-[#d9e2ea]">
        <Photo seed="my-course-map" alt="코스 지도" />
      </div>
      <div className="mt-4 flex justify-between px-4 text-sm font-bold text-[#464a4d]">
        <p>{day}일차 <span className="text-[#006fff]">{stops.length}곳</span></p>
        <p>총 이동 약 0분 · 0km</p>
      </div>
      {stops.length === 0 ? <p className="px-4 pt-6 text-sm font-bold text-[#8b9399]">이 일차에 추가한 장소가 없어요.</p> : null}
      {stops.map((stop, index) => {
        const place = placeById(stop.placeId);
        if (!place) return null;
        const entry = course.entries[stop.placeId];
        const visit = visits.find((item) => item.placeId === stop.placeId);
        return (
          <article key={stop.placeId} className="flex gap-3 px-4 pt-4">
            <span className="w-4 pt-0.5 text-lg font-bold">{index + 1}</span>
            <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link href={`/places/${place.id}`} className="text-base font-bold">
                {place.name}
              </Link>
              {visit ? <span className="shrink-0 rounded-md bg-[#22c55e] px-2 py-1 text-[11px] font-bold text-white">{visit.date} 방문</span> : null}
            </div>
            <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
            {entry?.photos.length ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {entry.photos.slice(0, 4).map((photo, photoIndex) => (
                  <div key={`${stop.placeId}-${photoIndex}`} className="h-[92px] overflow-hidden rounded-xl bg-[#d9e2ea]">
                    <img src={photo} alt={place.name} className="block h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ) : null}
            {entry?.description ? <p className="mt-2 text-base font-bold">{entry.description}</p> : null}
            {entry?.tips.length ? (
              <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold text-[#6f31f9]">
                {entry.tips.map((tip) => (
                  <span key={tip} className="rounded-full border border-[#6f31f9] bg-[#f5f1ff] px-2">
                    {tip}
                  </span>
                ))}
              </div>
            ) : null}
            {entry && entry.rating > 0 ? <p className="mt-2 text-sm font-bold text-[#6f31f9]">별점 {entry.rating}점</p> : null}
            </div>
          </article>
        );
      })}
      <div className="px-4 pt-8">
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
                  deleteCourse(id);
                  router.push('/courses?tab=mine');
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
      <div className="fixed bottom-16 left-1/2 w-full max-w-[360px] -translate-x-1/2 px-4">
        <Link href={`/courses/mine/${id}/edit`} className="flex h-12 items-center justify-center rounded-xl border border-[#e8eef2] bg-white text-base font-bold">
          코스 수정하기
        </Link>
      </div>
    </div>
  );
}
