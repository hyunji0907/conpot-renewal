'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CourseRow, Photo } from '@/components/photo';
import { isPlaceSaved, markVisit, placeById, subscribeCourses, togglePlaceSave, visitFor } from '@/lib/course-store';

type PageProps = { params: Promise<{ id: string }> };

const VIDEOS = [
  { label: '관련 영상', seed: 'goblin-video' },
  { label: '콘팟 릴스', seed: 'goblin-reel' },
  { label: '메인 예고편', seed: 'goblin-trailer' },
];

const COURSES = [
  { title: '도깨비 팬이라면 가봐야 할', subtitle: '촬영지 성지순례 코스', seed: 'goblin-course', meta: '오늘' },
  { title: '도깨비 명장면이 탄생한', subtitle: '주문진 해변 여행', seed: 'jumunjin-course', meta: '10월 26일' },
  { title: '드라마 <도깨비>의 국내', subtitle: '촬영지만 모아보기', seed: 'goblin-korea', meta: '10월 26일' },
];

function VideoStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-4 flex cursor-grab gap-4 overflow-x-auto px-5 active:cursor-grabbing"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(event) => {
        const el = ref.current;
        if (!el) return;
        drag.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: el.scrollLeft, moved: false };
        el.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const el = ref.current;
        if (!el || drag.current.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.current.startX;
        if (Math.abs(dx) > 6) drag.current.moved = true;
        el.scrollLeft = drag.current.scrollLeft - dx;
      }}
      onPointerUp={(event) => {
        if (drag.current.pointerId === event.pointerId) drag.current.pointerId = -1;
      }}
      onPointerCancel={() => {
        drag.current.pointerId = -1;
      }}
    >
      {children}
    </div>
  );
}

const TRANSIT = [
  { label: '공항 · 김포국제공항', distance: '17.3km' },
  { label: '지하철역 · 안국', distance: '400m' },
  { label: '기차역 · 서울역', distance: '2.9km' },
];

export default function PlacePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const place = placeById(id) ?? { id: 'dokkaebi', name: '도깨비 방파제', address: '강원 강릉시 주문진읍 교항리 81-151', seed: 'dokkaebi-breakwater' };
  const [visitOpen, setVisitOpen] = useState(false);
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const load = () => {
      setVisitDate(visitFor(place.id)?.date ?? null);
      setSaved(isPlaceSaved(place.id));
    };
    load();
    return subscribeCourses(load);
  }, [place.id]);

  const openVisit = () => {
    markVisit(place.id);
    setVisitDate(visitFor(place.id)?.date ?? null);
    setVisitOpen(true);
  };

  useEffect(() => {
    if (!visitOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visitOpen]);

  return (
    <div className="pb-6">
      <div className="relative">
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
      <div className="grid grid-cols-2">
        <div className="h-[246px] bg-[#d9e2ea]">
          <Photo seed={place.seed} alt={place.name} />
        </div>
        <div className="h-[246px] bg-[#d9e2ea]">
          <Photo seed={`${place.seed}-2`} alt="" />
        </div>
      </div>
      </div>
      <div className="px-5 pt-4">
        <h1 className="text-[32px] font-bold leading-10">{place.name}</h1>
        <p className="mt-1 text-sm font-bold">도깨비(2016) · ★ 4.7 (5,312명)</p>
        <div className="mt-2 flex gap-2 text-xs font-bold text-[#464a4d]">
          <span className="rounded-lg bg-[#f2f8fc] px-2 py-1">#강릉여행</span>
          <span className="rounded-lg bg-[#f2f8fc] px-2 py-1">#도깨비</span>
          <span className="rounded-lg bg-[#f2f8fc] px-2 py-1">#성지순례</span>
        </div>
      </div>
      <VideoStrip>
        {VIDEOS.map((video) => (
          <div key={video.label} className="w-[126px] shrink-0">
            <div className="h-[74px] overflow-hidden rounded-lg bg-[#d9e2ea]">
              <Photo seed={video.seed} alt={video.label} />
            </div>
            <p className="mt-1 text-sm font-bold">{video.label}</p>
          </div>
        ))}
      </VideoStrip>
      <div className="mt-4 grid grid-cols-3 border-y border-[#e8eef2] py-3 text-center text-sm font-bold">
        <button type="button" aria-pressed={saved} onClick={() => togglePlaceSave(place.id)} className={`flex flex-col items-center gap-1 ${saved ? 'text-[#6f31f9]' : 'text-[#464a4d]'}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 20.2s-6.8-4.2-6.8-8.7a3.9 3.9 0 0 1 6.8-2.6 3.9 3.9 0 0 1 6.8 2.6c0 4.5-6.8 8.7-6.8 8.7Z" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          저장
        </button>
        <button type="button" aria-pressed={Boolean(visitDate)} onClick={openVisit} className={`flex flex-col items-center gap-1 border-x border-[#e8eef2] ${visitDate ? 'text-[#6f31f9]' : 'text-[#464a4d]'}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          방문 인증
        </button>
        <button type="button" className="flex flex-col items-center gap-1 text-[#464a4d]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="6.5" cy="12" r="2" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="17" cy="7" r="2" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="17" cy="17" r="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="m8.3 11.1 6.8-3.2M8.3 12.9l6.8 3.2" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          공유
        </button>
      </div>
      <section className="px-4 pt-4">
        <h2 className="text-xl font-bold">위치/교통</h2>
        <div className="mt-3 h-[180px] overflow-hidden rounded-lg bg-[#d9e2ea]">
          <Photo seed="place-map" alt="위치 지도" />
        </div>
        <p className="mt-3 text-lg font-bold">{place.address}</p>
        <p className="mt-4 text-base font-bold">길안내</p>
        <p className="mt-2 flex items-center justify-between text-sm font-bold text-[#464a4d]">
          <span>북촌한옥마을</span>
          <span>1.0km</span>
        </p>
        <p className="mt-4 text-base font-bold">대중교통</p>
        <div className="mt-2 flex flex-col gap-1.5">
          {TRANSIT.map((item) => (
            <p key={item.label} className="flex items-center justify-between text-sm font-bold text-[#464a4d]">
              <span>{item.label}</span>
              <span>{item.distance}</span>
            </p>
          ))}
        </div>
      </section>
      <section className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">사용자들의 코스</h2>
          <button type="button" className="flex h-8 w-8 items-center justify-center text-[#8b9399]" aria-label="더보기">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="mt-3 flex flex-col gap-4">
          {COURSES.map((course) => (
            <CourseRow key={course.seed} href="/map/courses/goblin" author="dokbokki" {...course} />
          ))}
        </div>
      </section>
      {visitOpen ? (
        <div className="fixed bottom-0 left-1/2 z-30 flex h-dvh w-full max-w-[360px] -translate-x-1/2 flex-col justify-end">
          <button type="button" className="absolute inset-0 bg-black/45" aria-label="배경 닫기" onClick={() => setVisitOpen(false)} />
          <div className="animate-sheet-up relative rounded-t-[28px] bg-white px-5 pb-8 pt-6 text-center">
            <button type="button" className="absolute right-4 top-4 text-2xl leading-none text-[#8b9399]" aria-label="닫기" onClick={() => setVisitOpen(false)}>
              ×
            </button>
            <div className="relative mx-auto flex h-[156px] w-[156px] flex-col items-center justify-center text-[#6f31f9]">
              <svg className="absolute inset-0" viewBox="0 0 156 156" fill="none" aria-hidden="true">
                <circle cx="78" cy="78" r="72" stroke="currentColor" strokeWidth="3" />
              </svg>
              <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M34 16a14 14 0 1 0 3.2 12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                <path d="m33 9 6.5 9-10 1" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-1 text-[13px] font-bold leading-tight">
                방문 인증
                <br />
                {visitDate ?? '오늘'}
              </p>
            </div>
            <p className="mt-6 text-xl font-bold">방문 인증 완료!</p>
            <p className="mt-2 text-base font-bold">
              <span className="text-[#6f31f9]">{place.name}</span>에 다녀왔어요.
            </p>
            <button type="button" onClick={() => setVisitOpen(false)} className="mt-8 flex h-12 w-full items-center justify-center rounded-xl border border-[#e6e8ea] text-base font-bold">
              닫기
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
