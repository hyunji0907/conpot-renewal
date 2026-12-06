'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const gaId = process.env.NEXT_PUBLIC_GA_ID;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function SiteAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const landingTracked = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (!gaId || isAdmin) return;
    setLoaded(true);
    if (!landingTracked.current) {
      landingTracked.current = true;
      return;
    }
    const query = searchParams.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;
    window.gtag?.('config', gaId, { page_path: pagePath });
  }, [gaId, isAdmin, pathname, searchParams]);

  if (!gaId || !loaded) return null;
  return <GoogleAnalytics gaId={gaId} />;
}
