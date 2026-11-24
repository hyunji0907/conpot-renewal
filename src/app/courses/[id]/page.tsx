'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Photo } from '@/components/photo';

type PageProps = { params: Promise<{ id: string }> };

const TABS = ['전체', '1일차', '2일차'] as const;

const DAY1 = [
  {
    name: '국연수의 집',
    address: '경기 수원시 영통구 57로 67',
    badge: '26.11.20 방문',
    photos: ['yeonsu-gate', 'yeonsu-shutter', 'yeonsu-yard'],
    note: '드라마 속 연수의 집입니다.',
    tips: ['위치 정확해요', '사람 없음', '오전 추천'],
  },
  {
    name: '최웅의 집',
    address: '경기 수원시 영통구 57로 67',
  },
  {
    name: '수원 화성행궁',
    address: '경기 수원시 팔달구 정조로 825',
  },
];

const DAY2 = [
  { name: '행궁동 골목', address: '경기 수원시 팔달구 행궁로' },
  { name: '수원 화성', address: '경기 수원시 팔달구 장안동' },
  { name: '팔달문', address: '경기 수원시 팔달구 정조로' },
];

export default function CourseDetailPage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>('전체');
  const showDay1 = tab === '전체' || tab === '1일차';
  const showDay2 = tab === '2일차';

  return (
    <div className="pb-8">
      <div className="relative h-56 bg-[#d9e2ea]">
        <Photo seed={`course-cover-${id}`} alt="그해우리는 성지순례 코스" />
        <button
          type="button"
          onClick={() => router.back()}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17191a] shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
          aria-label="뒤로"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">1/12</span>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed="sojuhanjan" alt="" />
          </span>
          <div>
            <p className="text-sm font-bold">sojuhanjan</p>
            <p className="text-xs font-bold text-[#8b9399]">리뷰 4개 · 사진 32장</p>
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1 text-sm font-bold text-[#464a4d]">
          <MapPin />
          경기 수원시 · <span className="text-[#6f31f9]">총 6곳</span>
        </p>
        <h1 className="mt-1 text-xl font-bold">그해우리는 성지순례 코스</h1>
        <p className="mt-2 text-sm font-bold text-[#464a4d]">가을에 다녀온 그해우리는 성지순례 코스입니다 :)</p>

        <a
          href="https://www.instagram.com/p/DFEp0000000/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex h-9 items-center gap-1.5 rounded-full bg-[#f5f1ff] px-3 text-sm font-bold text-[#6f31f9]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
            <path d="M10 13a5 5 0 0 0 7.07.07l2.12-2.12a5 5 0 0 0-7.07-7.07L10.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M14 11a5 5 0 0 0-7.07-.07L4.8 13.05a5 5 0 0 0 7.07 7.07L13.5 18.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="truncate">https://www.instagram.com/p/DFEp...</span>
        </a>

        <div className="mt-5 flex gap-4 text-base font-bold">
          {TABS.map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={tab === item ? 'border-b-2 border-[#17191a] pb-1 text-[#17191a]' : 'pb-1 text-[#a4adb2]'}>
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 h-44 bg-[#d9e2ea]">
        <div className="relative h-full">
          <Photo seed="user-course-map" alt="" />
          <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#2f80ed] shadow" />
        </div>
      </div>

      <div className="px-4 pb-20 pt-4">
        {showDay1 ? <DaySection title="1일차" count={DAY1.length} places={DAY1} /> : null}
        {showDay2 ? <DaySection title="2일차" count={DAY2.length} places={DAY2} /> : null}
      </div>
      <div className="fixed bottom-14 left-1/2 z-20 w-full max-w-[360px] -translate-x-1/2 bg-white px-4 py-3">
        <Link href="/login" className="flex h-12 items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white">
          이 코스 저장하기
        </Link>
      </div>
    </div>
  );
}

function DaySection({
  title,
  count,
  places,
}: {
  title: string;
  count: number;
  places: { name: string; address: string; badge?: string; photos?: string[]; note?: string; tips?: string[] }[];
}) {
  return (
    <section>
      <div className="flex items-center justify-between text-sm font-bold">
        <p>
          {title} <span className="text-[#6f31f9]">{count}곳</span>
        </p>
        <p className="text-[#8b9399]">{title === '1일차' ? '총 이동 약 1시간 · 4.2km' : '총 이동 약 40분 · 2.1km'}</p>
      </div>
      <div className="mt-4 flex flex-col gap-5">
        {places.map((place, index) => (
          <article key={place.name} className="flex gap-3">
            <span className="w-4 pt-0.5 text-lg font-bold">{index + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-base font-bold">{place.name}</p>
                {place.badge ? <span className="shrink-0 rounded-md bg-[#22c55e] px-2 py-1 text-[11px] font-bold text-white">{place.badge}</span> : null}
              </div>
              <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
              {place.photos ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {place.photos.map((seed) => (
                    <div key={seed} className="h-20 overflow-hidden rounded-lg bg-[#d9e2ea]">
                      <Photo seed={seed} alt={place.name} />
                    </div>
                  ))}
                </div>
              ) : null}
              {place.note ? <p className="mt-3 text-sm font-bold">{place.note}</p> : null}
              {place.tips ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {place.tips.map((tip, tipIndex) => (
                    <span key={tip} className={`rounded-full px-3 py-1.5 text-xs font-bold ${tipIndex === 0 ? 'bg-[#6f31f9] text-white' : 'border border-[#d7c7ff] text-[#6f31f9]'}`}>
                      {tip}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
