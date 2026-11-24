'use client';

import { BottomNav } from '@/components/bottom-nav';

export function PhoneShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-[360px] bg-white">
      <main className="pb-16">{children}</main>
      <BottomNav />
    </div>
  );
}
