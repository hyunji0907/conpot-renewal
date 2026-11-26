'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { BottomNav } from '@/components/bottom-nav';

export function PhoneShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (meta && !meta.content.includes('interactive-widget')) {
      meta.setAttribute('content', `${meta.content}, interactive-widget=overlays-content`);
    }
    const keyboard = (navigator as Navigator & { virtualKeyboard?: { overlaysContent: boolean } }).virtualKeyboard;
    if (keyboard) keyboard.overlaysContent = true;
  }, []);

  if (pathname.startsWith('/admin')) return <>{children}</>;

  return (
    <div className="mx-auto min-h-screen w-full bg-white md:max-w-[360px]">
      <main className="pb-16">{children}</main>
      <BottomNav />
    </div>
  );
}
