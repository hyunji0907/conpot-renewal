'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: '홈', icon: '/nav/home.png' },
  { href: '/map', label: '지도', icon: '/nav/map.png' },
  { href: '/courses', label: '코스', icon: '/nav/course.png' },
  { href: '/board', label: '게시판', icon: '/nav/board.png' },
  { href: '/my', label: 'my', icon: '/nav/my.png' },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  if (pathname === '/login') return null;

  return (
    <nav className="fixed inset-x-0 bottom-[calc(var(--keyboard-cover)*-1)] z-20 h-14 w-full md:left-1/2 md:right-auto md:max-w-[360px] md:-translate-x-1/2">
      <span className="absolute bottom-0 left-0 top-0 w-[calc(50%-47px)] border-t border-[#e8eef2] bg-white" />
      <span className="absolute bottom-0 right-0 top-0 w-[calc(50%-47px)] border-t border-[#e8eef2] bg-white" />
      <svg
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        width="96"
        height="56"
        viewBox="0 0 96 56"
      >
        <path
          d="M0 0.5C14 0.5 18 0.5 26 8C32 14 36 21 48 21C60 21 64 14 70 8C78 0.5 82 0.5 96 0.5V56H0Z"
          fill="white"
        />
        <path
          d="M0 0.5C14 0.5 18 0.5 26 8C32 14 36 21 48 21C60 21 64 14 70 8C78 0.5 82 0.5 96 0.5"
          fill="none"
          stroke="#e8eef2"
        />
      </svg>
      <div className="relative z-10 grid h-full grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          const center = item.href === '/courses';
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                center
                  ? 'relative text-white'
                  : `grid grid-rows-[16px_12px] content-center justify-items-center gap-0.5 text-[12px] font-bold leading-none ${active ? 'text-[#6f31f9]' : 'text-[#757575]'}`
              }
            >
              {center ? (
                <span className="absolute bottom-1.5 left-1/2 flex h-[50px] w-[50px] -translate-x-1/2 flex-col items-center justify-center gap-0.5 rounded-full bg-[linear-gradient(180deg,#b794ff_0%,#6f31f9_100%)] text-[12px] font-bold leading-none shadow-[0_6px_12px_rgba(111,49,249,0.28)]">
                  <span
                    aria-hidden
                    className="h-4 w-4 bg-current"
                    style={{
                      WebkitMask: `url(${item.icon}) center / contain no-repeat`,
                      mask: `url(${item.icon}) center / contain no-repeat`,
                    }}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
              ) : (
                <>
                  <span
                    aria-hidden
                    className="h-4 w-4 bg-current"
                    style={{
                      WebkitMask: `url(${item.icon}) center / contain no-repeat`,
                      mask: `url(${item.icon}) center / contain no-repeat`,
                    }}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
