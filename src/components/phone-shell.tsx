'use client';

import { usePathname } from 'next/navigation';
import { BottomNav } from '@/components/bottom-nav';

export function PhoneShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) return <>{children}</>;

  return (
    <div className="mx-auto min-h-screen w-full max-w-[360px] bg-white">
      <main className="pb-16">{children}</main>
      <BottomNav />
    </div>
  );
}
