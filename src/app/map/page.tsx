'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CourseRow, MapPin, Photo } from '@/components/photo';

const WORKS = [
  {
    title: '도깨비',
    mapSeed: 'map-goblin-search',
    markers: [
      { label: '도깨비 계단', region: '캐나다 퀘벡', className: 'left-[7%] top-[38%]' },
      { label: '샤또 프롱트낙 호텔', region: '캐나다 퀘벡', className: 'left-[28%] top-[24%]' },
      { label: '도깨비 분수', region: '캐나다 퀘벡', className: 'right-[16%] top-[38%]' },
      { label: '쁘띠 셩쁠랑 거리', region: '캐나다 퀘벡', className: 'right-[1%] top-[26%]' },
    ],
    places: [
      { id: 'frontenac', name: '샤또 프롱트낙 호텔', region: '캐나다 퀘벡', seed: 'frontenac' },
      { id: 'dokkaebi', name: '도깨비 방파제', region: '강원도 강릉', seed: 'dokkaebi-breakwater' },
      { id: 'petit-champlain', name: '쁘띠 셩쁠랑 거리', region: '캐나다 퀘벡', seed: 'petit-champlain' },
    ],
  },
  {
    title: '커피프린스 1호점',
    mapSeed: 'youngpoong',
    markers: [{ label: '영풍문고 종각종로본점', region: '서울 종로', className: 'left-[22%] top-[28%]' }],
    places: [{ id: 'youngpoong', name: '영풍문고 종각종로본점', region: '서울 종로', seed: 'youngpoong' }],
  },
];

const COURSES = [
  { title: '수원 행궁동 그해우리는', subtitle: '촬영지 성지순례 코스', seed: 'suwon-course', meta: '오늘' },
  { title: '커피프린스 1호점 따라', subtitle: '종로에서 5시간 놀기', seed: 'coffee-prince', meta: '10월 26일' },
  { title: '전주 스물다섯 스물하나', subtitle: '촬영지 모아보기', seed: 'jeonju-2521', meta: '10월 26일' },
  { title: '강릉 도깨비 바닷길', subtitle: '촬영지 성지순례 코스', seed: 'gangneung-goblin', meta: '11월 2일' },
];

export default function MapPage() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ id: number; startY: number; startHeight: number } | null>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const matched = WORKS.find((work) => work.title === submitted);
  const regions = matched ? [...new Set(matched.places.map((place) => place.region))] : [];
  const places = matched ? matched.places.filter((place) => !regionFilter || place.region === regionFilter) : [];
  const markers = matched ? matched.markers.filter((marker) => !regionFilter || marker.region === regionFilter) : [];

  const clearSearch = () => {
    setQuery('');
    setSubmitted('');
    setRegionFilter(null);
    setFilterOpen(false);
    router.replace('/map');
  };

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q') ?? '';
    if (!q) return;
    setQuery(q);
    setSubmitted(q);
  }, []);

  useEffect(() => {
    const preferred = matched?.markers.find((marker) => marker.label === '샤또 프롱트낙 호텔') ?? matched?.markers[0];
    setSelectedMarker(preferred?.label ?? null);
    setRegionFilter(null);
    setFilterOpen(false);
  }, [matched]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const container = containerRef.current;
    if (container) setSheetHeight(container.clientHeight * 0.48);
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const sheetBounds = () => {
    const container = containerRef.current?.clientHeight ?? window.innerHeight;
    const min = 168;
    const max = Math.max(min, container - (matched ? 140 : 96));
    return { min, max };
  };

  const onHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    dragRef.current = { id: event.pointerId, startY: event.clientY, startHeight: sheet.getBoundingClientRect().height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const { min, max } = sheetBounds();
    const next = Math.min(max, Math.max(min, drag.startHeight + (drag.startY - event.clientY)));
    setSheetHeight(next);
  };

  const onHandlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  };

  return (
    <div ref={containerRef} className="relative -mb-16 h-[calc(100dvh-56px)] overflow-hidden bg-[#d9e2ea]">
      <Photo seed={matched ? matched.mapSeed : 'map-before-search'} alt="" className="absolute inset-0" />
      {matched
        ? markers.map((marker) => (
            <button
              key={marker.label}
              type="button"
              aria-pressed={selectedMarker === marker.label}
              onClick={() => setSelectedMarker(marker.label)}
              className={`absolute z-0 flex items-center gap-0.5 ${marker.className}`}
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${selectedMarker === marker.label ? 'text-[#6f31f9]' : 'text-[#17191a]'}`}
              >
                <path d="M12 22.2s6.6-6.1 6.6-11.1a6.6 6.6 0 1 0-13.2 0c0 5 6.6 11.1 6.6 11.1Z" fill="currentColor" />
                <circle cx="12" cy="10.8" r="2.3" fill="white" />
              </svg>
              <span className="whitespace-nowrap text-[13px] font-bold leading-tight text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">{marker.label}</span>
            </button>
          ))
        : null}
      <div className="absolute left-4 right-4 top-4 z-20">
        <div className="flex items-center gap-1">
          {matched ? (
            <button type="button" onClick={clearSearch} className="flex h-10 w-7 shrink-0 items-center justify-center text-[#17191a]" aria-label="뒤로">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : null}
          <form
            className="flex h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-white px-4 text-base font-bold text-[#a4adb2] shadow-[0_4px_16px_rgba(0,0,0,0.1)]"
            onSubmit={(event) => {
              event.preventDefault();
              const value = query.trim();
              setSubmitted(value);
              router.replace(value ? `/map?q=${encodeURIComponent(value)}` : '/map');
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="작품명으로 배경지 찾기"
              aria-label="작품명"
              enterKeyHint="search"
              className="h-full min-w-0 flex-1 bg-transparent text-base font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
            />
            {query ? (
              <button type="button" onClick={clearSearch} className="text-[#a4adb2]" aria-label="입력 지우기">
                ×
              </button>
            ) : null}
          </form>
        </div>
        {matched ? (
          <div className="relative mt-3">
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-haspopup="listbox"
              onClick={() => setFilterOpen((open) => !open)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-3 text-sm font-bold text-[#17191a] shadow-[0_2px_10px_rgba(0,0,0,0.12)]"
            >
              {regionFilter ?? '국가, 지역 선택'}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={filterOpen ? 'rotate-180' : ''}>
                <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {filterOpen ? (
              <ul role="listbox" aria-label="국가, 지역" className="absolute left-0 top-11 z-20 min-w-40 overflow-hidden rounded-2xl bg-white py-1 shadow-[0_4px_16px_rgba(0,0,0,0.12)]">
                <li>
                  <button type="button" role="option" aria-selected={regionFilter === null} className="block w-full px-4 py-2 text-left text-sm font-bold" onClick={() => { setRegionFilter(null); setFilterOpen(false); }}>
                    전체
                  </button>
                </li>
                {regions.map((region) => (
                  <li key={region}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={regionFilter === region}
                      className={`block w-full px-4 py-2 text-left text-sm font-bold ${regionFilter === region ? 'text-[#6f31f9]' : ''}`}
                      onClick={() => {
                        setRegionFilter(region);
                        setFilterOpen(false);
                      }}
                    >
                      {region}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
      <section
        ref={sheetRef}
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-[20px] bg-white"
        style={{ height: sheetHeight ?? '48%' }}
      >
        <div className="shrink-0 px-4 pt-2">
          <div
            role="slider"
            aria-label="코스 목록 높이"
            aria-valuemin={168}
            aria-valuemax={containerRef.current ? Math.max(168, containerRef.current.clientHeight - (matched ? 140 : 96)) : 480}
            aria-valuenow={Math.round(sheetHeight ?? 0)}
            tabIndex={0}
            className="flex h-7 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onPointerCancel={onHandlePointerUp}
          >
            <span className="h-1 w-10 rounded-full bg-[#d9d9d9]" />
          </div>
          <h1 className="text-lg font-bold">
            {matched ? (
              <>
                <span className="text-[#6f31f9]">{matched.title}</span>
                {` 배경지 ${places.length}곳`}
              </>
            ) : (
              '요즘 뜨는 콘텐츠 성지순례 코스'
            )}
          </h1>
        </div>
        <div className="scrollbar-none mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {matched ? (
            <div className="flex flex-col gap-3">
              {places.map((place) => (
                <Link key={place.id} href={`/places/${place.id}`} className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
                    <Photo seed={place.seed} alt={place.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-0.5 text-sm font-bold text-[#464a4d]">
                      <MapPin />
                      {place.region}
                    </p>
                    <p className="truncate text-base font-bold">{place.name}</p>
                    <p className="text-sm font-bold text-[#464a4d]">저장 120 · ★ 9.2</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {COURSES.map((course) => (
                <CourseRow key={course.seed} href="/courses/jeonju-2521" author="dokbokki" {...course} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
