'use client';

import { useRouter } from 'next/navigation';
import { slideAway } from '@/lib/slide-away';

export const BOARD_CATEGORIES = ['전체', '장소 찾기', '장소 제보', '장소 신청'] as const;

export type BoardCategory = (typeof BOARD_CATEGORIES)[number];

export function BoardBackButton() {
  const router = useRouter();
  return (
    <button type="button" onClick={() => slideAway(() => router.back())} className="flex h-12 w-12 items-center justify-center text-[#17191a]" aria-label="뒤로">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function SearchGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[#a4adb2]">
      <circle cx="11" cy="11" r="6.25" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 3.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ImageGlyph({ className = 'h-7 w-7 text-[#7f9aaf]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect x="3.5" y="5" width="17" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="9" cy="10" r="1.4" fill="currentColor" />
      <path d="m7 16 3.2-3.2a1 1 0 0 1 1.4 0L14 15l1.2-1.2a1 1 0 0 1 1.4 0L19 16" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
