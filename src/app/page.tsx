'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CourseRow, MapPin, Photo, PlacePhotoCard } from '@/components/photo';

const PLACES = [
  { name: '도깨비 방파제', region: '강원 강릉', saves: '저장 120', score: '9.2', tag: '도깨비 촬영지', seed: 'dokkaebi-breakwater', rank: '1' },
  { name: '영풍문고 종각종로본점', region: '서울 종로', saves: '저장 98', score: '8.5', tag: '커피프린스 1호점 촬영지', seed: 'youngpoong', rank: '2' },
  { name: '샤또 프롱트낙 호텔', region: '캐나다 퀘벡', saves: '저장 86', score: '9.4', tag: '도깨비 촬영지', seed: 'frontenac', rank: '3' },
  { name: '쁘띠 셩쁠랑 거리', region: '캐나다 퀘벡', saves: '저장 74', score: '9.0', tag: '도깨비 촬영지', seed: 'petit-champlain', rank: '4' },
  { name: '수원 화성행궁', region: '경기 수원', saves: '저장 63', score: '8.8', tag: '그해 우리는 촬영지', seed: 'suwon-palace', rank: '5' },
  { name: '전주 한옥마을', region: '전북 전주', saves: '저장 51', score: '8.7', tag: '스물다섯 스물하나 촬영지', seed: 'jeonju-hanok', rank: '6' },
  { name: '남산서울타워', region: '서울 용산', saves: '저장 44', score: '8.3', tag: '별에서 온 그대 촬영지', seed: 'namsan-tower', rank: '7' },
  { name: '익선동 골목', region: '서울 종로', saves: '저장 37', score: '8.1', tag: '이태원 클라쓰 촬영지', seed: 'ikseon-alley', rank: '8' },
];

const HERO_PHOTOS = ['home-hero-sea', 'home-hero-alley', 'home-hero-bridge', 'home-hero-night'];

function PlaceStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false, captured: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-3 flex cursor-grab gap-4 overflow-x-auto px-4 pb-1 active:cursor-grabbing"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(event) => {
        const el = ref.current;
        if (!el) return;
        drag.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: el.scrollLeft, moved: false, captured: false };
        try {
          el.setPointerCapture(event.pointerId);
          drag.current.captured = true;
        } catch {
          // A normal click still opens the place when capture is unavailable.
        }
      }}
      onPointerMove={(event) => {
        const el = ref.current;
        if (!el || drag.current.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.current.startX;
        if (Math.abs(dx) > 6) drag.current.moved = true;
        el.scrollLeft = drag.current.scrollLeft - dx;
      }}
      onPointerUp={(event) => {
        if (drag.current.pointerId !== event.pointerId) return;
        const { moved, captured } = drag.current;
        drag.current.pointerId = -1;
        if (moved || !captured) return;
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        const link = hit?.closest('a');
        if (link instanceof HTMLAnchorElement && ref.current?.contains(link)) link.click();
      }}
      onPointerCancel={() => {
        drag.current.pointerId = -1;
      }}
      onClickCapture={(event) => {
        if (!drag.current.moved) return;
        event.preventDefault();
        event.stopPropagation();
        drag.current.moved = false;
      }}
    >
      {children}
    </div>
  );
}

const MAGAZINE_PHOTOS = ['magazine-spring', 'magazine-conan', 'magazine-seoul'];
const INSTAGRAM_MAGAZINE_URL = 'https://www.instagram.com/';

export const SUGGESTED_COURSES = [
  { title: '수원 행궁동 그해우리는', subtitle: '촬영지 성지순례 코스', seed: 'suwon-course', meta: '오늘' },
  { title: '커피프린스 1호점 따라', subtitle: '종로에서 5시간 놀기', seed: 'coffee-prince', meta: '10월 26일' },
  { title: '전주 스물다섯 스물하나', subtitle: '촬영지 모아보기', seed: 'jeonju-2521', meta: '10월 26일' },
];

export default function HomePage() {
  const [current, setCurrent] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const currentRef = useRef(0);

  useEffect(() => {
    const slide = window.setInterval(() => {
      const prev = currentRef.current;
      const next = (prev + 1) % HERO_PHOTOS.length;
      currentRef.current = next;
      setOutgoing(prev);
      setCurrent(next);
    }, 7000);
    return () => window.clearInterval(slide);
  }, []);

  useEffect(() => {
    if (outgoing === null) return;
    const done = window.setTimeout(() => setOutgoing(null), 650);
    return () => window.clearTimeout(done);
  }, [outgoing]);

  return (
    <div className="pb-6">
      <div className="flex items-center justify-between px-2 pt-3">
        <div className="h-[45px] w-[45px] overflow-hidden rounded-lg bg-[#d9e2ea]">
          <Photo seed="conpot-logo" alt="콘팟" />
        </div>
        <Link href="/login" className="px-2 text-sm font-bold text-[#464a4d]">
          로그인
        </Link>
      </div>

      <section className="relative mx-4 mt-3 h-[362px] overflow-hidden rounded-[20px] bg-[#d9e2ea]">
        <div className="absolute inset-0 overflow-hidden">
          {outgoing !== null ? (
            <div key={`out-${outgoing}`} className="absolute inset-0 animate-hero-out">
              <Photo seed={HERO_PHOTOS[outgoing]} alt="" />
            </div>
          ) : null}
          <div key={`in-${current}`} className={`absolute inset-0 ${outgoing !== null ? 'animate-hero-in' : ''}`}>
            <Photo seed={HERO_PHOTOS[current]} alt="" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(to_top,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.62)_58%,transparent_100%)]" />
        <div className="absolute inset-x-4 bottom-[18px]">
          <Link href="/courses/mine/new/edit" className="block text-center">
            <span className="inline-block bg-gradient-to-b from-white to-[#c9a6ff] bg-clip-text text-[28px] font-bold leading-[1.35] text-transparent">
              나만의 콘텐츠
              <br />
              성지순례 코스 만들기
            </span>
          </Link>
          <Link
            href="/map"
            className="mt-3 flex h-10 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-medium text-[#b0b7bc]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            작품명으로 배경지 찾기
          </Link>
        </div>
      </section>

      <h2 className="mt-6 px-4 text-xl font-bold">지금 인기 있는 배경지</h2>
      <PlaceStrip>
        {PLACES.map((place) => (
          <PlacePhotoCard key={place.name} href="/places/dokkaebi-breakwater" tagAboveName largeRank {...place} />
        ))}
      </PlaceStrip>

      <article className="mx-4 mt-6 overflow-hidden rounded-[20px] border border-[#e8eef2]">
        <div className="h-40 bg-[#d9e2ea]">
          <Photo seed="quebec-goblin" alt="퀘벡 도깨비 촬영지 투어" />
        </div>
        <div className="px-4 py-3">
          <p className="flex items-center gap-2 text-xs font-bold">
            <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
              <Photo seed="dokbokki" alt="" />
            </span>
            dokbokki
          </p>
          <Link href="/courses/quebec-goblin" className="mt-1 block text-lg font-bold">
            퀘벡 도깨비 촬영지 투어
          </Link>
          <p className="mt-1 flex items-center gap-0.5 text-sm font-bold">
            <MapPin />
            <span className="truncate">캐나다 퀘벡 ·</span>
            <span className="shrink-0 text-[#6f31f9]">총 6곳</span>
          </p>
          <Link href="/login" className="mt-3 ml-auto flex w-fit rounded-lg bg-[#6f31f9] px-3 py-2 text-sm font-bold text-white">
            이 코스 저장하기
          </Link>
        </div>
      </article>

      <h2 className="mt-6 px-4 text-xl font-bold">이런 코스는 어때요?</h2>
      <div className="mt-3 flex flex-col gap-4 px-4">
        {SUGGESTED_COURSES.map((course) => (
          <CourseRow key={course.seed} href="/courses/jeonju-2521" author="dokbokki" {...course} />
        ))}
        <Link href="/courses/mine/new/edit" className="flex h-10 items-center justify-center rounded-lg bg-[#6f31f9] text-sm font-bold text-white">
          나만의 코스 만들기
        </Link>
      </div>

      <h2 className="mt-6 px-4 text-xl font-bold">콘팟 매거진 둘러보기</h2>
      <PlaceStrip>
        {MAGAZINE_PHOTOS.map((seed) => (
          <div key={seed} className="h-[280px] w-[248px] shrink-0 overflow-hidden rounded-[20px] bg-[#d9e2ea]">
            <Photo seed={seed} alt="" />
          </div>
        ))}
      </PlaceStrip>
      <a
        href={INSTAGRAM_MAGAZINE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mx-4 mt-4 flex h-12 items-center justify-center gap-1 rounded-2xl border border-[#e6e8ea] text-base font-bold"
      >
        매거진 더보기
        <span aria-hidden="true">›</span>
      </a>
    </div>
  );
}
