'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Photo, PlacePhotoCard } from '@/components/photo';
import { loadSavedPlaces, loadVisits, subscribeCourses, type PlaceVisit } from '@/lib/course-store';
import { contentOf, placeOf, regionOf } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';

function SectionHeading({ children }: { children: string }) {
  return (
    <div className="mt-6 flex items-center justify-between px-4">
      <h2 className="text-xl font-bold">{children}</h2>
      <button type="button" className="flex h-8 w-8 items-center justify-center text-[#8b9399]" aria-label="더보기">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

function PlaceStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-3 flex cursor-grab gap-4 overflow-x-auto px-4 pb-1 active:cursor-grabbing"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(event) => {
        const el = ref.current;
        if (!el) return;
        drag.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: el.scrollLeft, moved: false };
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

export default function MyPage() {
  const { catalog } = useCatalog();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);

  useEffect(() => {
    const load = () => {
      setSavedIds(loadSavedPlaces());
      setVisits(loadVisits());
    };
    load();
    return subscribeCourses(load);
  }, []);

  const saved = savedIds.flatMap((id) => {
    const place = placeOf(catalog, id);
    return place ? [place] : [];
  });

  const visited = [...visits].reverse().flatMap((visit) => {
    const place = placeOf(catalog, visit.placeId);
    return place ? [{ place, date: visit.date }] : [];
  });

  return (
    <div className="pb-8 pt-4">
      <div className="flex flex-col items-center">
        <div className="h-16 w-16 overflow-hidden rounded-full bg-[#d9e2ea]">
          <Photo seed="conpot-profile" alt="" />
        </div>
        <p className="mt-2 text-base font-bold">콘팟</p>
      </div>
      <SectionHeading>저장한 장소</SectionHeading>
      {saved.length > 0 ? (
        <PlaceStrip>
          {saved.map((place) => (
            <PlacePhotoCard
              key={place.id}
              href={`/places/${place.id}`}
              seed={place.id}
              src={place.photos[0]?.url}
              name={place.name}
              region={regionOf(catalog, place.regionId)?.label}
              tag={contentOf(catalog, place.featuredContentId)?.title}
              tagAboveName
            />
          ))}
        </PlaceStrip>
      ) : (
        <p className="px-4 pt-3 text-sm font-bold text-[#8b9399]">저장한 장소가 없어요.</p>
      )}
      <div className="px-4">
        <Link href="/courses/mine/new/edit" className="mt-4 flex h-10 items-center justify-center rounded-lg bg-[#6f31f9] text-sm font-bold text-white">
          나만의 코스 만들기
        </Link>
      </div>
      {visited.length > 0 ? (
        <>
          <SectionHeading>방문 인증 완료</SectionHeading>
          <PlaceStrip>
            {visited.map(({ place, date }) => (
              <PlacePhotoCard
                key={place.id}
                href={`/places/${place.id}`}
                seed={place.id}
                src={place.photos[0]?.url}
                name={place.name}
                region={regionOf(catalog, place.regionId)?.label}
                tag={contentOf(catalog, place.featuredContentId) ? `${contentOf(catalog, place.featuredContentId)?.title} 촬영지` : undefined}
                badge={`${date} 방문`}
                tagAboveName
              />
            ))}
          </PlaceStrip>
        </>
      ) : null}
      <SectionHeading>완주한 코스</SectionHeading>
    </div>
  );
}
