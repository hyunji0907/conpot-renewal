'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BOARD_CATEGORIES, SearchGlyph, type BoardCategory } from '@/components/board-ui';

export default function BoardPage() {
  const [category, setCategory] = useState<BoardCategory>('전체');
  const [query, setQuery] = useState('');

  return (
    <div>
      <div className="px-4 py-2">
        <label className="flex h-10 items-center gap-1 rounded-xl border border-[#e8eef2] bg-white px-2">
          <SearchGlyph />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="검색"
            className="h-full min-w-0 flex-1 bg-transparent text-base font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} className="flex h-6 w-6 items-center justify-center text-[#a4adb2]" aria-label="검색어 지우기">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="7" fill="currentColor" />
                <path d="m5.5 5.5 5 5M10.5 5.5l-5 5" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </label>
      </div>
      <div className="flex h-14 gap-4 overflow-x-auto border-b border-[#e8eef2] px-4" role="tablist" aria-label="게시판 분류">
        {BOARD_CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(item)}
              className={`relative h-full shrink-0 text-base font-bold text-[#17191a] ${active ? 'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#17191a]' : ''}`}
            >
              {item}
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-14 z-30 h-0 md:left-1/2 md:right-auto md:w-full md:max-w-[360px] md:-translate-x-1/2">
        <Link
          href="/board/new"
          className="pointer-events-auto absolute bottom-4 right-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#6f31f9] text-white shadow-[0_8px_16px_rgba(111,49,249,0.28)]"
          aria-label="글 작성"
        >
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M14 6v16M6 14h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
