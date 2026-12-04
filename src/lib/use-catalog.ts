'use client';

import { useEffect, useState } from 'react';
import type { Catalog } from '@/lib/catalog';
import { GENERAL_PLACES_EVENT, withGeneralPlaces } from '@/lib/general-places';

let baseCatalog: Catalog | null = null;
let inflight: Promise<Catalog> | null = null;

function loadBase() {
  if (baseCatalog) return Promise.resolve(baseCatalog);
  if (!inflight) {
    inflight = fetch('/api/catalog')
      .then((response) => {
        if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
        return response.json() as Promise<Catalog>;
      })
      .then((catalog) => {
        baseCatalog = catalog;
        return catalog;
      })
      .catch((error: unknown) => {
        inflight = null;
        throw error;
      });
  }
  return inflight;
}

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    const apply = (base: Catalog) => setCatalog(withGeneralPlaces(base));
    loadBase()
      .then((base) => {
        if (current) apply(base);
      })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.');
      });
    const refreshGeneral = () => {
      if (baseCatalog) apply(baseCatalog);
    };
    window.addEventListener(GENERAL_PLACES_EVENT, refreshGeneral);
    return () => {
      current = false;
      window.removeEventListener(GENERAL_PLACES_EVENT, refreshGeneral);
    };
  }, []);

  return { catalog, error };
}
