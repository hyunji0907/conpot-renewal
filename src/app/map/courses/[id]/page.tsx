'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

type PageProps = { params: Promise<{ id: string }> };

export default function MapCoursePage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();

  useEffect(() => {
    router.replace(`/courses/${id}`);
  }, [id, router]);

  return <div className="p-4 text-sm font-bold text-[#464a4d]">코스로 이동하는 중...</div>;
}
