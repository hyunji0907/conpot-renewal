'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { PlayIcon } from '@/components/photo';
import { ReorderHandle, reorderList, useReorderDrag } from '@/components/reorder-handle';
import { TRANSIT_KINDS, emptyPlace, type Catalog, type Place, type PlaceTransit } from '@/lib/catalog';
import { clearVisit, markVisit, subscribeCourses, visitFor } from '@/lib/course-store';

const field = 'mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none';
const DRAFT_KEY = 'conpot.admin-google-place';

export function rememberGooglePlace(draft: Pick<Place, 'name' | 'address' | 'lat' | 'lng' | 'googlePlaceId'>) {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function PlaceEditor({ placeId }: { placeId: string }) {
  const router = useRouter();
  const creating = placeId === 'new';
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [place, setPlace] = useState<Place | null>(creating ? emptyPlace() : null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoTimers = useRef<number[]>([]);
  const photoDrag = useReorderDrag((from, to) => {
    setPlace((current) => (current ? { ...current, photos: reorderList(current.photos, from, to) } : current));
  });

  useEffect(() => {
    if (!creating) return;
    const raw = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as Partial<Place>;
      setPlace({ ...emptyPlace(), ...draft, id: '' });
    } catch {
      // 잘못된 초안은 빈 등록 화면으로 둡니다.
    }
  }, [creating]);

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

  useEffect(() => {
    if (!place?.id) {
      setVisitDate(null);
      return;
    }
    const load = () => setVisitDate(visitFor(place.id)?.date ?? null);
    load();
    return subscribeCourses(load);
  }, [place?.id]);

  useEffect(() => {
    if (!ready || !place) return;
    place.videos.forEach((video, index) => {
      const url = video.url.trim();
      if (!url || (video.label && video.thumbnail)) return;
      loadVideo(url).then((meta) => {
        if (!meta) return;
        setPlace((current) => {
          if (!current) return current;
          const item = current.videos[index];
          if (!item || item.url.trim() !== url) return current;
          const videos = current.videos.slice();
          videos[index] = { ...item, label: meta.title, thumbnail: meta.thumbnail };
          return { ...current, videos };
        });
      });
    });
  }, [ready, place?.id]);

  if (error && !ready) return <p className="text-sm font-bold text-[#d92d20]">{error}</p>;
  if (!ready || !place || !catalog) {
    if (ready && !place) return <p className="text-sm font-bold">장소를 찾지 못했습니다.</p>;
    return <p className="text-sm font-bold text-[#757b80]">불러오는 중...</p>;
  }

  const patch = (partial: Partial<Place>) => setPlace({ ...place, ...partial });
  const fillVideo = (index: number, url: string) => {
    const trimmed = url.trim();
    setPlace((current) => {
      if (!current) return current;
      const item = current.videos[index];
      if (!item) return current;
      return { ...current, videos: replace(current.videos, index, { ...item, url: trimmed }) };
    });
    if (!/^https?:\/\//i.test(trimmed)) return;
    loadVideo(trimmed).then((meta) => {
      if (!meta) {
        setError('영상 정보를 가져오지 못했습니다.');
        return;
      }
      setError('');
      setPlace((current) => {
        if (!current) return current;
        const item = current.videos[index];
        if (!item || item.url.trim() !== trimmed) return current;
        return { ...current, videos: replace(current.videos, index, { ...item, label: meta.title, thumbnail: meta.thumbnail }) };
      });
    });
  };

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

      <section className="mt-4 rounded-2xl bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">공식 사진</h2>
            <p className="mt-1 text-xs font-bold text-[#8b9399]">위 사진은 왼쪽, 아래 사진은 오른쪽에 보입니다.</p>
          </div>
          <div className="flex gap-3">
            <button type="button" disabled={place.photos.length >= 2} onClick={() => photoRef.current?.click()} className="text-sm font-bold text-[#6f31f9] disabled:text-[#c5c9cc]">
              파일 업로드
            </button>
            <button type="button" disabled={place.photos.length >= 2} onClick={() => patch({ photos: [...place.photos, { url: '' }] })} className="text-sm font-bold text-[#6f31f9] disabled:text-[#c5c9cc]">
              링크 추가
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {place.photos.map((photo, index) => (
            <div key={index} {...photoDrag.rowProps(index)} className={`flex items-center gap-3 rounded-xl ${photoDrag.over === index ? 'bg-[#f4f0ff]' : ''}`}>
              {photo.url ? <img src={photo.url} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <span className="h-14 w-14 rounded-lg bg-[#e8eef2]" />}
              {photo.url.startsWith('data:') ? (
                <p className="min-w-0 flex-1 truncate text-sm font-bold text-[#757b80]">업로드한 사진</p>
              ) : (
                <input className={field + ' mt-0'} value={photo.url} onChange={(event) => patch({ photos: replace(place.photos, index, { url: event.target.value }) })} placeholder="이미지 주소" />
              )}
              <ReorderHandle {...photoDrag.handleProps(index)} />
              <button type="button" className="text-sm font-bold text-[#8b9399]" onClick={() => patch({ photos: place.photos.filter((_, item) => item !== index) })}>
                삭제
              </button>
            </div>
          ))}
        </div>
        <input
          ref={photoRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const picked = [...(event.target.files ?? [])];
            event.target.value = '';
            const files = picked.slice(0, Math.max(0, 2 - place.photos.length));
            if (!files.length) {
              if (picked.length) setError('사진은 2장까지 올릴 수 있습니다.');
              return;
            }
            if (files.length < picked.length) setError('사진은 2장까지 올릴 수 있습니다.');
            Promise.all(files.map((file) => readPhoto(file)))
              .then((urls) => setPlace((current) => (current ? { ...current, photos: [...current.photos, ...urls.map((url) => ({ url }))].slice(0, 2) } : current)))
              .catch(() => setError('사진을 읽지 못했습니다.'));
          }}
        />
      </section>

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
          <div key={index} className="flex items-center gap-3">
            <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[#e8eef2]">
              {video.thumbnail ? <img src={video.thumbnail} alt="" className="h-full w-full object-cover" /> : null}
              <PlayIcon />
            </div>
            <div className="grid min-w-0 flex-1 gap-2">
              <input
                className={field + ' mt-0'}
                value={video.url}
                placeholder="영상 주소"
                onChange={(event) => {
                  const url = event.target.value;
                  patch({ videos: replace(place.videos, index, { ...video, url }) });
                  window.clearTimeout(videoTimers.current[index]);
                  videoTimers.current[index] = window.setTimeout(() => fillVideo(index, url), 500);
                }}
                onBlur={(event) => {
                  window.clearTimeout(videoTimers.current[index]);
                  fillVideo(index, event.target.value);
                }}
              />
              <p className="truncate text-sm font-bold text-[#464a4d]">{video.label || '주소를 넣으면 제목을 가져옵니다.'}</p>
            </div>
            <button type="button" className="text-sm font-bold text-[#8b9399]" onClick={() => patch({ videos: place.videos.filter((_, item) => item !== index) })}>
              삭제
            </button>
          </div>
        ))}
      </Section>

      {place.id ? (
        <section className="mt-4 rounded-2xl bg-white p-5">
          <h2 className="text-base font-bold">방문 인증</h2>
          <p className="mt-1 text-xs font-bold leading-5 text-[#8b9399]">이 브라우저의 방문 기록만 바꿉니다. 거리 확인 없이 인증하거나 해제할 수 있어요.</p>
          <p className="mt-3 text-sm font-bold">{visitDate ? `${visitDate}에 인증됨` : '아직 인증되지 않았어요.'}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={Boolean(visitDate)}
              onClick={() => markVisit(place.id)}
              className="flex h-10 items-center rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white disabled:opacity-40"
            >
              인증하기
            </button>
            <button
              type="button"
              disabled={!visitDate}
              onClick={() => clearVisit(place.id)}
              className="flex h-10 items-center rounded-xl border border-[#e8eef2] px-4 text-sm font-bold disabled:opacity-40"
            >
              인증 해제
            </button>
          </div>
        </section>
      ) : null}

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

function loadVideo(url: string) {
  return fetch(`/api/places/video?url=${encodeURIComponent(url)}`)
    .then(async (response) => {
      if (!response.ok) return null;
      const body = (await response.json()) as { title?: string; thumbnail?: string };
      if (!body.title || !body.thumbnail) return null;
      return { title: body.title, thumbnail: body.thumbnail };
    })
    .catch(() => null);
}

function replace<T>(items: T[], index: number, next: T) {
  return items.map((item, itemIndex) => (itemIndex === index ? next : item));
}

function splitList(value: string) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 800 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('canvas'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    image.src = url;
  });
}

function numberOrNull(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
}
