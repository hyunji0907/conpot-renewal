'use client';

import { useEffect, useState } from 'react';
import type { Catalog } from '@/lib/catalog';

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    const load = () => {
      fetch('/api/catalog', { cache: 'no-store' })
        .then((response) => {
          if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
          return response.json() as Promise<Catalog>;
        })
        .then((next) => {
          if (current) setCatalog(next);
        })
        .catch((reason: unknown) => {
          if (current) setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.');
        });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    load();
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      current = false;
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return { catalog, error };
}
