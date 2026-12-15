'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CourseRouteMap, routeForStops } from '@/components/google-map';
import { Photo } from '@/components/photo';
import { isRegisteredPlace, placeOf } from '@/lib/catalog-view';
import type { Catalog } from '@/lib/catalog';
import type { PlaceVisit } from '@/lib/course-store';

const MAP_PADDING = { top: 24, right: 24, bottom: 24, left: 24 };

type Stop = { placeId: string; day: number; order: number };
type Note = { rating?: number; description?: string; tips?: string[]; photos?: string[] };

export function CourseItinerary({
  catalog,
  dayCount,
  stops,
  entries,
  visits,
}: {
  catalog: Catalog | null;
  dayCount: number;
  stops: Stop[];
  entries: Record<string, Note | undefined>;
  visits: PlaceVisit[];
}) {
  const [tab, setTab] = useState('all');
  const days = Array.from({ length: dayCount }, (_, index) => index + 1);
  const visibleDays = tab === 'all' ? days : days.filter((day) => String(day) === tab);
  const routeStops = tab === 'all' ? stops : stops.filter((stop) => String(stop.day) === tab);
  const linkable = new Set(catalog?.places.map((place) => place.id) ?? []);

  return (
    <>
      <div className="scrollbar-none mt-5 flex gap-4 overflow-x-auto px-4 text-base font-bold">
        <button type="button" onClick={() => setTab('all')} className={tab === 'all' ? 'border-b-2 border-[#17191a] pb-1 text-[#17191a]' : 'pb-1 text-[#a4adb2]'}>
          전체
        </button>
        {days.map((day) => (
          <button key={day} type="button" onClick={() => setTab(String(day))} className={tab === String(day) ? 'border-b-2 border-[#17191a] pb-1 text-[#17191a]' : 'pb-1 text-[#a4adb2]'}>
            {day}일차
          </button>
        ))}
      </div>
      <div className="relative mt-4 h-44 overflow-hidden bg-[#d9e2ea]">
        <CourseRouteMap days={routeForStops(routeStops, (placeId) => placeOf(catalog, placeId))} interactive padding={MAP_PADDING} markerScale={12} />
      </div>
      <div className="flex flex-col gap-8 px-4 pb-4 pt-4">
        {visibleDays.map((day) => {
          const dayStops = stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
          return (
            <section key={day}>
              <p className="text-sm font-bold">
                {day}일차 <span className="text-[#6f31f9]">{dayStops.length}곳</span>
              </p>
              {dayStops.length === 0 ? <p className="mt-3 text-sm font-bold text-[#8b9399]">이 일차에 장소가 없어요.</p> : null}
              <div className="mt-4 flex flex-col gap-5">
                {dayStops.map((stop, index) => {
                  const place = placeOf(catalog, stop.placeId);
                  if (!place) return null;
                  const note = entries[stop.placeId];
                  const photos = note?.photos ?? [];
                  const rating = note?.rating ?? 0;
                  const tips = note?.tips ?? [];
                  const registered = isRegisteredPlace(catalog, place.id);
                  const visit = visits.find((item) => item.placeId === stop.placeId);
                  const nameClass = `min-w-0 flex-1 text-base font-bold text-[#17191a] ${registered ? 'underline decoration-[rgba(111,49,249,0.35)] [text-decoration-thickness:0.55em] [text-underline-offset:-0.22em] [text-decoration-skip-ink:none]' : ''}`;
                  return (
                    <article key={stop.placeId} className="flex gap-3">
                      <span className="w-4 pt-0.5 text-lg font-bold">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          {linkable.has(place.id) ? (
                            <Link href={`/places/${place.id}`} className={nameClass}>
                              {place.name}
                            </Link>
                          ) : (
                            <p className={nameClass}>{place.name}</p>
                          )}
                          {visit ? <span className="shrink-0 rounded-md bg-[#22c55e] px-2 py-1 text-[11px] font-bold text-white">{visit.date} 방문</span> : null}
                        </div>
                        <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
                        {rating > 0 ? (
                          <p className="mt-1 flex text-sm font-bold text-[#6f31f9]" aria-label={`별점 ${rating}점`}>
                            {Array.from({ length: 5 }, (_, index) => {
                              const fill = Math.min(1, Math.max(0, rating - index));
                              return (
                                <span key={index} className="relative inline-block">
                                  <span className="text-[#d9c8ff]">★</span>
                                  <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>★</span>
                                </span>
                              );
                            })}
                          </p>
                        ) : null}
                        {photos.length > 0 ? (
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {photos.slice(0, 3).map((photo) => (
                              <div key={photo} className="h-20 overflow-hidden rounded-lg bg-[#d9e2ea]">
                                <Photo src={photo} alt={place.name} />
                              </div>
                            ))}
                          </div>
                        ) : null}
                        {note?.description ? <p className="mt-2 text-sm font-bold">{note.description}</p> : null}
                        {tips.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {tips.map((tip) => (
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
    </>
  );
}
