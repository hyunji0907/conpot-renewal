'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: '홈' },
  { href: '/map', label: '지도' },
  { href: '/courses', label: '코스' },
  { href: '/my', label: 'my' },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  if (pathname === '/login') return null;

  return (
    <nav className="fixed bottom-0 left-1/2 z-20 flex h-14 w-full max-w-[360px] -translate-x-1/2 border-t border-[#e8eef2] bg-white">
      {ITEMS.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 items-center justify-center text-sm font-bold ${active ? 'text-[#6f31f9]' : 'text-[#757575]'}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
