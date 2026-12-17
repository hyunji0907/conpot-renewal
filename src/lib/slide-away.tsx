'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';

const DURATION = 320;
let sliding = false;

export function slideAway(navigate: () => void) {
  if (sliding) return;
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    navigate();
    return;
  }
  sliding = true;
  window.dispatchEvent(new Event('conpot-slide-away'));
  window.setTimeout(() => {
    navigate();
    window.setTimeout(() => {
      sliding = false;
    }, DURATION);
  }, DURATION);
}

export function SlideLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  return (
    <Link
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        const path = typeof href === 'string' ? href : href.pathname || '/';
        slideAway(() => router.push(path));
      }}
    />
  );
}
