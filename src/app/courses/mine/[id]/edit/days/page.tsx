'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CourseRouteMap, dayRouteColor, type RouteDay } from '@/components/google-map';
import { emptyEntry, dropMissingStops, getCourse, placeRating, removeStop, reorderDay, setPlaceRating, subscribeCourses, updateEntry, type MyCourse, type PlaceEntry } from '@/lib/course-store';
import { placeOf } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';
import { useSheetHandoff } from '@/lib/sheet-motion';

type PageProps = { params: Promise<{ id: string }> };

const TIP_OPTIONS = ['사람 없음', '오전 추천'];

function reorderPlaces<T extends { placeId: string }>(places: T[], draggedId: string, clientY: number, nodes: Record<string, HTMLDivElement | null>) {
  const from = places.findIndex((place) => place.placeId === draggedId);
  if (from < 0) return places;
  let to = from;
  places.forEach((place, index) => {
    if (place.placeId === draggedId) return;
    const node = nodes[place.placeId];
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    if (index < from && clientY < mid) to = Math.min(to, index);
    if (index > from && clientY > mid) to = Math.max(to, index);
  });
  if (to === from) return places;
  const next = places.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function VisitTips({ tips, onToggle, onAdd }: { tips: string[]; onToggle: (tip: string) => void; onAdd: (tip: string) => void }) {
  const [draft, setDraft] = useState('');
  const unselected = TIP_OPTIONS.filter((tip) => !tips.includes(tip));

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          const value = draft.trim();
          if (!value) return;
          onAdd(value);
          setDraft('');
        }}
        placeholder="직접 입력"
        aria-label="방문 팁 직접 입력"
        className="h-8 rounded-full border border-[#e6e8ea] bg-white px-3 text-xs font-bold text-[#17191a] outline-none placeholder:text-[#b7bcc0]"
        style={{ width: `${Math.max((draft || '직접 입력').length + 2, 7)}ch` }}
      />
      {tips.map((tip) => (
        <button key={tip} type="button" aria-pressed onClick={() => onToggle(tip)} className="h-8 rounded-full bg-[#6f31f9] px-3 text-xs font-bold text-white">
          {tip}
        </button>
      ))}
      {unselected.map((tip) => (
        <button key={tip} type="button" aria-pressed={false} onClick={() => onToggle(tip)} className="h-8 rounded-full border border-[#e6e8ea] bg-white px-3 text-xs font-bold text-[#757b80]">
          {tip}
        </button>
      ))}
    </div>
  );
}

function Stars({ value, onChange }: { value: number; onChange: (rating: number) => void }) {
  return (
    <p className="mt-3 flex gap-1 text-[#6f31f9]" aria-label={`별점 ${value}점`}>
      {Array.from({ length: 5 }, (_, index) => (
        <button key={index} type="button" aria-label={`${index + 1}점`} onClick={() => onChange(index + 1)}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="m12 2.6 2.55 5.9 6.4.62-4.82 4.2 1.45 6.3L12 16.6 6.42 19.62l1.45-6.3L3.05 9.12l6.4-.62L12 2.6Z"
              fill={index < value ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </p>
  );
}

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const max = 800;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('canvas'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    image.src = url;
  });
}

export default function CourseDaysPage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const { catalog } = useCatalog();
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ id: number; startY: number; startHeight: number } | null>(null);
  const { sheetHeight, setSheetHeight, motion, stopMotion } = useSheetHandoff(0.78, containerRef);
  const [day, setDay] = useState(1);
  const [openPlace, setOpenPlace] = useState<string | null>(null);
  const [course, setCourse] = useState<MyCourse | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const photoTarget = useRef<string | null>(null);

  useEffect(() => {
    const load = () => setCourse(getCourse(id));
    load();
    return subscribeCourses(load);
  }, [id]);

  useEffect(() => {
    if (!catalog) return;
    dropMissingStops(id, catalog.places.map((place) => place.id));
  }, [catalog, id]);

  const routeDays: RouteDay[] = Array.from({ length: course?.dayCount || 1 }, (_, index) => index + 1).flatMap((item) => {
    const stops = (course?.stops ?? [])
      .filter((stop) => stop.day === item)
      .sort((a, b) => a.order - b.order)
      .flatMap((stop) => {
        const place = placeOf(catalog, stop.placeId);
        if (!place || place.lat == null || place.lng == null) return [];
        return [{ id: place.id, name: place.name, lat: place.lat, lng: place.lng, order: stop.order }];
      });
    return stops.length ? [{ day: item, color: dayRouteColor(item), stops }] : [];
  });
  const mapPadding = {
    top: 24,
    right: 28,
    bottom: Math.round(sheetHeight ?? 520),
    left: 28,
  };

  const places = (course?.stops ?? [])
    .filter((stop) => stop.day === day)
    .sort((a, b) => a.order - b.order)
    .flatMap((stop) => {
      const place = placeOf(catalog, stop.placeId);
      return place ? [{ ...place, placeId: place.id }] : [];
    });

  const entryOf = (placeId: string): PlaceEntry => course?.entries[placeId] ?? emptyEntry();

  const patchEntry = (placeId: string, patch: Partial<PlaceEntry>) => {
    updateEntry(id, placeId, patch);
  };

  const sheetBounds = () => {
    const container = containerRef.current?.clientHeight ?? window.innerHeight;
    const min = 220;
    const max = Math.max(min, container - 48);
    return { min, max };
  };

  const onHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    stopMotion();
    dragRef.current = { id: event.pointerId, startY: event.clientY, startHeight: sheet.getBoundingClientRect().height };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Drag still follows pointermove events when capture is unavailable.
    }
  };

  const onHandlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const { min, max } = sheetBounds();
    setSheetHeight(Math.min(max, Math.max(min, drag.startHeight + (drag.startY - event.clientY))));
  };

  const onHandlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  };

  const toggleTip = (placeId: string, tip: string) => {
    const current = entryOf(placeId).tips;
    patchEntry(placeId, { tips: current.includes(tip) ? current.filter((item) => item !== tip) : [...current, tip] });
  };

  const addTip = (placeId: string, tip: string) => {
    const current = entryOf(placeId).tips;
    if (current.includes(tip)) return;
    patchEntry(placeId, { tips: [...current, tip] });
  };

  const onMovePointerDown = (placeId: string, event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const pointerId = event.pointerId;
    setDraggingId(placeId);
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      setCourse((current) => {
        if (!current) return current;
        const dayPlaces = current.stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
        const next = reorderPlaces(dayPlaces, placeId, ev.clientY, itemRefs.current);
        if (next === dayPlaces) return current;
        const others = current.stops.filter((stop) => stop.day !== day);
        return {
          ...current,
          stops: [...others, ...next.map((stop, index) => ({ ...stop, order: index + 1 }))],
        };
      });
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setDraggingId(null);
      setCourse((current) => {
        if (!current) return current;
        const placeIds = current.stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order).map((stop) => stop.placeId);
        reorderDay(id, day, placeIds);
        return current;
      });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    try {
      event.currentTarget.setPointerCapture(pointerId);
    } catch {
      // Window listeners still follow the pointer when capture is unavailable.
    }
  };

  return (
    <div className="relative -mb-16 flex h-[calc(100dvh-56px)] flex-col overflow-hidden bg-white">
      <div className="relative flex h-12 shrink-0 items-center bg-white px-4">
        <button type="button" onClick={() => router.push(`/courses/mine/${id}/edit`)} className="relative z-10 text-lg font-bold text-[#17191a]" aria-label="뒤로">
          ←
        </button>
        <p className="absolute inset-x-14 truncate text-center text-base font-bold text-[#17191a]">{course?.title || '내 코스'}</p>
        <button type="button" onClick={() => router.push(`/courses/mine/${id}`)} className="relative z-10 ml-auto text-base font-bold text-[#6f31f9]">
          저장
        </button>
      </div>
      <div ref={containerRef} className="relative min-h-0 flex-1 bg-[#d9e2ea]">
      {routeDays.length ? <CourseRouteMap days={routeDays} interactive padding={mapPadding} /> : null}
      <section
        ref={sheetRef}
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-[20px] bg-white ${motion ? 'transition-[height] duration-300 ease-out' : ''}`}
        style={{ height: sheetHeight ?? '78%' }}
        onTransitionEnd={(event) => {
          if (event.propertyName === 'height') stopMotion();
        }}
      >
        <div className="shrink-0 px-4 pt-2">
          <div
            role="slider"
            aria-label="코스 편집 높이"
            aria-valuemin={220}
            aria-valuemax={containerRef.current ? Math.max(220, containerRef.current.clientHeight - 48) : 520}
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
          <div className="scrollbar-none flex gap-4 overflow-x-auto text-base font-bold">
            {Array.from({ length: course?.dayCount || 1 }, (_, index) => index + 1).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setDay(item);
                  setOpenPlace(null);
                }}
                className={day === item ? 'flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-[#17191a] pb-1 text-xl text-[#17191a]' : 'flex shrink-0 items-center gap-1.5 whitespace-nowrap pb-1 text-xl text-[#a4adb2]'}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dayRouteColor(item) }} />
                {item}일차
              </button>
            ))}
          </div>
        </div>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          <div className="mt-3 flex items-center justify-between text-sm font-bold">
            <p>
              {day}일차 <span className="text-[#6f31f9]">{places.length}곳</span>
            </p>
            <p className="text-[#8b9399]">총 이동 약 0분 · 0km</p>
          </div>
          {places.length > 0 ? (
            places.map((place) => {
              const placeOpen = openPlace === place.placeId;
              const entry = entryOf(place.placeId);
              return (
                <div
                  key={place.placeId}
                  ref={(node) => {
                    itemRefs.current[place.placeId] = node;
                  }}
                  className={`mt-4 ${placeOpen ? 'rounded-2xl border-2 border-[#d7c7ff] p-3' : ''} ${draggingId === place.placeId ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={`${place.name} 이동`}
                      onPointerDown={(event) => onMovePointerDown(place.placeId, event)}
                      className="mt-0.5 shrink-0 cursor-grab touch-none text-[#b7bcc0] active:cursor-grabbing"
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button type="button" aria-expanded={placeOpen} onClick={() => setOpenPlace(placeOpen ? null : place.placeId)} className="min-w-0 flex-1 text-left">
                      <span className="block text-base font-bold text-[#17191a]">{place.name}</span>
                      <span className="block text-xs font-bold text-[#8b9399]">{place.address}</span>
                    </button>
                    <button type="button" onClick={() => removeStop(id, place.placeId)} className="text-lg font-bold leading-none text-[#c5c9cc]" aria-label={`${place.name} 삭제`}>
                      ×
                    </button>
                  </div>
                  {placeOpen ? (
                    <>
                      <Stars value={placeRating(place.placeId)} onChange={(rating) => setPlaceRating(place.placeId, rating)} />
                      <p className="mt-4 text-sm font-bold">설명 추가</p>
                      <input
                        value={entry.description}
                        onChange={(event) => patchEntry(place.placeId, { description: event.target.value })}
                        className="mt-2 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none placeholder:text-[#a4adb2]"
                        placeholder="설명을 입력해주세요."
                      />
                      <p className="mt-4 text-sm font-bold">방문 팁</p>
                      <VisitTips tips={entry.tips} onToggle={(tip) => toggleTip(place.placeId, tip)} onAdd={(tip) => addTip(place.placeId, tip)} />
                      <div className="mt-4 flex gap-3">
                        {entry.photos.map((photo, index) => (
                          <div key={`${place.placeId}-${index}`} className="relative h-24 w-24 overflow-hidden rounded-xl bg-[#d9e2ea]">
                            <img src={photo} alt="" className="block h-full w-full object-cover" />
                            <button
                              type="button"
                              aria-label="사진 삭제"
                              onClick={() => patchEntry(place.placeId, { photos: entry.photos.filter((_, photoIndex) => photoIndex !== index) })}
                              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            photoTarget.current = place.placeId;
                            fileRef.current?.click();
                          }}
                          className="flex h-24 w-24 flex-col items-center justify-center rounded-xl bg-[#f2f8fc] text-[#a4adb2]"
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                            <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.6" />
                          </svg>
                          <span className="mt-1 text-[10px] font-bold">사진 추가</span>
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })
          ) : (
            <p className="mt-6 text-sm font-bold text-[#8b9399]">아직 추가한 장소가 없어요.</p>
          )}
        </div>
        <div className="shrink-0 px-4 pb-4">
          <Link href={`/courses/mine/${id}/edit/places?day=${day}`} className="flex h-12 items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white">
            장소 추가
          </Link>
        </div>
      </section>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const placeId = photoTarget.current;
          event.target.value = '';
          if (!file || !placeId) return;
          readPhoto(file)
            .then((photo) => {
              const saved = getCourse(id);
              const prev = saved?.entries[placeId] ?? emptyEntry();
              updateEntry(id, placeId, { photos: [...prev.photos, photo] });
            })
            .catch(() => undefined);
        }}
      />
    </div>
  );
}
