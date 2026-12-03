'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { rememberGooglePlace } from '@/components/place-editor';
import type { Catalog } from '@/lib/catalog';
import { matchesQuery } from '@/lib/catalog-view';

type GooglePlace = { placeId: string; name: string; address: string };

export default function AdminPlacesPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [googlePlaces, setGooglePlaces] = useState<GooglePlace[]>([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('목록을 불러오지 못했습니다.');
        setCatalog((await response.json()) as Catalog);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '목록을 불러오지 못했습니다.'));
  }, []);

  const keyword = query.trim();
  const places = useMemo(() => {
    if (!catalog) return [];
    return catalog.places.filter((place) => {
      if (!keyword) return true;
      const region = catalog.regions.find((item) => item.id === place.regionId)?.label ?? '';
      const titles = place.contentIds.map((id) => catalog.contents.find((content) => content.id === id)?.title ?? '').join(' ');
      return matchesQuery([place.name, place.address, region, titles].join(' '), keyword);
    });
  }, [catalog, keyword]);
  const knownGoogleIds = new Set((catalog?.places ?? []).map((place) => place.googlePlaceId).filter(Boolean));
  const googleResults = keyword ? googlePlaces.filter((place) => !knownGoogleIds.has(place.placeId)) : [];

  useEffect(() => {
    if (!keyword) {
      setGooglePlaces([]);
      setSearchError('');
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      fetch(`/api/places/search?q=${encodeURIComponent(keyword)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { places: [], error: 'places-failed' }))
        .then((body: { places?: GooglePlace[]; error?: string }) => {
          if (controller.signal.aborted) return;
          setGooglePlaces(body.places ?? []);
          setSearchError(body.error === 'places-denied' ? '구글 장소 검색이 거절되었습니다. 서버 키에 Places API (New)가 허용돼 있는지 확인해 주세요.' : '');
        })
        .catch(() => {
          if (!controller.signal.aborted) setGooglePlaces([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [keyword]);

  const addGooglePlace = async (hit: GooglePlace) => {
    setAddingId(hit.placeId);
    setError('');
    const response = await fetch(`/api/places/google?placeId=${encodeURIComponent(hit.placeId)}`);
    const body = (await response.json().catch(() => null)) as { id?: string; name?: string; address?: string; lat?: number; lng?: number; error?: string } | null;
    setAddingId(null);
    if (!response.ok || !body?.id || !body.name || body.lat == null || body.lng == null) {
      setError(body?.error ?? '장소 정보를 가져오지 못했습니다.');
      return;
    }
    rememberGooglePlace({
      name: body.name,
      address: body.address ?? hit.address,
      lat: body.lat,
      lng: body.lng,
      googlePlaceId: body.id,
    });
    router.push('/admin/places/new');
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">장소</h1>
          <p className="mt-1 text-sm font-bold text-[#757b80]">이름, 주소, 좌표, 공식 사진, 영상 링크를 관리합니다. 코스는 코스 메뉴에서 장소를 묶어 만듭니다.</p>
        </div>
        <Link href="/admin/places/new" className="flex h-10 items-center rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white">
          장소 추가
        </Link>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="이름, 지역, 작품, 일반 장소 검색"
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
      {keyword ? (
        <section className="mt-4 rounded-2xl border border-[#e8eef2] bg-white p-4">
          <h2 className="text-sm font-bold">일반 장소</h2>
          <p className="mt-1 text-xs font-bold text-[#8b9399]">구글 지도에서 찾은 장소입니다. 추가하면 이름, 주소, 좌표가 채워진 등록 화면으로 이동합니다.</p>
          {searchError ? <p className="mt-3 text-sm font-bold text-[#d92d20]">{searchError}</p> : null}
          {googleResults.length ? (
            <div className="mt-3 flex flex-col">
              {googleResults.map((place) => (
                <div key={place.placeId} className="flex items-center gap-3 border-t border-[#e8eef2] py-3 first:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{place.name}</p>
                    <p className="text-xs font-bold text-[#8b9399]">{place.address}</p>
                  </div>
                  <button type="button" disabled={addingId !== null} onClick={() => addGooglePlace(place)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                    {addingId === place.placeId ? <span className="inline-block h-4 w-8 rounded bg-[#e4e7ea]" aria-hidden="true" /> : '추가'}
                  </button>
                </div>
              ))}
            </div>
          ) : searching ? (
            <div className="mt-3 h-16 rounded-xl bg-[#e4e7ea]" aria-hidden="true" />
          ) : (
            <p className="mt-3 text-sm font-bold text-[#8b9399]">{searchError ? null : '해당하는 일반 장소가 없습니다.'}</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
