'use client';

import { useEffect, useState } from 'react';
import { courseSaveCounts, subscribeCourseSaveCounts } from '@/lib/course-save-counts';
import { loadCourseSaveCounts } from '@/lib/course-store';

export function useCourseSaveCounts() {
  const [counts, setCounts] = useState(courseSaveCounts);

  useEffect(() => {
    const sync = () => setCounts(courseSaveCounts());
    sync();
    return subscribeCourseSaveCounts(sync);
  }, []);

  useEffect(() => {
    void loadCourseSaveCounts();
  }, []);

  return counts;
}
