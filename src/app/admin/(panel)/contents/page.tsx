'use client';

import { useEffect, useState } from 'react';
import { CONTENT_TYPES, type Catalog, type Content, type ContentType } from '@/lib/catalog';

const field = 'mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none';

const blank = (): Content => ({ id: '', title: '', year: null, aliases: [], type: 'drama' });

export default function AdminContentsPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [draft, setDraft] = useState<Content>(blank());
  const [error, setError] = useState('');

  const load = () => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('작품을 불러오지 못했습니다.');
        setCatalog((await response.json()) as Catalog);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '작품을 불러오지 못했습니다.'));
  };

  useEffect(load, []);

  const save = async () => {
    setError('');
    const response = await fetch('/api/admin/contents', {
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
    const response = await fetch(`/api/admin/contents?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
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
      <h1 className="text-2xl font-bold">작품</h1>
      <p className="mt-1 text-sm font-bold text-[#757b80]">장소 검색과 태그에 쓰입니다. 제목, 연도, 다른 표기를 넣습니다.</p>
      <div className="mt-4 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-bold">
          제목
          <input className={field} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
        </label>
        <label className="text-sm font-bold">
          연도
          <input className={field} inputMode="numeric" value={draft.year ?? ''} onChange={(event) => setDraft({ ...draft, year: event.target.value ? Number(event.target.value) : null })} />
        </label>
        <label className="text-sm font-bold">
          종류
          <select className={field} value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as ContentType })}>
            {CONTENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold">
          다른 표기
          <input className={field} value={draft.aliases.join(', ')} onChange={(event) => setDraft({ ...draft, aliases: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} placeholder="영문 제목, 줄임 제목" />
        </label>
        <div className="flex items-end">
          <button type="button" onClick={save} className="h-10 rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white">
            {draft.id ? '수정 저장' : '작품 추가'}
          </button>
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-bold text-[#d92d20]">{error}</p> : null}
      <ul className="mt-4 overflow-hidden rounded-2xl border border-[#e8eef2] bg-white">
        {catalog?.contents.map((content) => (
          <li key={content.id} className="flex items-center justify-between border-b border-[#e8eef2] px-4 py-3 last:border-0">
            <button type="button" className="text-left" onClick={() => setDraft(content)}>
              <span className="block text-sm font-bold">{content.title}{content.year ? ` (${content.year})` : ''}</span>
              <span className="text-xs font-bold text-[#8b9399]">{content.aliases.join(', ')}</span>
            </button>
            <button type="button" className="text-sm font-bold text-[#d92d20]" onClick={() => remove(content.id)}>
              삭제
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
