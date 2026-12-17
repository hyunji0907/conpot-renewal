'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

export function useSlidingIndicator(activeKey: string): { listRef: RefObject<HTMLDivElement | null>; indicator: ReactNode } {
  const listRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);
  const [motion, setMotion] = useState(false);

  const measure = () => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !active) return;
    setBox({ left: active.offsetLeft, width: active.offsetWidth });
  };

  useLayoutEffect(() => {
    measure();
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(measure);
    const watch = () => {
      observer.disconnect();
      observer.observe(list);
      for (const child of list.querySelectorAll<HTMLElement>('[data-tab]')) observer.observe(child);
    };
    watch();
    const mutation = new MutationObserver(watch);
    mutation.observe(list, { childList: true });
    const frame = requestAnimationFrame(() => setMotion(true));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutation.disconnect();
    };
  }, []);

  useEffect(() => {
    measure();
  }, [activeKey]);

  const indicator = box ? (
    <span
      aria-hidden
      className={`pointer-events-none absolute bottom-0 h-0.5 bg-[#17191a] ${motion ? 'tab-indicator-bar' : ''}`}
      style={{ left: box.left, width: box.width }}
    />
  ) : null;

  return { listRef, indicator };
}
