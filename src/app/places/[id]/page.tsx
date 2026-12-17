'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoogleMapView, routeForStops } from '@/components/google-map';
import { CourseRow, Photo, PhotoBatch, PlayIcon } from '@/components/photo';
import { PlaceDetailSkeleton } from '@/components/skeleton';
import { formatVisitDate, isPlaceSaved, markVisit, placeRating, publishPlaceSaves, subscribeCourses, togglePlaceSave, visitFor } from '@/lib/course-store';
import { notePlaceSaveChange } from '@/lib/place-save-counts';
import { usePlaceSaveCounts } from '@/lib/use-place-save-counts';
import { OPERATOR_EMAIL } from '@/lib/profile-store';
import { locateForVisit } from '@/lib/visit-geo';
import { contentLabel, contentOf, courseAuthor, courseUpdatedLabel, formatMeters, placeOf, publicCourses, transitLabel } from '@/lib/catalog-view';
import type { PlaceTransit } from '@/lib/catalog';
import { youtubeId, youtubeThumbnail } from '@/lib/video';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';
import { useSignedIn } from '@/components/create-course-link';
import { slideAway } from '@/lib/slide-away';

type PageProps = { params: Promise<{ id: string }> };
type AutoTransit = PlaceTransit;

function stampDate(date: string | null) {
  const value = date && date !== '오늘' ? date : formatVisitDate();
  const short = value.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
  return short ? `20${short[1]}.${short[2]}.${short[3]}` : value;
}

function VisitStamp({ date }: { date: string | null }) {
  return (
    <div className="relative mx-auto h-[168px] w-[168px] rotate-[14deg]">
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 168 168" aria-hidden="true">
        <defs>
          <filter id="visit-stamp-edge" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <mask id="visit-stamp-outer">
            <rect width="168" height="168" fill="white" />
            <circle cx="84" cy="84" r="76" fill="black" />
          </mask>
        </defs>
        <circle cx="84" cy="84" r="76" fill="none" stroke="#6f31f9" strokeWidth="8" filter="url(#visit-stamp-edge)" mask="url(#visit-stamp-outer)" />
        <circle cx="84" cy="84" r="70" fill="#fff" stroke="#6f31f9" strokeWidth="12" />
      </svg>
      <div className="relative flex h-full w-full flex-col items-center justify-center">
        <img src="/conpot-mark.png?v=2" alt="" className="h-14 w-14 object-contain" />
        <p className="mt-1 text-center text-[15px] font-bold leading-[1.15] text-[#6f31f9]">
          방문 인증
          <br />
          {stampDate(date)}
        </p>
      </div>
    </div>
  );
}

function VideoStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-4 flex cursor-grab gap-4 overflow-x-auto px-5 active:cursor-grabbing"
      style={{ touchAction: 'manipulation', WebkitOverflowScrolling: 'touch' }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') return;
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

export default function PlacePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const { catalog } = useCatalog();
  const viewer = useViewer();
  const place = placeOf(catalog, id);
  const content = contentLabel(contentOf(catalog, place?.featuredContentId ?? null));
  const [visitOpen, setVisitOpen] = useState(false);
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [visitNote, setVisitNote] = useState<string | null>(null);
  const [visitPending, setVisitPending] = useState(false);
  const signedIn = useSignedIn();
  const [saved, setSaved] = useState(false);
  const saveCounts = usePlaceSaveCounts();
  const [rating, setRating] = useState(0);
  const [autoTransit, setAutoTransit] = useState<AutoTransit[] | null>(null);

  useEffect(() => {
    if (!place) return;
    if (!signedIn) {
      setVisitDate(null);
      setSaved(false);
      setRating(placeRating(place.id, { includePersonal: false, catalog: publicCourses(catalog) }));
      return;
    }
    const load = () => {
      setVisitDate(visitFor(place.id)?.date ?? null);
      setSaved(isPlaceSaved(place.id));
      setRating(
        placeRating(place.id, {
          includePersonal: true,
          catalog: publicCourses(catalog),
        }),
      );
    };
    load();
    return subscribeCourses(load);
  }, [catalog, place, signedIn]);

  const ensureSignedIn = async () => {
    if (!place) return false;
    if (signedIn) return true;
    try {
      const response = await fetch('/api/auth/session');
      const session = response.ok ? ((await response.json()) as { user?: unknown }) : null;
      if (session?.user) return true;
    } catch {
      // 세션을 확인하지 못하면 로그인 화면으로 보냅니다.
    }
    router.push(`/login?callbackUrl=${encodeURIComponent(`/places/${place.id}`)}`);
    return false;
  };

  const isOperatorAccount = async () => {
    try {
      const response = await fetch('/api/auth/session');
      const session = response.ok ? ((await response.json()) as { user?: { email?: string | null } }) : null;
      return session?.user?.email === OPERATOR_EMAIL;
    } catch {
      return false;
    }
  };

  const finishVisit = () => {
    if (!place) return;
    markVisit(place.id);
    setVisitDate(visitFor(place.id)?.date ?? null);
    setVisitNote(null);
    setVisitOpen(true);
  };

  const savePlace = async () => {
    if (!place) return;
    if (!(await ensureSignedIn())) return;
    const wasSaved = isPlaceSaved(place.id);
    togglePlaceSave(place.id);
    setSaved(!wasSaved);
    notePlaceSaveChange(place.id, !wasSaved);
    const body = await publishPlaceSaves();
    if (!body?.counts) {
      togglePlaceSave(place.id);
      setSaved(wasSaved);
      notePlaceSaveChange(place.id, wasSaved);
    }
  };

  const openVisit = async () => {
    if (!place || visitPending) return;
    if (!(await ensureSignedIn())) return;
    const existing = visitFor(place.id);
    if (existing) {
      setVisitDate(existing.date);
      setVisitNote(null);
      setVisitOpen(true);
      return;
    }
    if (await isOperatorAccount()) {
      finishVisit();
      return;
    }
    if (place.lat == null || place.lng == null) {
      setVisitNote('이 장소의 위치가 등록되어 있지 않아요.');
      setVisitOpen(true);
      return;
    }
    setVisitPending(true);
    const result = await locateForVisit(place.lat, place.lng);
    setVisitPending(false);
    if (result.ok) {
      finishVisit();
      return;
    }
    setVisitNote(result.message);
    setVisitOpen(true);
  };

  useEffect(() => {
    if (!place || place.lat == null || place.lng == null) {
      setAutoTransit(null);
      return;
    }
    const controller = new AbortController();
    fetch(`/api/places/transit?lat=${place.lat}&lng=${place.lng}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { transit?: AutoTransit[] } | null) => {
        if (!controller.signal.aborted) setAutoTransit(body?.transit ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAutoTransit(null);
      });
    return () => controller.abort();
  }, [place]);

  useEffect(() => {
    if (!visitOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visitOpen]);

  if (!catalog) return <PlaceDetailSkeleton />;
  if (!place) return <p className="px-4 pt-6 text-sm font-bold">장소를 찾지 못했습니다.</p>;

  const photos = place.photos.map((photo) => photo.url);
  const heroPhotos = [
    { label: '원작 사진', url: photos[0] ?? '' },
    { label: '실제 장소 사진', url: photos[1] ?? '' },
  ];

  return (
    <PhotoBatch fallback={<PlaceDetailSkeleton />} watchKey={heroPhotos.map((photo) => photo.url).join('\n')}>
    <div className="pb-6">
      <div className="relative">
        <button
          type="button"
          onClick={() => slideAway(() => router.back())}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a] shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
          aria-label="뒤로"
        >
          <span className="text-lg font-bold leading-none" aria-hidden="true">←</span>
        </button>
      <div className="grid grid-cols-2">
        {heroPhotos.map((photo) => (
          <div key={photo.label} className="h-[246px] bg-[#d9e2ea]" aria-label={photo.label}>
            {photo.url ? <Photo src={photo.url} alt={`${place.name} ${photo.label}`} /> : null}
          </div>
        ))}
      </div>
      </div>
      <div className="px-5 pt-4">
        <h1 className="text-[30px] font-bold leading-[1.15]">{place.name}</h1>
        <p className="mt-1 flex items-center text-sm font-bold text-[#757b80]">
          <span className="flex items-center gap-0.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v1.2a2.2 2.2 0 0 0 0 4.1v1.7A2.5 2.5 0 0 1 17.5 18h-11A2.5 2.5 0 0 1 4 15.5v-1.7a2.2 2.2 0 0 0 0-4.1V8.5Z" stroke="currentColor" strokeWidth="1.6" />
              <path d="M12 7.5v9" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.6 2.2" strokeLinecap="round" />
            </svg>
            <span>{content}</span>
          </span>
          <span className="ml-2">★ {rating.toFixed(1)}</span>
        </p>
        {place.hashtags.length > 0 ? (
          <div className="mt-2 flex gap-2 text-xs font-bold text-[#464a4d]">
            {place.hashtags.map((tag) => (
              <span key={tag} className="rounded-lg bg-[#f2f8fc] px-2 py-1">#{tag}</span>
            ))}
          </div>
        ) : null}
      </div>
      {(place.videos ?? []).some((video) => video.url || video.thumbnail) ? (
        <VideoStrip>
          {place.videos.map((video) => {
            const thumb = video.thumbnail || (youtubeId(video.url) ? youtubeThumbnail(youtubeId(video.url)) : '');
            if (!video.url && !thumb) return null;
            return (
              <a key={video.url || video.label} href={video.url || undefined} target="_blank" rel="noopener noreferrer" className="w-[126px] shrink-0">
                <div className="relative aspect-video overflow-hidden rounded-lg bg-[#d9e2ea]">
                  <Photo seed={video.label || video.url} src={thumb || undefined} alt={video.label} />
                  <PlayIcon />
                </div>
                <p className="mt-1 line-clamp-2 text-xs font-normal text-[#17191a]">{video.label || '관련 영상'}</p>
              </a>
            );
          })}
        </VideoStrip>
      ) : null}
      <div className="mt-4 grid grid-cols-3 border-y border-[#e8eef2] py-3 text-center text-sm font-bold">
        <button type="button" aria-pressed={saved} onClick={savePlace} className={`flex flex-col items-center gap-1 ${saved ? 'text-[#6f31f9]' : 'text-[#464a4d]'}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 20.2s-6.8-4.2-6.8-8.7a3.9 3.9 0 0 1 6.8-2.6 3.9 3.9 0 0 1 6.8 2.6c0 4.5-6.8 8.7-6.8 8.7Z" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          저장 {saveCounts[place.id] ?? 0}
        </button>
        <button type="button" aria-pressed={Boolean(visitDate)} disabled={visitPending} onClick={openVisit} className={`flex flex-col items-center gap-1 border-x border-[#e8eef2] disabled:opacity-60 ${visitDate ? 'text-[#6f31f9]' : 'text-[#464a4d]'}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {visitPending ? '확인 중' : '방문 인증'}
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
        <div className="relative mt-3 h-[180px] overflow-hidden rounded-lg bg-[#d9e2ea]">
          {place.lat != null && place.lng != null ? (
            <GoogleMapView
              embedded
              places={[{ id: place.id, name: place.name, lat: place.lat, lng: place.lng }]}
              selectedId={place.id}
              onSelect={() => {}}
            />
          ) : null}
        </div>
        <p className="mt-3 text-lg font-bold">{place.address}</p>
        {place.nearbyName ? (
          <>
            <p className="mt-4 text-base font-bold">길안내</p>
            <p className="mt-2 flex items-center justify-between text-sm font-bold text-[#464a4d]">
              <span>{place.nearbyName}</span>
              <span>{formatMeters(place.nearbyDistanceM)}</span>
            </p>
          </>
        ) : null}
        {(autoTransit ?? (place.lat == null || place.lng == null ? place.transit : [])).length > 0 ? (
          <>
            <p className="mt-4 text-base font-bold">대중교통</p>
            <div className="mt-2 flex flex-col gap-1.5">
              {(autoTransit ?? place.transit).map((item) => (
                <p key={`${item.kind}-${item.name}`} className="flex items-center justify-between text-sm font-bold text-[#464a4d]">
                  <span>{transitLabel(item)}</span>
                  <span>{formatMeters(item.distanceM)}</span>
                </p>
              ))}
            </div>
          </>
        ) : null}
      </section>
      <section className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">이 장소가 들어간 코스</h2>
          <Link href="/courses" className="flex h-8 w-8 items-center justify-center text-[#8b9399]" aria-label="코스 더보기">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
        <div className="mt-3 flex flex-col gap-4">
          {publicCourses(catalog)
            .filter((course) => course.stops.some((stop) => stop.placeId === place.id))
            .map((course) => {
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
          {publicCourses(catalog).every((course) => course.stops.every((stop) => stop.placeId !== place.id)) ? (
            <p className="text-sm font-bold text-[#8b9399]">이 장소가 포함된 공개 코스가 없어요.</p>
          ) : null}
        </div>
      </section>
      {visitOpen ? (
        <div className="fixed inset-x-0 bottom-[calc(var(--keyboard-cover)*-1)] z-30 flex h-[calc(100dvh+var(--keyboard-cover))] w-full flex-col justify-end md:left-1/2 md:right-auto md:max-w-[360px] md:-translate-x-1/2">
          <button type="button" className="absolute inset-0 bg-black/45" aria-label="배경 닫기" onClick={() => setVisitOpen(false)} />
          <div className="animate-sheet-up relative rounded-t-[28px] bg-white px-5 pb-8 pt-6 text-center">
            <button type="button" className="absolute right-4 top-4 text-2xl leading-none text-[#8b9399]" aria-label="닫기" onClick={() => setVisitOpen(false)}>
              ×
            </button>
            {visitNote ? (
              <>
                <p className="mt-8 text-xl font-bold">방문 인증 실패</p>
                <p className="mt-2 text-base font-bold leading-6 text-[#464a4d]">{visitNote}</p>
              </>
            ) : (
              <>
                <VisitStamp date={visitDate} />
                <p className="mt-6 text-xl font-bold">방문 인증 완료!</p>
                <p className="mt-2 text-base font-bold">
                  <span className="text-[#6f31f9]">{place.name}</span>에 다녀왔어요.
                </p>
              </>
            )}
            <button type="button" onClick={() => setVisitOpen(false)} className="mt-8 flex h-12 w-full items-center justify-center rounded-xl border border-[#e6e8ea] text-base font-bold">
              닫기
            </button>
          </div>
        </div>
      ) : null}
    </div>
    </PhotoBatch>
  );
}
