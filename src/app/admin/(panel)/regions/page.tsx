'use client';

import { useEffect, useState } from 'react';
import type { Catalog, Region } from '@/lib/catalog';

const field = 'mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none';
const blank = (): Region => ({ id: '', country: '', name: '', label: '' });

export default function AdminRegionsPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [draft, setDraft] = useState<Region>(blank());
  const [error, setError] = useState('');

  const load = () => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('지역을 불러오지 못했습니다.');
        setCatalog((await response.json()) as Catalog);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '지역을 불러오지 못했습니다.'));
  };

  useEffect(load, []);

  const save = async () => {
    setError('');
    const response = await fetch('/api/admin/regions', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(body?.error ?? '저장에 실패했습니다.');
      return;
    }
    setDraft(blank());
    load();
  };

  const remove = async (id: string) => {
    const response = await fetch(`/api/admin/regions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(body?.error ?? '삭제에 실패했습니다.');
      return;
    }
    if (draft.id === id) setDraft(blank());
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">지역</h1>
      <p className="mt-1 text-sm font-bold text-[#757b80]">장소 카드와 국가·지역 필터에 쓰는 표시명입니다.</p>
      <div className="mt-4 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-4">
        <label className="text-sm font-bold">
          국가
          <input className={field} value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value })} />
        </label>
        <label className="text-sm font-bold">
          지역명
          <input className={field} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        </label>
        <label className="text-sm font-bold">
          표시명
          <input className={field} value={draft.label} placeholder="비우면 국가와 지역명을 붙입니다" onChange={(event) => setDraft({ ...draft, label: event.target.value })} />
        </label>
        <div className="flex items-end">
          <button type="button" onClick={save} className="h-10 rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white">
            {draft.id ? '수정 저장' : '지역 추가'}
          </button>
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-bold text-[#d92d20]">{error}</p> : null}
      <ul className="mt-4 overflow-hidden rounded-2xl border border-[#e8eef2] bg-white">
        {catalog?.regions.map((region) => (
          <li key={region.id} className="flex items-center justify-between border-b border-[#e8eef2] px-4 py-3 last:border-0">
            <button type="button" className="text-left text-sm font-bold" onClick={() => setDraft(region)}>
              {region.label}
              <span className="ml-2 text-xs text-[#8b9399]">{region.country} · {region.name}</span>
            </button>
            <button type="button" className="text-sm font-bold text-[#d92d20]" onClick={() => remove(region.id)}>
              삭제
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
