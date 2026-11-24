'use client';

import React from 'react';
import Link from 'next/link';
import { Photo } from '@/components/photo';

type PageProps = { params: Promise<{ id: string }> };

export default function VisitPage({ params }: PageProps) {
  const { id } = React.use(params);

  return (
    <div className="relative min-h-[calc(100vh-56px)] bg-[#17191a]">
      <div className="grid grid-cols-2 opacity-40">
        <div className="h-[246px]">
          <Photo seed="dokkaebi-breakwater" alt="" />
        </div>
        <div className="h-[246px]">
          <Photo seed="dokkaebi-breakwater-2" alt="" />
        </div>
      </div>
      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-x-4 top-24 rounded-3xl bg-white px-4 py-8 text-center">
        <div className="relative mx-auto h-[89px] w-[89px] overflow-hidden rounded-full border-4 border-[#3e1e8e]">
          <Photo seed="visit-stamp" alt="" />
          <span className="absolute inset-0 flex items-center justify-center bg-[#3e1e8e]/75 px-2 text-[11px] font-bold leading-tight text-white">
            방문 인증
            <br />
            2026.11.20
          </span>
        </div>
        <p className="mt-6 text-base font-bold leading-7">
          방문 인증 완료!
          <br />
          도깨비 방파제에 다녀왔어요.
        </p>
        <Link href={`/places/${id}`} className="mt-8 flex h-12 items-center justify-center rounded-xl border border-[#e8eef2] text-base font-bold">
          닫기
        </Link>
      </div>
    </div>
  );
}
