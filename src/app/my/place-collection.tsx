'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PhotoBatch, PlacePhotoCard } from '@/components/photo';
import { PlaceCardSkeleton } from '@/components/skeleton';
import { contentOf, placeOf, placeThumbnail, regionOf } from '@/lib/catalog-view';
import { loadSavedPlaces, loadVisits, subscribeCourses, type PlaceVisit } from '@/lib/course-store';
import { useCatalog } from '@/lib/use-catalog';
import { usePlaceSaveCounts } from '@/lib/use-place-save-counts';
import { useViewer } from '@/lib/use-viewer';
import { slideAway } from '@/lib/slide-away';
import { useRouter } from 'next/navigation';

export function PlaceCollection({ kind }: { kind: 'saved' | 'visits' }) {
  const title = kind === 'saved' ? '저장한 장소' : '방문 인증 완료';
  const { catalog } = useCatalog();
  const saveCounts = usePlaceSaveCounts();
  const viewer = useViewer();
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);

  useEffect(() => {
    if (!viewer.signedIn) return;
    const apply = () => {
      setSavedIds(loadSavedPlaces());
      setVisits(loadVisits());
    };
    apply();
    return subscribeCourses(apply);
  }, [viewer.signedIn]);

  const saved = savedIds.flatMap((id) => {
    const place = placeOf(catalog, id);
    return place ? [place] : [];
  });
  const visited = [...visits].reverse().flatMap((visit) => {
    const place = placeOf(catalog, visit.placeId);
    return place ? [{ place, date: visit.date }] : [];
  });
  const places = kind === 'saved' ? saved.map((place) => ({ place, date: '' })) : visited;
  const waiting = kind === 'saved' ? savedIds.length > 0 : visits.length > 0;

  return (
    <div className="pb-6">
      <div className="relative flex h-12 items-center px-4">
        <Link href="/my" className="relative z-10 flex h-8 w-8 items-center justify-center text-[#17191a]" aria-label="뒤로" onClick={(event) => { event.preventDefault(); slideAway(() => router.push('/my')); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="absolute inset-x-14 truncate text-center text-base font-bold">{title}</h1>
      </div>
      {!viewer.ready ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pt-2">
          {Array.from({ length: 4 }, (_, index) => (
            <PlaceCardSkeleton key={index} />
          ))}
        </div>
      ) : !viewer.signedIn ? (
        <div className="px-4 pt-16 text-center">
          <p className="text-base font-bold">로그인하면 {title}를 볼 수 있어요</p>
          <Link href={`/login?callbackUrl=${encodeURIComponent(kind === 'saved' ? '/my/saved' : '/my/visits')}`} className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white">
            로그인
          </Link>
        </div>
      ) : !catalog && waiting ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pt-2">
          {Array.from({ length: Math.min(kind === 'saved' ? savedIds.length : visits.length, 4) }, (_, index) => (
            <PlaceCardSkeleton key={index} />
          ))}
        </div>
      ) : places.length > 0 ? (
        <PhotoBatch
          fallback={
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pt-2">
              {places.slice(0, 4).map(({ place }) => (
                <PlaceCardSkeleton key={place.id} />
              ))}
            </div>
          }
          watchKey={places.map(({ place }) => place.id).join()}
        >
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pt-2">
          {places.map(({ place, date }) => {
            const content = contentOf(catalog, place.featuredContentId);
            return (
              <PlacePhotoCard
                key={place.id}
                href={`/places/${place.id}`}
                seed={place.id}
                src={placeThumbnail(place)}
                name={place.name}
                region={regionOf(catalog, place.regionId)?.label}
                tag={content ? (date ? `${content.title} 촬영지` : content.title) : undefined}
                badge={date ? `${date} 방문` : undefined}
                saves={date ? undefined : `저장 ${saveCounts[place.id] ?? 0}`}
                tagAboveName
                className="w-full min-w-0"
              />
            );
          })}
        </div>
        </PhotoBatch>
      ) : (
        <p className="px-4 pt-6 text-sm font-bold text-[#8b9399]">{kind === 'saved' ? '저장한 장소가 없어요.' : '방문 인증한 장소가 없어요.'}</p>
      )}
    </div>
  );
}
