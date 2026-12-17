'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GoogleMapView, routeForStops } from '@/components/google-map';
import { CourseRow, MapPin, Photo, PhotoBatch } from '@/components/photo';
import { CourseRowSkeleton, PlaceListSkeleton } from '@/components/skeleton';
import { courseAuthor, courseUpdatedLabel, matchesQuery, placeOf, placeThumbnail, publicCourses, regionOf } from '@/lib/catalog-view';
import { placeRating } from '@/lib/course-store';
import { useCatalog } from '@/lib/use-catalog';
import { usePlaceSaveCounts } from '@/lib/use-place-save-counts';
import { useViewer } from '@/lib/use-viewer';

export default function MapPage() {
  const router = useRouter();
  const viewer = useViewer();
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; startY: number; startHeight: number } | null>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const { catalog } = useCatalog();
  const saveCounts = usePlaceSaveCounts();
  const matchedContents = useMemo(() => {
    const keyword = submitted.trim();
    if (!catalog || !keyword) return [];
    return catalog.contents.filter((content) => [content.title, ...content.aliases].some((name) => matchesQuery(name, keyword)));
  }, [catalog, submitted]);
  const matchedPlaces = useMemo(() => {
    if (!catalog || matchedContents.length === 0) return [];
    const ids = new Set(matchedContents.map((content) => content.id));
    return catalog.places.filter((place) => place.status === 'active' && place.contentIds.some((id) => ids.has(id)));
  }, [catalog, matchedContents]);
  const regions = [...new Set(matchedPlaces.map((place) => regionOf(catalog, place.regionId)?.label).filter((label): label is string => Boolean(label)))];
  const places = matchedPlaces.filter((place) => !regionFilter || regionOf(catalog, place.regionId)?.label === regionFilter);
  const matched = submitted && matchedContents.length > 0;
  const resultTitle = matchedContents.length === 1 ? matchedContents[0].title : submitted;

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
    setRegionFilter(null);
    setFilterOpen(false);
  }, [submitted]);

  const placeKey = places.map((place) => place.id).join('|');
  useEffect(() => {
    setSelectedMarker(placeKey ? placeKey.split('|')[0] : null);
  }, [placeKey]);

  const orderedPlaces = [...places];
  if (selectedMarker) {
    const selectedIndex = orderedPlaces.findIndex((place) => place.id === selectedMarker);
    if (selectedIndex > 0) {
      const [selected] = orderedPlaces.splice(selectedIndex, 1);
      orderedPlaces.unshift(selected);
    }
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [selectedMarker]);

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
    <div ref={containerRef} className="relative -mb-16 h-[calc(100dvh-56px+var(--keyboard-cover))] overflow-hidden bg-[#d9e2ea]">
      <GoogleMapView
        places={places.flatMap((place) =>
          place.lat != null && place.lng != null ? [{ id: place.id, name: place.name, lat: place.lat, lng: place.lng }] : [],
        )}
        selectedId={selectedMarker}
        onSelect={setSelectedMarker}
      />
      <div className="absolute left-4 right-4 top-4 z-20">
        <div className="flex items-center gap-1">
          {matched ? (
            <button type="button" onClick={clearSearch} className="flex h-10 w-7 shrink-0 items-center justify-center text-[#17191a]" aria-label="뒤로">
              <span className="text-lg font-bold leading-none" aria-hidden="true">←</span>
            </button>
          ) : null}
          <form
            className="press-wash flex h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-white px-4 text-base font-bold text-[#a4adb2] shadow-[0_4px_16px_rgba(0,0,0,0.1)]"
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
              className="press-wash inline-flex h-9 items-center gap-1 rounded-full bg-white px-3 text-sm font-bold text-[#17191a] shadow-[0_2px_10px_rgba(0,0,0,0.12)]"
            >
              {regionFilter ?? '국가, 지역 선택'}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={filterOpen ? 'rotate-180' : ''}>
                <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {filterOpen ? (
              <ul role="listbox" aria-label="국가, 지역" className="absolute left-0 top-11 z-20 min-w-40 overflow-hidden rounded-2xl bg-white py-1 shadow-[0_4px_16px_rgba(0,0,0,0.12)]">
                <li>
                  <button type="button" role="option" aria-selected={regionFilter === null} className="press-wash block w-full px-4 py-2 text-left text-sm font-bold" onClick={() => { setRegionFilter(null); setFilterOpen(false); }}>
                    전체
                  </button>
                </li>
                {regions.map((region) => (
                  <li key={region}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={regionFilter === region}
                      className={`press-wash block w-full px-4 py-2 text-left text-sm font-bold ${regionFilter === region ? 'text-[#6f31f9]' : ''}`}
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
        </div>
        <div ref={listRef} className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          <h1 className="mb-3 text-lg font-bold">
            {!catalog && submitted ? (
              <span className="inline-block h-6 w-40 rounded bg-[#e4e7ea]" aria-hidden="true" />
            ) : matched ? (
              <>
                <span className="text-[#6f31f9]">{resultTitle}</span>
                {` 배경지 ${places.length}곳`}
              </>
            ) : submitted ? (
              '해당하는 작품이 없어요'
            ) : (
              '요즘 뜨는 콘텐츠 성지순례 코스'
            )}
          </h1>
          {!catalog ? (
            submitted ? <PlaceListSkeleton /> : (
              <div className="flex flex-col gap-3">
                <CourseRowSkeleton />
                <CourseRowSkeleton />
                <CourseRowSkeleton />
              </div>
            )
          ) : matched ? (
            <PhotoBatch fallback={<PlaceListSkeleton />} watchKey={orderedPlaces.map((place) => place.id).join()}>
            <div className="flex flex-col gap-3">
              {orderedPlaces.map((place) => (
                <Link key={place.id} href={`/places/${place.id}`} data-place-id={place.id} className="press-wash flex items-center gap-3 rounded-xl">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
                    <Photo seed={place.id} src={placeThumbnail(place)} alt={place.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-0.5 text-sm font-bold text-[#5c6368]">
                      <MapPin className="text-[#5c6368]" />
                      {regionOf(catalog, place.regionId)?.label}
                    </p>
                    <p className="truncate text-base font-bold">{place.name}</p>
                    <p className="text-sm font-bold leading-none text-[#5c6368]">
                      저장 {saveCounts[place.id] ?? 0}{' '}
                      <span className="text-xs">
                        ★{' '}
                        {placeRating(place.id, {
                          includePersonal: viewer.signedIn,
                          catalog: publicCourses(catalog),
                        }).toFixed(1)}
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            </PhotoBatch>
          ) : (
            <PhotoBatch
              fallback={
                <div className="flex flex-col gap-3">
                  <CourseRowSkeleton />
                  <CourseRowSkeleton />
                  <CourseRowSkeleton />
                </div>
              }
              watchKey={publicCourses(catalog).map((course) => course.id).join()}
            >
            <div className="flex flex-col gap-3">
              {!catalog ? null : publicCourses(catalog).length === 0 ? <p className="text-sm font-bold text-[#8b9399]">공개된 코스가 없어요.</p> : null}
              {publicCourses(catalog).map((course) => {
                const author = courseAuthor(catalog, course.author, viewer);
                return (
                  <CourseRow
                    key={course.id}
                    href={`/courses/${course.id}`}
                    title={course.title}
                    subtitle={course.subtitle}
                    author={author.name}
                    authorImage={author.image}
                    meta={courseUpdatedLabel(course.updatedAt)}
                    cover={course.cover}
                    route={routeForStops(course.stops, (placeId) => placeOf(catalog, placeId))}
                  />
                );
              })}
            </div>
            </PhotoBatch>
          )}
        </div>
      </section>
    </div>
  );
}
