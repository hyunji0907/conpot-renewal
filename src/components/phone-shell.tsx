'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BottomNav } from '@/components/bottom-nav';

const OPEN_DELAY = 110;

export function PhoneShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    setLeaving(false);
  }, [pathname]);

  useEffect(() => {
    const start = () => setLeaving(true);
    window.addEventListener('conpot-slide-away', start);
    return () => window.removeEventListener('conpot-slide-away', start);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(false), 700);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  useEffect(() => {
    const cardFrom = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      if (target.closest('button, input, textarea, select, label')) return null;
      const card = target.closest('article.press-wash, a.press-wash');
      return card instanceof HTMLElement ? card : null;
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const card = cardFrom(event.target);
      if (!card) return;
      const anchor = card instanceof HTMLAnchorElement ? card : card.querySelector('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      event.preventDefault();
      event.stopPropagation();
      card.classList.add('press-commit');
      window.setTimeout(() => router.push(href), OPEN_DELAY);
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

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
    <div className="mx-auto min-h-screen w-full overflow-x-hidden bg-white md:max-w-[360px]">
      <main className={`pb-16 ${leaving ? 'page-slide-away' : ''}`}>{children}</main>
      <BottomNav />
    </div>
  );
}
