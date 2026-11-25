'use client';

import { useEffect, useRef, useState } from 'react';
import type { HomeContent, HomeMagazineCard } from '@/lib/catalog';

const emptyHome = (): HomeContent => ({ heroPhotos: [], magazineProfileUrl: '', magazineCards: [] });

export default function AdminHomePage() {
  const [home, setHome] = useState<HomeContent>(emptyHome());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const heroRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
        const catalog = (await response.json()) as { home?: HomeContent };
        setHome({ ...emptyHome(), ...catalog.home, magazineCards: catalog.home?.magazineCards ?? [] });
        setReady(true);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.'));
  }, []);

  const addHero = (urls: string[]) => setHome((current) => ({ ...current, heroPhotos: [...current.heroPhotos, ...urls] }));
  const addCards = (urls: string[]) =>
    setHome((current) => ({ ...current, magazineCards: [...current.magazineCards, ...urls.map((image) => ({ image, url: '' }))] }));

  const readFiles = (files: File[], onDone: (urls: string[]) => void) => {
    Promise.all(files.map((file) => readPhoto(file)))
      .then(onDone)
      .catch(() => setError('사진을 읽지 못했습니다.'));
  };

  const save = async () => {
    setPending(true);
    setSaved(false);
    setError('');
    const response = await fetch('/api/admin/home', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(home),
    });
    const body = (await response.json().catch(() => null)) as (HomeContent & { error?: string }) | null;
    setPending(false);
    if (!response.ok || !body || body.error) {
      setError(body?.error ?? '저장에 실패했습니다.');
      return;
    }
    setHome(body);
    setSaved(true);
  };

  if (!ready && !error) return <p className="text-sm font-bold text-[#757b80]">불러오는 중...</p>;

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">홈</h1>
          <p className="mt-1 text-sm font-bold text-[#757b80]">히어로 사진과 매거진 카드, 인스타그램 계정 주소를 바꿉니다.</p>
        </div>
        <button type="button" disabled={pending} onClick={save} className="flex h-10 items-center rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white disabled:opacity-60">
          {pending ? '저장 중...' : saved ? '저장됨' : '저장'}
        </button>
      </div>
      {error ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{error}</p> : null}

      <section className="mt-4 rounded-2xl bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">히어로 사진</h2>
            <p className="mt-1 text-xs font-bold text-[#8b9399]">올린 순서대로 홈 상단에서 바뀝니다.</p>
          </div>
          <button type="button" onClick={() => heroRef.current?.click()} className="text-sm font-bold text-[#6f31f9]">
            파일 업로드
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {home.heroPhotos.map((photo, index) => (
            <div key={`${index}-${photo.slice(0, 24)}`} className="flex items-center gap-3">
              <img src={photo} alt="" className="h-16 w-28 rounded-lg object-cover" />
              <p className="min-w-0 flex-1 text-sm font-bold text-[#757b80]">{index + 1}번째</p>
              <button type="button" disabled={index === 0} onClick={() => setHome({ ...home, heroPhotos: move(home.heroPhotos, index, -1) })} className="text-sm font-bold text-[#757b80] disabled:opacity-40">
                위
              </button>
              <button type="button" disabled={index === home.heroPhotos.length - 1} onClick={() => setHome({ ...home, heroPhotos: move(home.heroPhotos, index, 1) })} className="text-sm font-bold text-[#757b80] disabled:opacity-40">
                아래
              </button>
              <button type="button" onClick={() => setHome({ ...home, heroPhotos: home.heroPhotos.filter((_, item) => item !== index) })} className="text-sm font-bold text-[#8b9399]">
                삭제
              </button>
            </div>
          ))}
          {home.heroPhotos.length === 0 ? <p className="text-sm font-bold text-[#8b9399]">아직 올린 사진이 없어요. 비어 있으면 홈에는 기본 사진이 나옵니다.</p> : null}
        </div>
        <input
          ref={heroRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = '';
            if (files.length) readFiles(files, addHero);
          }}
        />
      </section>

      <section className="mt-4 rounded-2xl bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">콘팟 매거진</h2>
            <p className="mt-1 text-xs font-bold text-[#8b9399]">카드는 게시글로, 매거진 더보기는 인스타그램 계정으로 이동합니다.</p>
          </div>
          <button type="button" onClick={() => cardRef.current?.click()} className="text-sm font-bold text-[#6f31f9]">
            카드 추가
          </button>
        </div>
        <label className="mt-4 block text-sm font-bold">
          인스타그램 계정 주소
          <input
            value={home.magazineProfileUrl}
            onChange={(event) => setHome({ ...home, magazineProfileUrl: event.target.value })}
            placeholder="https://www.instagram.com/계정"
            className="mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none"
          />
        </label>
        <div className="mt-4 flex flex-col gap-3">
          {home.magazineCards.map((card, index) => (
            <div key={`${index}-${card.image.slice(0, 24)}`} className="flex items-center gap-3">
              <img src={card.image} alt="" className="h-20 w-16 rounded-lg object-cover" />
              <input
                value={card.url}
                onChange={(event) => setHome({ ...home, magazineCards: replaceCard(home.magazineCards, index, { ...card, url: event.target.value }) })}
                placeholder="게시글 주소"
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none"
              />
              <button type="button" disabled={index === 0} onClick={() => setHome({ ...home, magazineCards: move(home.magazineCards, index, -1) })} className="text-sm font-bold text-[#757b80] disabled:opacity-40">
                위
              </button>
              <button type="button" disabled={index === home.magazineCards.length - 1} onClick={() => setHome({ ...home, magazineCards: move(home.magazineCards, index, 1) })} className="text-sm font-bold text-[#757b80] disabled:opacity-40">
                아래
              </button>
              <button type="button" onClick={() => setHome({ ...home, magazineCards: home.magazineCards.filter((_, item) => item !== index) })} className="text-sm font-bold text-[#8b9399]">
                삭제
              </button>
            </div>
          ))}
          {home.magazineCards.length === 0 ? <p className="text-sm font-bold text-[#8b9399]">아직 카드가 없어요. 비어 있으면 홈에는 기본 사진이 나옵니다.</p> : null}
        </div>
        <input
          ref={cardRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = '';
            if (files.length) readFiles(files, addCards);
          }}
        />
      </section>
    </div>
  );
}

function move<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

function replaceCard(cards: HomeMagazineCard[], index: number, card: HomeMagazineCard) {
  return cards.map((item, itemIndex) => (itemIndex === index ? card : item));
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
