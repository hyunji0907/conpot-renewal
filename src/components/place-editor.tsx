'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { TRANSIT_KINDS, emptyPlace, type Catalog, type Place, type PlaceTransit } from '@/lib/catalog';

const field = 'mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none';

export function PlaceEditor({ placeId }: { placeId: string }) {
  const router = useRouter();
  const creating = placeId === 'new';
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [place, setPlace] = useState<Place | null>(creating ? emptyPlace() : null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
        const next = (await response.json()) as Catalog;
        setCatalog(next);
        if (!creating) setPlace(next.places.find((item) => item.id === placeId) ?? null);
        setReady(true);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.'));
  }, [creating, placeId]);

  if (error && !ready) return <p className="text-sm font-bold text-[#d92d20]">{error}</p>;
  if (!ready || !place || !catalog) {
    if (ready && !place) return <p className="text-sm font-bold">장소를 찾지 못했습니다.</p>;
    return <p className="text-sm font-bold text-[#757b80]">불러오는 중...</p>;
  }

  const patch = (partial: Partial<Place>) => setPlace({ ...place, ...partial });

  const save = async () => {
    setPending(true);
    setError('');
    const response = await fetch('/api/admin/places', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(place),
    });
    const body = (await response.json().catch(() => null)) as (Place & { error?: string }) | null;
    setPending(false);
    if (!response.ok) {
      setError(body?.error ?? '저장에 실패했습니다.');
      return;
    }
    router.replace('/admin');
    router.refresh();
  };

  const remove = async () => {
    if (!place.id || !window.confirm(`${place.name}을 삭제할까요?`)) return;
    const response = await fetch(`/api/admin/places?id=${encodeURIComponent(place.id)}`, { method: 'DELETE' });
    if (!response.ok) {
      setError('삭제에 실패했습니다.');
      return;
    }
    router.replace('/admin');
    router.refresh();
  };

  return (
    <div className="pb-16">
      <Link href="/admin" className="text-sm font-bold text-[#757b80]">
        ← 장소 목록
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{creating ? '장소 추가' : place.name}</h1>
      <div className="mt-4 grid gap-4 rounded-2xl bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            이름
            <input className={field} value={place.name} onChange={(event) => patch({ name: event.target.value })} />
          </label>
          <label className="text-sm font-bold">
            현지어 이름
            <input className={field} value={place.nameLocal} onChange={(event) => patch({ nameLocal: event.target.value })} />
          </label>
        </div>
        <label className="text-sm font-bold">
          주소
          <input className={field} value={place.address} onChange={(event) => patch({ address: event.target.value })} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-bold">
            지역
            <select className={field} value={place.regionId} onChange={(event) => patch({ regionId: event.target.value })}>
              <option value="">선택</option>
              {catalog.regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold">
            위도
            <input className={field} inputMode="decimal" value={place.lat ?? ''} onChange={(event) => patch({ lat: numberOrNull(event.target.value) })} />
          </label>
          <label className="text-sm font-bold">
            경도
            <input className={field} inputMode="decimal" value={place.lng ?? ''} onChange={(event) => patch({ lng: numberOrNull(event.target.value) })} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            구글 장소 id
            <input className={field} value={place.googlePlaceId} onChange={(event) => patch({ googlePlaceId: event.target.value })} />
          </label>
          <label className="text-sm font-bold">
            상태
            <select className={field} value={place.status} onChange={(event) => patch({ status: event.target.value as Place['status'] })}>
              <option value="active">운영</option>
              <option value="closed">폐업</option>
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            길안내 기준 장소
            <input className={field} value={place.nearbyName} onChange={(event) => patch({ nearbyName: event.target.value })} placeholder="북촌한옥마을" />
          </label>
          <label className="text-sm font-bold">
            기준 장소까지 거리(m)
            <input className={field} inputMode="numeric" value={place.nearbyDistanceM ?? ''} onChange={(event) => patch({ nearbyDistanceM: numberOrNull(event.target.value) })} />
          </label>
        </div>
        <label className="text-sm font-bold">
          해시태그
          <input className={field} value={place.hashtags.join(', ')} onChange={(event) => patch({ hashtags: splitList(event.target.value) })} placeholder="강릉여행, 도깨비" />
        </label>
        <fieldset>
          <legend className="text-sm font-bold">연결된 작품</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {catalog.contents.map((content) => {
              const checked = place.contentIds.includes(content.id);
              return (
                <label key={content.id} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${checked ? 'border-[#6f31f9] text-[#6f31f9]' : 'border-[#e8eef2]'}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const contentIds = checked ? place.contentIds.filter((id) => id !== content.id) : [...place.contentIds, content.id];
                      patch({ contentIds, featuredContentId: contentIds.includes(place.featuredContentId ?? '') ? place.featuredContentId : contentIds[0] ?? null });
                    }}
                  />
                  {content.title}
                  {content.year ? `(${content.year})` : ''}
                </label>
              );
            })}
          </div>
        </fieldset>
        <label className="text-sm font-bold">
          대표 작품
          <select className={field} value={place.featuredContentId ?? ''} onChange={(event) => patch({ featuredContentId: event.target.value || null })}>
            <option value="">없음</option>
            {catalog.contents
              .filter((content) => place.contentIds.includes(content.id))
              .map((content) => (
                <option key={content.id} value={content.id}>
                  {content.title}
                </option>
              ))}
          </select>
        </label>
      </div>

      <Section title="공식 사진" action="사진 추가" onAction={() => patch({ photos: [...place.photos, { url: '' }] })}>
        {place.photos.map((photo, index) => (
          <div key={index} className="flex items-center gap-3">
            {photo.url ? <img src={photo.url} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <span className="h-14 w-14 rounded-lg bg-[#e8eef2]" />}
            <input className={field + ' mt-0'} value={photo.url} onChange={(event) => patch({ photos: replace(place.photos, index, { url: event.target.value }) })} placeholder="이미지 주소" />
            <button type="button" className="text-sm font-bold text-[#8b9399]" onClick={() => patch({ photos: place.photos.filter((_, item) => item !== index) })}>
              삭제
            </button>
          </div>
        ))}
      </Section>

      <Section title="교통" action="교통 추가" onAction={() => patch({ transit: [...place.transit, { kind: 'subway', name: '', distanceM: null }] })}>
        {place.transit.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[140px_1fr_120px_auto]">
            <select className={field + ' mt-0'} value={item.kind} onChange={(event) => patch({ transit: replace(place.transit, index, { ...item, kind: event.target.value as PlaceTransit['kind'] }) })}>
              {TRANSIT_KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
            <input className={field + ' mt-0'} value={item.name} placeholder="이름" onChange={(event) => patch({ transit: replace(place.transit, index, { ...item, name: event.target.value }) })} />
            <input className={field + ' mt-0'} inputMode="numeric" value={item.distanceM ?? ''} placeholder="거리(m)" onChange={(event) => patch({ transit: replace(place.transit, index, { ...item, distanceM: numberOrNull(event.target.value) }) })} />
            <button type="button" className="text-sm font-bold text-[#8b9399]" onClick={() => patch({ transit: place.transit.filter((_, itemIndex) => itemIndex !== index) })}>
              삭제
            </button>
          </div>
        ))}
      </Section>

      <Section title="관련 영상" action="영상 추가" onAction={() => patch({ videos: [...place.videos, { label: '', url: '', thumbnail: '' }] })}>
        {place.videos.map((video, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input className={field + ' mt-0'} value={video.label} placeholder="라벨" onChange={(event) => patch({ videos: replace(place.videos, index, { ...video, label: event.target.value }) })} />
            <input className={field + ' mt-0'} value={video.url} placeholder="영상 주소" onChange={(event) => patch({ videos: replace(place.videos, index, { ...video, url: event.target.value }) })} />
            <button type="button" className="text-sm font-bold text-[#8b9399]" onClick={() => patch({ videos: place.videos.filter((_, item) => item !== index) })}>
              삭제
            </button>
          </div>
        ))}
      </Section>

      {error ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{error}</p> : null}
      <div className="mt-4 flex items-center justify-between">
        {creating ? <span /> : <button type="button" onClick={remove} className="text-sm font-bold text-[#d92d20]">장소 삭제</button>}
        <button type="button" disabled={pending} onClick={save} className="flex h-11 items-center rounded-xl bg-[#6f31f9] px-5 text-sm font-bold text-white disabled:opacity-60">
          {pending ? '저장 중...' : '저장'}
        </button>
      </div>
    </div>
  );
}

function Section({ title, action, onAction, children }: { title: string; action: string; onAction: () => void; children: React.ReactNode }) {
  return (
    <section className="mt-4 rounded-2xl bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">{title}</h2>
        <button type="button" onClick={onAction} className="text-sm font-bold text-[#6f31f9]">
          {action}
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function replace<T>(items: T[], index: number, next: T) {
  return items.map((item, itemIndex) => (itemIndex === index ? next : item));
}

function splitList(value: string) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function numberOrNull(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
}
