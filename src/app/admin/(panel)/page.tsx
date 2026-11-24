'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Catalog } from '@/lib/catalog';

export default function AdminPlacesPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('목록을 불러오지 못했습니다.');
        setCatalog((await response.json()) as Catalog);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '목록을 불러오지 못했습니다.'));
  }, []);

  const places = useMemo(() => {
    const keyword = query.trim();
    if (!catalog) return [];
    return catalog.places.filter((place) => {
      if (!keyword) return true;
      const region = catalog.regions.find((item) => item.id === place.regionId)?.label ?? '';
      const titles = place.contentIds.map((id) => catalog.contents.find((content) => content.id === id)?.title ?? '').join(' ');
      return [place.name, place.address, region, titles].join(' ').includes(keyword);
    });
  }, [catalog, query]);

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">장소</h1>
          <p className="mt-1 text-sm font-bold text-[#757b80]">이름, 주소, 좌표, 공식 사진, 영상 링크를 관리합니다. 코스는 앱의 코스 편집에서 만듭니다.</p>
        </div>
        <Link href="/admin/places/new" className="flex h-10 items-center rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white">
          장소 추가
        </Link>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="이름, 지역, 작품 검색"
        className="mt-4 h-11 w-full rounded-xl border border-[#e8eef2] bg-white px-3 text-sm font-bold outline-none"
      />
      {error ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{error}</p> : null}
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#e8eef2] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e8eef2] text-xs font-bold text-[#757b80]">
            <tr>
              <th className="px-4 py-3 font-bold">장소</th>
              <th className="px-4 py-3 font-bold">지역</th>
              <th className="px-4 py-3 font-bold">작품</th>
              <th className="px-4 py-3 font-bold">상태</th>
            </tr>
          </thead>
          <tbody>
            {places.map((place) => {
              const region = catalog?.regions.find((item) => item.id === place.regionId)?.label ?? '';
              const title = catalog?.contents.find((item) => item.id === place.featuredContentId)?.title ?? '';
              return (
                <tr key={place.id} className="border-b border-[#e8eef2] last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/admin/places/${place.id}`} className="font-bold">
                      {place.name}
                    </Link>
                    <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">{region}</td>
                  <td className="px-4 py-3 font-bold">{title}</td>
                  <td className="px-4 py-3 font-bold">{place.status === 'closed' ? '폐업' : '운영'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {catalog && places.length === 0 ? <p className="px-4 py-8 text-center text-sm font-bold text-[#8b9399]">해당하는 장소가 없습니다.</p> : null}
      </div>
    </div>
  );
}
