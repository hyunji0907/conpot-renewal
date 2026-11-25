'use client';

import { useEffect, useRef, useState } from 'react';
import type { Catalog } from '@/lib/catalog';
import { GENERAL_PLACES_EVENT, withGeneralPlaces } from '@/lib/general-places';

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState('');
  const baseRef = useRef<Catalog | null>(null);

  useEffect(() => {
    let current = true;
    const publish = (base: Catalog) => {
      baseRef.current = base;
      setCatalog(withGeneralPlaces(base));
    };
    const load = () => {
      fetch('/api/catalog', { cache: 'no-store' })
        .then((response) => {
          if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
          return response.json() as Promise<Catalog>;
        })
        .then((next) => {
          if (current) publish(next);
        })
        .catch((reason: unknown) => {
          if (current) setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.');
        });
    };
    const refreshGeneral = () => {
      if (baseRef.current) setCatalog(withGeneralPlaces(baseRef.current));
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    load();
    window.addEventListener('focus', load);
    window.addEventListener(GENERAL_PLACES_EVENT, refreshGeneral);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      current = false;
      window.removeEventListener('focus', load);
      window.removeEventListener(GENERAL_PLACES_EVENT, refreshGeneral);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return { catalog, error };
}
