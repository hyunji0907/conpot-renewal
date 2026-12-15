'use client';

import { BoardBackButton, ImageGlyph } from '@/components/board-ui';

export default function BoardPostPage() {
  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col">
      <div className="flex h-12 items-center border-b border-[#e8eef2] bg-white">
        <BoardBackButton />
        <button type="button" className="ml-auto flex h-12 w-12 items-center justify-center text-[#17191a]" aria-label="더보기">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="6" cy="12" r="1.4" />
            <circle cx="12" cy="12" r="1.4" />
            <circle cx="18" cy="12" r="1.4" />
          </svg>
        </button>
      </div>
      <p className="px-4 py-3.5 text-sm font-medium text-black">댓글 0개</p>
      <div className="flex-1" />
      <form
        className="flex items-center gap-2 border-t border-[#e8eef2] bg-white px-2 py-1.5"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="flex h-9 min-w-0 flex-1 items-center rounded-xl border border-[#e8eef2] pr-2 pl-3">
          <input
            name="comment"
            placeholder="댓글을 입력해주세요."
            className="h-full min-w-0 flex-1 bg-transparent text-sm font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
          />
          <button type="button" className="flex h-6 w-6 shrink-0 items-center justify-center text-[#464a4d]" aria-label="이미지 추가">
            <ImageGlyph className="h-6 w-6 text-[#464a4d]" />
          </button>
        </label>
        <button type="submit" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6f31f9] text-white" aria-label="댓글 보내기">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M1.8 1.6 14.4 7.3a.8.8 0 0 1 0 1.4L1.8 14.4a.8.8 0 0 1-1.1-.9L2.2 8 .7 2.5a.8.8 0 0 1 1.1-.9Z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
