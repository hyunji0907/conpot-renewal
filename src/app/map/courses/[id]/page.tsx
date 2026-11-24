'use client';

import React from 'react';
import Link from 'next/link';
import { Photo, ProgressRate } from '@/components/photo';

type PageProps = { params: Promise<{ id: string }> };

export default function MapCoursePage({ params }: PageProps) {
  const { id } = React.use(params);

  return (
    <div>
      <div className="relative h-[420px] bg-[#d9e2ea]">
        <Photo seed={`course-map-${id}`} alt="" className="absolute inset-0" />
        <p className="absolute left-4 top-16 rounded-lg bg-white/90 px-2 py-1 text-sm font-bold shadow-sm">1 샤또 프롱트낙 호텔</p>
        <p className="absolute left-24 top-32 rounded-lg bg-white/90 px-2 py-1 text-sm font-bold shadow-sm">2 도깨비 분수</p>
        <p className="absolute bottom-16 right-4 rounded-lg bg-white/90 px-2 py-1 text-sm font-bold shadow-sm">3 쁘띠 셩쁠랑 거리</p>
      </div>
      <section className="px-4 pt-4">
        <h1 className="text-lg font-bold">사용자가 만든 코스</h1>
        <p className="mt-2 flex items-center gap-2 text-sm font-bold">
          <span className="h-9 w-9 overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed="sojuhanjan" alt="" />
          </span>
          sojuhanjan · 리뷰 473개 · 사진 722장
        </p>
        <Link href={`/courses/${id}`} className="mt-4 block text-base font-bold">
          퀘벡 도깨비 촬영지 투어
        </Link>
        <p className="text-sm font-bold">캐나다 퀘벡 · 총 6곳</p>
        <div className="mt-2">
          <ProgressRate />
        </div>
      </section>
    </div>
  );
}
