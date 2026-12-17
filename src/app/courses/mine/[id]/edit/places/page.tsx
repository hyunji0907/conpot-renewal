'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CourseRouteMap, dayRouteColor, type RouteDay } from '@/components/google-map';
import { Photo } from '@/components/photo';
import { addStop, getCourse, loadSavedPlaces, subscribeCourses, type MyCourse } from '@/lib/course-store';
import { matchesQuery, placeKeywords, placeOf, placeThumbnail } from '@/lib/catalog-view';
import { saveGeneralPlace } from '@/lib/general-places';
import type { Place } from '@/lib/catalog';
import { useCatalog } from '@/lib/use-catalog';
import { useSheetHandoff } from '@/lib/sheet-motion';
import { slideAway } from '@/lib/slide-away';

type PageProps = { params: Promise<{ id: string }> };
type GooglePlace = { placeId: string; name: string; address: string };

export default function AddPlacePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ id: number; startY: number; startHeight: number } | null>(null);
  const { sheetHeight, setSheetHeight, motion, stopMotion } = useSheetHandoff(0.62, containerRef);
  const { catalog } = useCatalog();
  const [savedOnly, setSavedOnly] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [day, setDay] = useState(1);
  const [course, setCourse] = useState<MyCourse | null>(null);
  const [query, setQuery] = useState('');
  const [googlePlaces, setGooglePlaces] = useState<GooglePlace[]>([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    const value = Number(new URLSearchParams(window.location.search).get('day') || '1');
    if (value > 0) setDay(value);
  }, []);

  useEffect(() => {
    const load = () => {
      setCourse(getCourse(id));
      setSavedIds(loadSavedPlaces());
    };
    load();
    return subscribeCourses(load);
  }, [id]);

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
    bottom: Math.round(sheetHeight ?? 420),
    left: 28,
  };

  const keyword = query.trim();
  const places = (catalog?.places ?? []).filter((place) => {
    if (keyword) {
      const haystack = [place.name, place.address, ...(catalog ? placeKeywords(catalog, place) : [])].join(' ');
      return matchesQuery(haystack, keyword);
    }
    return savedOnly ? savedIds.includes(place.id) : place.status === 'active';
  });
  const knownGoogleIds = new Set((catalog?.places ?? []).map((place) => place.googlePlaceId).filter(Boolean));
  const googleResults = keyword ? googlePlaces.filter((place) => !knownGoogleIds.has(place.placeId)) : [];

  useEffect(() => {
    if (!keyword) {
      setGooglePlaces([]);
      setSearchError('');
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      fetch(`/api/places/search?q=${encodeURIComponent(keyword)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { places: [], error: 'places-failed' }))
        .then((body: { places?: GooglePlace[]; error?: string }) => {
          if (controller.signal.aborted) return;
          setGooglePlaces(body.places ?? []);
          setSearchError(body.error === 'places-denied' ? '구글 장소 검색이 거절되었습니다. 서버 키에 Places API (New)가 허용돼 있는지 확인해 주세요.' : '');
        })
        .catch(() => {
          if (!controller.signal.aborted) setGooglePlaces([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [keyword]);

  const addCatalogPlace = (placeId: string) => {
    addStop(id, placeId, day);
    router.push(`/courses/mine/${id}/edit/days`);
  };

  const addGooglePlace = async (hit: GooglePlace) => {
    const existing = catalog?.places.find((place) => place.googlePlaceId === hit.placeId);
    if (existing) {
      addCatalogPlace(existing.id);
      return;
    }
    setAddingId(hit.placeId);
    const response = await fetch(`/api/places/google?placeId=${encodeURIComponent(hit.placeId)}`);
    const body = (await response.json().catch(() => null)) as { id?: string; name?: string; address?: string; lat?: number; lng?: number } | null;
    if (!response.ok || !body?.id || !body.name || body.lat == null || body.lng == null) {
      setAddingId(null);
      return;
    }
    const place: Place = {
      id: `g-${body.id}`,
      name: body.name,
      nameLocal: '',
      regionId: '',
      address: body.address ?? hit.address,
      lat: body.lat,
      lng: body.lng,
      googlePlaceId: body.id,
      contentIds: [],
      featuredContentId: null,
      hashtags: [],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [],
      transit: [],
      videos: [],
    };
    saveGeneralPlace(place);
    addStop(id, place.id, day);
    router.push(`/courses/mine/${id}/edit/days`);
  };

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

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
    const next = Math.min(max, Math.max(min, drag.startHeight + (drag.startY - event.clientY)));
    setSheetHeight(next);
  };

  const onHandlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  };

  return (
    <div className="relative -mb-16 flex h-[calc(100dvh-56px+var(--keyboard-cover))] flex-col overflow-hidden bg-white">
      <div className="relative flex h-12 shrink-0 items-center bg-white px-4">
        <Link href={`/courses/mine/${id}/edit/days`} className="relative z-10 text-lg font-bold text-[#17191a]" aria-label="뒤로" onClick={(event) => { event.preventDefault(); slideAway(() => router.push(`/courses/mine/${id}/edit/days`)); }}>
          ←
        </Link>
        <p className="absolute inset-x-14 truncate text-center text-base font-bold text-[#17191a]">{course?.title || '내 코스'}</p>
        <span className="relative z-10 ml-auto text-base font-bold text-[#6f31f9]">저장</span>
      </div>
      <div ref={containerRef} className="relative min-h-0 flex-1 bg-[#d9e2ea]">
      <CourseRouteMap days={routeDays} interactive padding={mapPadding} />
      <section
        ref={sheetRef}
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-[20px] bg-white ${motion ? 'transition-[height] duration-300 ease-out' : ''}`}
        style={{ height: sheetHeight ?? '62%' }}
        onTransitionEnd={(event) => {
          if (event.propertyName === 'height') stopMotion();
        }}
      >
        <div className="shrink-0 px-4 pt-2">
          <div
            role="slider"
            aria-label="장소 목록 높이"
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
          <h1 className="text-xl font-bold">{day}일차에 장소 추가</h1>
          <form
            className="mt-3 flex h-10 items-center gap-2 rounded-xl bg-[#f2f8fc] px-3 text-base font-bold text-[#17191a]"
            onSubmit={(event) => event.preventDefault()}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[#a4adb2]">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="작품명 또는 장소로 검색"
              aria-label="작품명 또는 장소로 검색"
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#a4adb2]"
            />
          </form>
          <p className="mt-3 text-xs font-bold text-[#757b80]">찾는 곳이 없나요? 위에서 검색하면 일반 장소도 추가할 수 있어요.</p>
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((current) => !current)}
            className={`mb-4 mt-3 inline-flex h-9 items-center rounded-full border px-3 text-sm font-bold ${savedOnly ? 'border-[#6f31f9] bg-[#6f31f9] text-white' : 'border-[#e6e8ea] bg-white text-[#8b9399]'}`}
          >
            저장한 장소 보기
          </button>
        </div>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {keyword && searchError ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{searchError}</p> : null}
          {keyword ? (
            places.length || googleResults.length ? (
              <div className="mt-4 flex flex-col gap-4">
                {places.map((place) => {
                  const added = course?.stops.some((stop) => stop.placeId === place.id) ?? false;
                  return (
                    <article key={place.id} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold">{place.name}</p>
                        <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                      </div>
                      <button type="button" disabled={added || addingId !== null} onClick={() => addCatalogPlace(place.id)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                        {added ? '추가됨' : '추가'}
                      </button>
                    </article>
                  );
                })}
                {googleResults.map((place) => {
                  const added = course?.stops.some((stop) => stop.placeId === `g-${place.placeId}`) ?? false;
                  return (
                    <article key={place.placeId} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold">{place.name}</p>
                        <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                      </div>
                      <button type="button" disabled={added || addingId !== null} onClick={() => addGooglePlace(place)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                        {added ? '추가됨' : addingId === place.placeId ? '추가 중' : '추가'}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 text-sm font-bold text-[#8b9399]">{searching ? '검색 중...' : searchError || '검색 결과가 없어요.'}</p>
            )
          ) : places.length > 0 ? (
            <div className="mt-4 flex flex-col gap-4">
              {places.map((place) => {
                const added = course?.stops.some((stop) => stop.placeId === place.id) ?? false;
                return (
                <article key={place.id} className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
                    <Photo seed={place.id} src={placeThumbnail(place)} alt={place.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{place.name}</p>
                    <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => addCatalogPlace(place.id)}
                    className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]"
                  >
                    {added ? '추가됨' : '추가'}
                  </button>
                </article>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
      </div>
    </div>
  );
}
