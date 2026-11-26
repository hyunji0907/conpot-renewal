'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: '홈', icon: '/nav/home.png' },
  { href: '/map', label: '지도', icon: '/nav/map.png' },
  { href: '/courses', label: '코스', icon: '/nav/course.png' },
  { href: '/my', label: 'my', icon: '/nav/my.png' },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  if (pathname === '/login') return null;

  return (
    <nav className="fixed inset-x-0 bottom-[calc(var(--keyboard-cover)*-1)] z-20 flex h-14 w-full border-t border-[#e8eef2] bg-white md:left-1/2 md:right-auto md:max-w-[360px] md:-translate-x-1/2">
      {ITEMS.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-sm font-bold leading-none ${active ? 'text-[#6f31f9]' : 'text-[#757575]'}`}
          >
            <span
              aria-hidden
              className="h-4 w-4 shrink-0 bg-current"
              style={{
                WebkitMask: `url(${item.icon}) center / contain no-repeat`,
                mask: `url(${item.icon}) center / contain no-repeat`,
              }}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
