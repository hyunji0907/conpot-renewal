'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CourseRouteMap, type RouteDay } from '@/components/google-map';

export function MapPin({ className = 'text-[#8b9399]' }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white">
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 7.2v9.6l8-4.8-8-4.8Z" fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}

export function AddPhotoButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl bg-[#f2f8fc] text-[#a4adb2]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <span className="mt-1 text-[10px] font-bold">사진 추가</span>
    </button>
  );
}

export function Photo({ src, alt = '', className = '' }: { seed?: string; src?: string; alt?: string; className?: string }) {
  if (!src) return null;
  return <img data-photo="" alt={alt} src={src} className={`block h-full w-full object-cover ${className}`} />;
}

export function PhotoBatch({ children, fallback, watchKey = '' }: { children: ReactNode; fallback: ReactNode; watchKey?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let opened = false;
    const pending = new Set<HTMLImageElement>();
    const finish = () => {
      if (cancelled || opened) return;
      opened = true;
      setReady(true);
    };
    const watch = () => {
      if (opened) return;
      for (const img of root.querySelectorAll<HTMLImageElement>('img[data-photo]')) {
        if (pending.has(img) || img.dataset.photoReady === '1') continue;
        if (img.complete) {
          img.dataset.photoReady = '1';
          continue;
        }
        pending.add(img);
        const settle = () => {
          img.dataset.photoReady = '1';
          pending.delete(img);
          if (pending.size === 0) finish();
        };
        img.addEventListener('load', settle, { once: true });
        img.addEventListener('error', settle, { once: true });
      }
      if (pending.size === 0) finish();
    };
    setReady(false);
    watch();
    const observer = new MutationObserver(watch);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    const timer = window.setTimeout(finish, 8000);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [watchKey]);

  return (
    <div className="relative">
      <div ref={rootRef} inert={ready ? undefined : true} className={ready ? undefined : 'pointer-events-none invisible'}>
        {children}
      </div>
      {ready ? null : <div className="absolute inset-0 overflow-hidden bg-white">{fallback}</div>}
    </div>
  );
}

type LiftRect = { left: number; top: number; width: number; height: number };
type LiftBox = { from: LiftRect; to: LiftRect };

function centeredPhoto(rect: LiftRect, image: HTMLImageElement | null): LiftRect {
  const aspect = image && image.naturalWidth > 0 && image.naturalHeight > 0 ? image.naturalWidth / image.naturalHeight : 4 / 3;
  const column = Math.min(window.innerWidth, 360);
  const maxW = column - 48;
  const maxH = Math.min(window.innerHeight * 0.72, 560);
  let width = maxW;
  let height = width / aspect;
  if (height > maxH) {
    height = maxH;
    width = height * aspect;
  }
  return {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width,
    height,
  };
}

export function LiftPhoto({ src, alt }: { src: string; alt: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | null>(null);
  const lifted = useRef(false);
  const generation = useRef(0);
  const [box, setBox] = useState<LiftBox | null>(null);
  const [open, setOpen] = useState(false);

  const close = () => {
    if (!lifted.current) return;
    lifted.current = false;
    const token = generation.current;
    setOpen(false);
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current = window.setTimeout(() => {
      if (generation.current !== token) return;
      setBox(null);
    }, reduce ? 0 : 320);
  };

  const openPhoto = () => {
    const el = buttonRef.current;
    if (!el || lifted.current) return;
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    const rect = el.getBoundingClientRect();
    const from = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    generation.current += 1;
    lifted.current = true;
    setOpen(false);
    setBox({ from, to: centeredPhoto(from, el.querySelector('img')) });
  };

  useLayoutEffect(() => {
    if (!box || !lifted.current) return;
    const token = generation.current;
    const frame = requestAnimationFrame(() => {
      if (generation.current !== token || !lifted.current) return;
      setOpen(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [box]);

  useEffect(() => {
    if (!box) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [box]);

  useEffect(() => {
    return () => {
      if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  const frame = box ? (open ? box.to : box.from) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${alt} 사진`}
        className={`lift-photo h-20 w-full overflow-hidden rounded-lg bg-[#d9e2ea] ${box ? 'opacity-0' : ''}`}
        onClick={openPhoto}
      >
        <Photo src={src} alt="" />
      </button>
      {box && frame
        ? createPortal(
            <>
              <button
                type="button"
                aria-label="사진 닫기"
                className={`lift-photo-backdrop fixed inset-0 z-[70] bg-black/12 backdrop-blur-[2px] ${open ? 'opacity-100' : 'opacity-0'}`}
                onClick={close}
              />
              <img
                src={src}
                alt={alt}
                className="lift-photo-float fixed z-[71] rounded-2xl object-cover shadow-[0_18px_40px_rgba(23,25,26,0.28)]"
                style={{ left: frame.left, top: frame.top, width: frame.width, height: frame.height }}
              />
            </>,
            document.body,
          )
        : null}
    </>
  );
}

export function PlacePhotoCard({
  href,
  seed,
  src,
  rank,
  name,
  saves,
  score,
  tag,
  badge,
  region,
  tagAboveName = false,
  largeRank = false,
  className = 'w-[150px] shrink-0',
}: {
  href: string;
  seed: string;
  src?: string;
  rank?: string;
  name: string;
  saves?: string;
  score?: string;
  tag?: string;
  badge?: string;
  region?: string;
  tagAboveName?: boolean;
  largeRank?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={className}>
      <div className="relative h-[214px] overflow-hidden rounded-xl bg-[#d9e2ea]">
        <Photo seed={seed} src={src} alt={name} />
        {rank ? (
          <span
            className={`absolute left-2 font-bold leading-none text-white ${largeRank ? 'top-1 text-[44px]' : 'top-2 text-[32px] drop-shadow'}`}
          >
            {rank}
          </span>
        ) : null}
        {badge ? <span className="absolute left-2 top-3 rounded-lg bg-[#16a34a] px-2 py-1 text-[10px] font-bold text-white">{badge}</span> : null}
        {tag && !tagAboveName ? <span className="absolute bottom-2 left-2 rounded bg-[#6f31f9] px-1 text-[10px] font-bold text-white">{tag}</span> : null}
      </div>
      {tag && tagAboveName ? (
        <span className="mt-2 inline-block max-w-full rounded bg-[#6f31f9] px-1 py-0.5 text-[10px] font-medium leading-tight text-white">{tag}</span>
      ) : null}
      <div className={`flex flex-col gap-1 ${tag && tagAboveName ? 'mt-1' : 'mt-2'}`}>
        <p className="truncate text-base font-bold leading-none">{name}</p>
        {region ? (
          <p className="flex items-center gap-0.5 text-xs font-bold leading-none text-[#5c6368]">
            <MapPin className="text-[#5c6368]" />
            <span className="truncate">{region}</span>
          </p>
        ) : null}
        {saves || score ? (
          <p className="text-sm font-bold leading-none text-[#5c6368]">
            {saves ? <>{saves} </> : null}
            {score ? <span className="text-xs">★ {score}</span> : null}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

const THUMB_PADDING = { top: 14, right: 14, bottom: 14, left: 14 };

export function CourseRow({
  href,
  title,
  subtitle,
  author,
  authorImage,
  meta,
  cover,
  route = [],
}: {
  href: string;
  seed?: string;
  title: string;
  subtitle?: string;
  author: string;
  authorImage?: string;
  meta?: string;
  cover?: string;
  route?: RouteDay[];
  contentId?: string;
  regionId?: string;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className="press-wash flex h-[88px] gap-2 rounded-xl"
      onClick={(event) => {
        if (!event.defaultPrevented) return;
        router.push(href);
      }}
    >
      <div className="relative h-[88px] w-[139px] shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
        {cover ? <Photo src={cover} alt={title} /> : <CourseRouteMap days={route} markerScale={6} padding={THUMB_PADDING} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <p className="line-clamp-2 text-sm font-bold leading-5">{title}</p>
          {subtitle ? <p className="truncate text-sm font-bold leading-5">{subtitle}</p> : null}
        </div>
        <span className="flex items-center gap-1 text-xs font-bold">
          <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author} src={authorImage || undefined} alt="" />
          </span>
          <span className="text-[#17191a]">{author}</span>
          {meta ? <span className="text-[#8b9399]">{meta}</span> : null}
        </span>
      </div>
    </Link>
  );
}

export function ProgressRate({ rate = 50 }: { rate?: number }) {
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#e8eef2]">
        <div className="h-full rounded-full bg-[#6f31f9]" style={{ width: `${rate}%` }} />
      </div>
      <p className="mt-1 text-sm font-bold">진행율 {rate}%</p>
    </div>
  );
}
