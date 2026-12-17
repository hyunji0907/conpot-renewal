'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Photo, PhotoBatch, PlacePhotoCard } from '@/components/photo';
import { PlaceCardSkeleton, ProfileSkeleton } from '@/components/skeleton';
import { bindViewerAccount, loadSavedPlaces, loadVisits, subscribeCourses, type PlaceVisit } from '@/lib/course-store';
import { displayName, loadProfile, OPERATOR_EMAIL, publishOperatorProfile, saveProfile, type UserProfile } from '@/lib/profile-store';
import { contentOf, placeOf, placeThumbnail, regionOf } from '@/lib/catalog-view';
import { authoredActivity, subscribePosts } from '@/lib/board-store';
import { useCatalog } from '@/lib/use-catalog';
import { usePlaceSaveCounts } from '@/lib/use-place-save-counts';
import { logout } from '@/app/my/logout';
import { compressImage } from '@/lib/compress-image';
import { saveImage } from '@/lib/save-image';

type Account = { id: string; name: string; image: string; email: string };

function readPhoto(file: File) {
  return compressImage(file, { maxEdge: 512 });
}

function SectionHeading({ children, href }: { children: string; href: string }) {
  return (
    <div className="mt-6 flex items-center justify-between px-4">
      <h2 className="text-xl font-bold">{children}</h2>
      <Link href={href} className="flex h-8 w-8 items-center justify-center text-[#8b9399]" aria-label="더보기">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}

function ActivityIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[#464a4d]">
      <path d="M6 6.5h12A1.5 1.5 0 0 1 19.5 8v7.2a1.5 1.5 0 0 1-1.5 1.5H9.2L5.5 20.2v-3.5H6A1.5 1.5 0 0 1 4.5 15.2V8A1.5 1.5 0 0 1 6 6.5Z" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function PlaceStrip({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startX: 0, scrollLeft: 0, moved: false });

  return (
    <div
      ref={ref}
      className="scrollbar-none mt-3 flex cursor-grab gap-4 overflow-x-auto px-4 pb-1 active:cursor-grabbing"
      style={{ touchAction: 'manipulation', WebkitOverflowScrolling: 'touch' }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') return;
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
  const saveCounts = usePlaceSaveCounts();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({ nickname: '', photo: '' });
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [activity, setActivity] = useState({ posts: 0, comments: 0 });
  const photoRef = useRef<HTMLInputElement>(null);
  const accountRef = useRef<Account | null>(null);
  accountRef.current = account;

  useEffect(() => {
    let cancelled = false;
    const applyLocal = () => {
      setSavedIds(loadSavedPlaces());
      setVisits(loadVisits());
    };
    fetch('/api/auth/session')
      .then((response) => (response.ok ? response.json() : null))
      .then((session) => {
        if (cancelled) return;
        const user = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
        if (!user) {
          setAccount(null);
          setProfile({ nickname: '', photo: '' });
          setSavedIds([]);
          setVisits([]);
          setSessionReady(true);
          return;
        }
        const next = { id: user.email || user.name || 'user', name: user.name || '콘팟', image: user.image || '', email: user.email || '' };
        bindViewerAccount(next.id);
        const stored = loadProfile(next.id);
        setAccount(next);
        setProfile(stored);
        if (next.email === OPERATOR_EMAIL) void publishOperatorProfile({ nickname: stored.nickname, photo: stored.photo || next.image });
        applyLocal();
        setSessionReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setAccount(null);
        setSavedIds([]);
        setVisits([]);
        setSessionReady(true);
      });
    const unsubscribe = subscribeCourses(() => {
      if (!cancelled && accountRef.current) applyLocal();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const name = account ? displayName(account, profile.nickname) : '';
    const load = () => setActivity(authoredActivity(name));
    load();
    return subscribePosts(load);
  }, [account, profile.nickname]);

  const saved = savedIds.flatMap((id) => {
    const place = placeOf(catalog, id);
    return place ? [place] : [];
  });

  const visited = [...visits].reverse().flatMap((visit) => {
    const place = placeOf(catalog, visit.placeId);
    return place ? [{ place, date: visit.date }] : [];
  });

  const nickname = displayName(account, profile.nickname);
  const photo = profile.photo || account?.image || '';

  const saveNickname = () => {
    if (!account) return;
    const next = { ...profile, nickname: draftName.trim() };
    setProfile(next);
    saveProfile(account.id, next);
    if (account.email === OPERATOR_EMAIL) void publishOperatorProfile(next);
    setEditingName(false);
  };

  if (!sessionReady) return <ProfileSkeleton />;

  if (!account) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full flex-col items-center justify-center px-4 text-center">
        <img src="/conpot-logo.png" alt="콘팟" className="h-16 w-16 rounded-2xl object-cover" />
        <p className="mt-4 text-lg font-bold">로그인하고 내 기록을 확인하세요</p>
        <p className="mt-2 text-sm font-bold leading-5 text-[#464a4d]">
          저장한 장소, 방문 인증, 내가 만든 코스는
          <br />
          로그인한 뒤에 보여요.
        </p>
        <Link href="/login?callbackUrl=%2Fmy" className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white">
          로그인
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-28 pt-4">
      <div className="flex flex-col items-center">
        <div className="h-16 w-16 overflow-hidden rounded-[20px] bg-[#d9e2ea]">
          <Photo seed={nickname} src={photo || undefined} alt="" />
        </div>
        {editingName ? (
          <form
            className="mt-2 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              saveNickname();
            }}
          >
            <input
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              aria-label="닉네임"
              className="h-9 w-36 rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none"
            />
            <button type="submit" className="text-sm font-bold text-[#6f31f9]">
              저장
            </button>
          </form>
        ) : (
          <p className="mt-2 text-base font-bold text-[#464a4d]">{nickname}</p>
        )}
        <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDraftName(nickname);
                setEditingName(true);
              }}
              className="press-wash flex h-6 items-center rounded-full border border-[#e8eef2] bg-white px-3 text-xs font-bold text-[#757b80]"
            >
              닉네임 변경
            </button>
            <button
              type="button"
              onClick={() => photoRef.current?.click()}
              className="press-wash flex h-6 items-center rounded-full border border-[#e8eef2] bg-white px-3 text-xs font-bold text-[#757b80]"
            >
              프로필 사진 변경
            </button>
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file || !account) return;
                const store = account.email === OPERATOR_EMAIL ? saveImage(file) : readPhoto(file);
                store
                  .then((nextPhoto) => {
                    setProfile((current) => {
                      const next = { ...current, photo: nextPhoto };
                      saveProfile(account.id, next);
                      if (account.email === OPERATOR_EMAIL) void publishOperatorProfile(next);
                      return next;
                    });
                  })
                  .catch(() => undefined);
              }}
            />
          </div>
      </div>
      <div className="mt-6 flex h-9 items-center px-4">
        <p className="flex min-w-0 flex-1 items-center gap-1 text-xs font-bold text-[#464a4d]">
          <ActivityIcon />
          <span className="truncate">내가 작성한 글</span>
          <span className="shrink-0 text-sm text-[#6f31f9]">{activity.posts}개</span>
        </p>
        <span className="mx-2 h-4 w-px shrink-0 bg-[#e8eef2]" />
        <p className="flex min-w-0 flex-1 items-center gap-1 text-xs font-bold text-[#464a4d]">
          <ActivityIcon />
          <span className="truncate">내가 작성한 댓글</span>
          <span className="shrink-0 text-sm text-[#6f31f9]">{activity.comments}개</span>
        </p>
      </div>
      <div className="mx-4 mt-3 flex h-[79px] items-center justify-between gap-3 rounded-[20px] bg-[linear-gradient(90deg,#8650ff_0%,#6f31f9_100%)] px-4 text-white">
        <div className="min-w-0">
          <p className="text-sm font-bold leading-5">나는 몇 위일까?</p>
          <p className="mt-1 text-lg font-bold leading-[23px]">완주한 코스 모아보기</p>
        </div>
        <p className="shrink-0 text-xs font-bold text-[#c5c9cc]">🔒 오픈 예정</p>
      </div>
      <SectionHeading href="/my/saved">저장한 장소</SectionHeading>
      {!catalog && savedIds.length > 0 ? (
        <PlaceStrip>
          {savedIds.slice(0, 4).map((id) => (
            <PlaceCardSkeleton key={id} />
          ))}
        </PlaceStrip>
      ) : saved.length > 0 ? (
        <PhotoBatch
          fallback={
            <PlaceStrip>
              {saved.slice(0, 4).map((place) => (
                <PlaceCardSkeleton key={place.id} />
              ))}
            </PlaceStrip>
          }
          watchKey={saved.map((place) => place.id).join()}
        >
        <PlaceStrip>
          {saved.map((place) => (
            <PlacePhotoCard
              key={place.id}
              href={`/places/${place.id}`}
              seed={place.id}
              src={placeThumbnail(place)}
              name={place.name}
              region={regionOf(catalog, place.regionId)?.label}
              tag={contentOf(catalog, place.featuredContentId)?.title}
              saves={`저장 ${saveCounts[place.id] ?? 0}`}
              tagAboveName
            />
          ))}
        </PlaceStrip>
        </PhotoBatch>
      ) : (
        <p className="px-4 pt-3 text-sm font-bold text-[#8b9399]">저장한 장소가 없어요.</p>
      )}
      <SectionHeading href="/my/visits">방문 인증 완료</SectionHeading>
      {!catalog && visits.length > 0 ? (
        <PlaceStrip>
          {visits.slice(0, 4).map((visit) => (
            <PlaceCardSkeleton key={visit.placeId} />
          ))}
        </PlaceStrip>
      ) : visited.length > 0 ? (
        <PhotoBatch
          fallback={
            <PlaceStrip>
              {visited.slice(0, 4).map(({ place }) => (
                <PlaceCardSkeleton key={place.id} />
              ))}
            </PlaceStrip>
          }
          watchKey={visited.map(({ place }) => place.id).join()}
        >
        <PlaceStrip>
          {visited.map(({ place, date }) => (
            <PlacePhotoCard
              key={place.id}
              href={`/places/${place.id}`}
              seed={place.id}
              src={placeThumbnail(place)}
              name={place.name}
              region={regionOf(catalog, place.regionId)?.label}
              tag={contentOf(catalog, place.featuredContentId) ? `${contentOf(catalog, place.featuredContentId)?.title} 촬영지` : undefined}
              badge={`${date} 방문`}
              tagAboveName
            />
          ))}
        </PlaceStrip>
        </PhotoBatch>
      ) : (
        <p className="px-4 pt-3 text-sm font-bold text-[#8b9399]">방문 인증한 장소가 없어요.</p>
      )}
      <div className="px-4 pt-10">
        {account.email === OPERATOR_EMAIL ? (
          <Link href="/admin" className="mb-3 flex h-12 w-full items-center justify-center rounded-xl border border-[#6f31f9] text-base font-bold text-[#6f31f9]">
            관리자 화면
          </Link>
        ) : null}
        <form action={logout}>
          <button type="submit" className="flex h-12 w-full items-center justify-center rounded-xl border border-[#e8eef2] text-base font-bold text-[#464a4d]">
            로그아웃
          </button>
        </form>
      </div>
    </div>
  );
}
