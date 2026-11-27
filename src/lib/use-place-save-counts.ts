'use client';

import { useEffect, useState } from 'react';
import { loadPlaceSaveCounts } from '@/lib/course-store';
import { placeSaveCounts, subscribePlaceSaveCounts } from '@/lib/place-save-counts';

export function usePlaceSaveCounts() {
  const [counts, setCounts] = useState(placeSaveCounts);

  useEffect(() => {
    const sync = () => setCounts(placeSaveCounts());
    sync();
    return subscribePlaceSaveCounts(sync);
  }, []);

  useEffect(() => {
    void loadPlaceSaveCounts();
  }, []);

  return counts;
}
