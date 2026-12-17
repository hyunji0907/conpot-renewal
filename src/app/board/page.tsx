'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BOARD_CATEGORIES, SearchGlyph, type BoardCategory } from '@/components/board-ui';
import { PhotoBatch } from '@/components/photo';
import { commentCount, loadLikes, loadPosts, postedAgo, subscribePosts, toggleLike, type BoardPost } from '@/lib/board-store';

function PostCard({ post, comments, liked }: { post: BoardPost; comments: number; liked: boolean }) {
  const meta = post.category === '전체' ? postedAgo(post.createdAt) : `${post.category}ㅣ${postedAgo(post.createdAt)}`;
  return (
    <article className="press-wash border-b border-[#e8eef2] px-4 py-4">
      <Link href={`/board/${post.id}`} className="flex gap-2">
        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#6f31f9] text-lg font-bold text-white">
          {post.authorImage ? <img data-photo="" src={post.authorImage} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center">{post.authorName.slice(0, 1)}</span>}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#17191a]">
            {post.authorName} <span className="font-bold text-[#757b80]">{meta}</span>
          </p>
          <p className="mt-1 whitespace-pre-wrap text-base font-bold leading-6 text-[#17191a]">{post.body}</p>
          {post.image ? <img data-photo="" src={post.image} alt="" className="mt-2 h-[76px] w-[76px] rounded-xl object-cover" /> : null}
        </div>
      </Link>
      <div className="mt-2 flex items-center gap-4 pl-14 text-sm font-bold text-[#464a4d]">
        <Link href={`/board/${post.id}`} className="flex items-center gap-1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 7.5h12A1.5 1.5 0 0 1 19.5 9v7A1.5 1.5 0 0 1 18 17.5H9l-3.5 3v-3H6A1.5 1.5 0 0 1 4.5 16V9A1.5 1.5 0 0 1 6 7.5Z" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          {comments}
        </Link>
        <button type="button" onClick={() => toggleLike(post.id)} aria-pressed={liked} aria-label={liked ? '좋아요 취소' : '좋아요'} className={`flex items-center gap-1 ${liked ? 'text-[#6f31f9]' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} aria-hidden="true">
            <path d="M12 19.2s-6.5-4.1-6.5-8.2A3.7 3.7 0 0 1 12 8.2a3.7 3.7 0 0 1 6.5 2.8c0 4.1-6.5 8.2-6.5 8.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          {liked ? 1 : 0}
        </button>
      </div>
    </article>
  );
}

export default function BoardPage() {
  const [category, setCategory] = useState<BoardCategory>('전체');
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<BoardPost[]>([]);
  const [likes, setLikes] = useState<string[]>([]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const [indicatorMotion, setIndicatorMotion] = useState(false);

  const measureIndicator = () => {
    const list = tabsRef.current;
    const active = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  };

  useLayoutEffect(() => {
    measureIndicator();
    const list = tabsRef.current;
    if (!list) return;
    const observer = new ResizeObserver(measureIndicator);
    observer.observe(list);
    for (const child of list.querySelectorAll<HTMLElement>('[data-tab]')) observer.observe(child);
    const frame = requestAnimationFrame(() => setIndicatorMotion(true));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    measureIndicator();
  }, [category]);

  useEffect(() => {
    const load = () => {
      setPosts(loadPosts());
      setLikes(loadLikes());
    };
    load();
    return subscribePosts(load);
  }, []);

  const needle = query.trim();
  const visible = posts.filter((post) => {
    const inCategory = category === '전체' || post.category === category;
    const matches = !needle || post.body.includes(needle) || post.authorName.includes(needle);
    return inCategory && matches;
  });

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
      <div ref={tabsRef} className="relative flex h-14 gap-4 overflow-x-auto border-b border-[#e8eef2] px-4" role="tablist" aria-label="게시판 분류">
        {BOARD_CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              data-tab={item}
              data-active={active ? 'true' : undefined}
              aria-selected={active}
              onClick={() => setCategory(item)}
              className={`h-full shrink-0 text-base font-bold ${active ? 'text-[#17191a]' : 'text-[#757b80]'}`}
            >
              {item}
            </button>
          );
        })}
        {indicator ? (
          <span
            aria-hidden
            className={`pointer-events-none absolute bottom-0 h-0.5 bg-[#17191a] ${indicatorMotion ? 'tab-indicator-bar' : ''}`}
            style={{ left: indicator.left, width: indicator.width }}
          />
        ) : null}
      </div>
      <PhotoBatch
        fallback={
          <div aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex gap-2 border-b border-[#e8eef2] px-4 py-4">
                <div className="h-12 w-12 shrink-0 rounded-xl bg-[#e4e7ea]" />
                <div className="min-w-0 flex-1">
                  <div className="h-4 w-32 rounded bg-[#e4e7ea]" />
                  <div className="mt-2 h-4 w-full rounded bg-[#e4e7ea]" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-[#e4e7ea]" />
                </div>
              </div>
            ))}
          </div>
        }
        watchKey={visible.map((post) => post.id).join()}
      >
      {visible.map((post) => (
        <PostCard key={post.id} post={post} comments={commentCount(post.id)} liked={likes.includes(post.id)} />
      ))}
      </PhotoBatch>
      <div className="pointer-events-none fixed inset-x-0 bottom-14 z-30 h-0 md:left-1/2 md:right-auto md:w-full md:max-w-[360px] md:-translate-x-1/2">
        <Link
          href="/board/new"
          className="pointer-events-auto absolute bottom-4 right-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#6f31f9] text-white shadow-[0_8px_16px_rgba(111,49,249,0.28)]"
          aria-label="글 작성"
        >
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M16.6 5.2a2.4 2.4 0 0 1 3.4 0l2.8 2.8a2.4 2.4 0 0 1 0 3.4L10.2 23.9 4.4 25.2l1.3-5.8L16.6 5.2Z" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="m14.8 7 6.2 6.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
