'use client';

import Link from 'next/link';
import localFont from 'next/font/local';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CourseRouteMap, routeForStops } from '@/components/google-map';
import { CreateCourseLabel, CreateCourseLink } from '@/components/create-course-link';
import { SaveCourseButton } from '@/components/save-course-button';
import { CourseRow, MapPin, Photo, PhotoBatch, PlacePhotoCard, ProgressRate } from '@/components/photo';
import { CourseRowSkeleton, PlaceCardSkeleton } from '@/components/skeleton';
import { courseVisits, loadCourses, loadVisits, placeRating, publishPlaceSaves, subscribeCourses, type MyCourse, type PlaceVisit } from '@/lib/course-store';
import type { OperatorCourse } from '@/lib/catalog';
import { contentOf, courseAuthor, courseSummary, courseUpdatedLabel, featuredCourse, placeOf, placeThumbnail, publicCourses, regionOf } from '@/lib/catalog-view';
import { useCatalog } from '@/lib/use-catalog';
import { useViewer } from '@/lib/use-viewer';

const vitroInspire = localFont({
  src: '../fonts/vitro-inspire.woff2',
  display: 'swap',
});

function PlaceStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false, captured: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-3 flex cursor-grab gap-4 overflow-x-auto px-4 pb-1 active:cursor-grabbing"
      style={{ touchAction: 'manipulation', WebkitOverflowScrolling: 'touch' }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') return;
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

function HomeFeedSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mx-4 mt-3 h-[378px] rounded-[20px] bg-[#e4e7ea]" />
      <h2 className="mt-6 px-4 text-xl font-bold">지금 인기 있는 배경지</h2>
      <div className="mt-3 flex gap-4 overflow-hidden px-4">
        {Array.from({ length: 4 }, (_, index) => (
          <PlaceCardSkeleton key={index} />
        ))}
      </div>
      <div className="mx-4 mt-6 overflow-hidden rounded-[20px] border border-[#e8eef2]">
        <div className="h-44 bg-[#e4e7ea]" />
        <div className="px-4 py-3">
          <div className="h-4 w-24 rounded bg-[#e4e7ea]" />
          <div className="mt-3 h-5 w-3/4 rounded bg-[#e4e7ea]" />
          <div className="mt-3 h-4 w-1/2 rounded bg-[#e4e7ea]" />
        </div>
      </div>
      <h2 className="mt-6 px-4 text-xl font-bold">이런 코스는 어때요?</h2>
      <div className="mt-3 flex flex-col gap-4 px-4">
        {Array.from({ length: 3 }, (_, index) => (
          <CourseRowSkeleton key={index} />
        ))}
      </div>
      <h2 className="mt-6 px-4 text-xl font-bold">콘팟 매거진 둘러보기</h2>
      <div className="mt-3 flex gap-4 overflow-hidden px-4">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="h-[280px] w-[248px] shrink-0 rounded-[20px] bg-[#e4e7ea]" />
        ))}
      </div>
    </div>
  );
}

function photoSource(photo: string | undefined) {
  if (photo && (photo.startsWith('data:') || photo.startsWith('http') || photo.startsWith('/'))) return { src: photo };
  return {};
}

const INSTAGRAM_MAGAZINE_URL = 'https://www.instagram.com/';
const THUMB_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };

function FeaturedCourse({ course, author, region, saved, visits, route }: { course: OperatorCourse; author: { name: string; image: string }; region: string; saved?: MyCourse; visits: PlaceVisit[]; route: ReturnType<typeof routeForStops> }) {
  const router = useRouter();
  const href = saved ? `/courses/mine/${saved.id}` : `/courses/${course.id}`;
  const matched = saved ? course.stops.filter((stop) => courseVisits(saved, visits).some((visit) => visit.placeId === stop.placeId)).length : 0;
  const progress = course.stops.length ? Math.round((matched / course.stops.length) * 100) : 0;
  return (
    <article
      className="press-wash mx-4 mt-6 cursor-pointer overflow-hidden rounded-[20px] border border-[#e8eef2]"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('button, a')) return;
        router.push(href);
      }}
    >
      <div className="relative h-40 bg-[#d9e2ea]">
        {course.cover ? <Photo src={course.cover} alt={course.title} /> : <CourseRouteMap days={route} markerScale={8} padding={THUMB_PADDING} />}
      </div>
      <div className="px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-bold">
          <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author.name} src={author.image || undefined} alt="" />
          </span>
          {author.name}
        </p>
        {saved ? <p className="mt-2 text-xs font-bold text-[#757b80]">저장한 코스</p> : null}
        <Link href={href} className="mt-2 block text-lg font-bold leading-[1.2]">
          {course.title}
        </Link>
        <p className="mt-2 flex items-center gap-0.5 text-sm font-bold">
          <MapPin />
          <span className="truncate text-[#5c6368]">{region} ·</span>
          <span className="shrink-0 text-[#6f31f9]">총 {course.stops.length}곳</span>
        </p>
        {saved ? (
          <div className="mt-3">
            <ProgressRate rate={progress} />
          </div>
        ) : (
          <SaveCourseButton course={course} className="mt-1 ml-auto flex h-11 w-fit items-center rounded-lg px-4 text-base font-bold" />
        )}
      </div>
    </article>
  );
}

export default function HomePage() {
  const { catalog } = useCatalog();
  const viewer = useViewer();
  const places = (catalog?.places ?? []).filter((place) => place.status === 'active');
  const featured = featuredCourse(catalog);
  const featuredAuthor = courseAuthor(catalog, featured?.author, viewer);
  const suggested = publicCourses(catalog)
    .filter((course) => !course.featured)
    .slice(0, 4);
  const routeFor = (stops: { placeId: string; day: number; order: number }[]) => routeForStops(stops, (placeId) => placeOf(catalog, placeId));
  const heroPhotos = catalog?.home?.heroPhotos ?? [];
  const magazineCards = catalog?.home?.magazineCards ?? [];
  const magazineProfileUrl = catalog?.home?.magazineProfileUrl || INSTAGRAM_MAGAZINE_URL;
  const [current, setCurrent] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [savedCourses, setSavedCourses] = useState<MyCourse[]>([]);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const currentRef = useRef(0);

  useEffect(() => {
    const load = () => {
      setSavedCourses(loadCourses());
      setVisits(loadVisits());
    };
    load();
    return subscribeCourses(load);
  }, []);

  useEffect(() => {
    if (!viewer.ready || !viewer.signedIn) return;
    void publishPlaceSaves();
  }, [viewer.ready, viewer.signedIn]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) => (response.ok ? response.json() : null))
      .then((session) => {
        if (!cancelled) setSignedIn(Boolean(session?.user));
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (currentRef.current < heroPhotos.length) return;
    currentRef.current = 0;
    setCurrent(0);
    setOutgoing(null);
  }, [heroPhotos.length]);

  useEffect(() => {
    if (heroPhotos.length < 2) return;
    const slide = window.setInterval(() => {
      const prev = currentRef.current;
      const next = (prev + 1) % heroPhotos.length;
      currentRef.current = next;
      setOutgoing(prev);
      setCurrent(next);
    }, 7000);
    return () => window.clearInterval(slide);
  }, [heroPhotos.length]);

  useEffect(() => {
    if (outgoing === null) return;
    const done = window.setTimeout(() => setOutgoing(null), 650);
    return () => window.clearTimeout(done);
  }, [outgoing]);

  return (
    <div className="pb-6">
      <div className="flex items-center justify-between px-2 pt-3">
        <img src="/conpot-logo.png" alt="콘팟" className="h-[45px] w-[45px] rounded-lg object-cover" />
        {signedIn === false ? (
          <Link href="/login" className="px-2 text-sm font-bold text-[#464a4d]">
            로그인
          </Link>
        ) : null}
      </div>

      <PhotoBatch fallback={<HomeFeedSkeleton />} watchKey={catalog ? 'ready' : 'wait'}>
      {catalog ? (
      <>
      <div className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
        {heroPhotos.map((photo) => (
          <img key={photo} data-photo="" alt="" src={photo} width={1} height={1} />
        ))}
      </div>
      <section className="relative mx-4 mt-3 h-[378px] overflow-hidden rounded-[20px] bg-[#d9e2ea]">
        <div className="absolute inset-0 overflow-hidden">
          {outgoing !== null ? (
            <div key={`out-${outgoing}`} className="absolute inset-0 animate-hero-out">
              <Photo {...photoSource(heroPhotos[outgoing])} alt="" />
            </div>
          ) : null}
          <div key={`in-${current}`} className={`absolute inset-0 ${outgoing !== null ? 'animate-hero-in' : ''}`}>
            <Photo {...photoSource(heroPhotos[current])} alt="" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(to_top,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.62)_58%,transparent_100%)]" />
        <div className="absolute inset-x-4 bottom-[18px]">
          <CreateCourseLink className="block text-center">
            <span className={`${vitroInspire.className} inline-block bg-gradient-to-b from-white to-[#e4d4ff] bg-clip-text text-[35px] font-normal leading-[1.25] text-transparent`}>
              나만의 콘텐츠
              <br />
              성지순례 코스 만들기
            </span>
          </CreateCourseLink>
          <Link
            href="/map"
            className="press-wash mt-3 flex h-14 items-center gap-1.5 rounded-xl bg-white px-3 text-base font-medium text-[#b0b7bc]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M15.4 15.4 20.2 20.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            작품명으로 배경지 찾기
          </Link>
        </div>
      </section>

      <h2 className="mt-6 px-4 text-xl font-bold">지금 인기 있는 배경지</h2>
      <PlaceStrip>
        {places
          .filter((place) => placeThumbnail(place))
          .slice(0, 8)
          .map((place, index) => {
            const content = contentOf(catalog, place.featuredContentId);
            return (
              <PlacePhotoCard
                key={place.id}
                href={`/places/${place.id}`}
                seed={place.id}
                src={placeThumbnail(place)}
                name={place.name}
                region={regionOf(catalog, place.regionId)?.label}
                tag={content ? `${content.title} 촬영지` : undefined}
                saves="저장 0"
                score={placeRating(place.id, {
                  personal: savedCourses,
                  includePersonal: signedIn === true,
                  catalog: publicCourses(catalog),
                }).toFixed(1)}
                rank={String(index + 1)}
                tagAboveName
                largeRank
              />
            );
          })}
      </PlaceStrip>

      {featured ? (
        <FeaturedCourse
          course={featured}
          author={featuredAuthor}
          region={courseSummary(catalog, featured).region}
          saved={signedIn ? savedCourses.find((item) => item.sourceId === featured.id) : undefined}
          visits={visits}
          route={routeFor(featured.stops)}
        />
      ) : null}

      <h2 className="mt-6 px-4 text-xl font-bold">이런 코스는 어때요?</h2>
      <div className="mt-3 flex flex-col gap-4 px-4">
        {suggested.map((course) => {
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
              route={routeFor(course.stops)}
            />
          );
        })}
        {catalog && !featured && suggested.length === 0 ? <p className="text-sm font-bold text-[#8b9399]">아직 공개된 코스가 없어요.</p> : null}
        <CreateCourseLink className="flex h-12 items-center justify-center gap-1.5 rounded-lg bg-[#6f31f9] text-base font-bold text-white">
          <CreateCourseLabel />
        </CreateCourseLink>
      </div>

      <h2 className="mt-6 px-4 text-xl font-bold">콘팟 매거진 둘러보기</h2>
      <PlaceStrip>
        {magazineCards.map((card, index) => (
          <a key={`${card.url}-${index}`} href={card.url} target="_blank" rel="noopener noreferrer" className="w-[248px] shrink-0 self-start overflow-hidden rounded-[20px] bg-[#d9e2ea]">
            <img data-photo="" src={card.image} alt="" className="block h-auto w-full" />
          </a>
        ))}
      </PlaceStrip>
      <a
        href={magazineProfileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mx-4 mt-4 flex h-12 items-center justify-center gap-1 rounded-2xl border border-[#e6e8ea] text-base font-bold transition-colors active:bg-[#e6e8ea]"
      >
        매거진 더보기
        <span aria-hidden="true">›</span>
      </a>
      </>
      ) : (
        <HomeFeedSkeleton />
      )}
      </PhotoBatch>
    </div>
  );
}
