'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BOARD_CATEGORIES, BoardBackButton, ImageGlyph, type BoardCategory } from '@/components/board-ui';
import { compressImage } from '@/lib/compress-image';
import { publishPost } from '@/lib/board-store';
import { displayName, loadProfile } from '@/lib/profile-store';
import { useViewer } from '@/lib/use-viewer';

export default function BoardWritePage() {
  const router = useRouter();
  const viewer = useViewer();
  const [category, setCategory] = useState<BoardCategory>('전체');
  const [menuOpen, setMenuOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const imageFile = useRef<File | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  function chooseImage(file: File | undefined) {
    if (!file) return;
    imageFile.current = file;
    setImageUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  async function publish() {
    const body = description.trim();
    if (!body || pending) return;
    setPending(true);
    setError('');
    try {
      const image = imageFile.current ? await compressImage(imageFile.current, { maxEdge: 960, quality: 0.72 }) : '';
      let authorName = viewer.name;
      let authorImage = viewer.image;
      if (!viewer.signedIn) {
        const session = await fetch('/api/auth/session').then((response) => (response.ok ? response.json() : null));
        const user = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
        if (user) {
          const profile = loadProfile(user.email || user.name || 'user');
          authorName = displayName(user, profile.nickname);
          authorImage = profile.photo || user.image || '';
        }
      }
      publishPost({ category, body, image, authorName, authorImage });
      router.push('/board');
    } catch {
      setError('게시하지 못했습니다. 다시 시도해주세요.');
      setPending(false);
    }
  }

  return (
    <div>
      <div className="relative flex h-12 items-center border-b border-[#e8eef2] bg-white">
        <BoardBackButton />
        <div ref={menuRef} className="absolute left-1/2 top-0 -translate-x-1/2">
          <button type="button" onClick={() => setMenuOpen((open) => !open)} className="flex h-12 items-center gap-1 text-sm font-medium text-black" aria-expanded={menuOpen}>
            {category}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={menuOpen ? 'rotate-180' : ''}>
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {menuOpen ? (
            <div className="absolute left-1/2 top-11 z-30 w-36 -translate-x-1/2 overflow-hidden rounded-xl border border-[#e8eef2] bg-white py-1 shadow-[0_8px_24px_rgba(23,25,26,0.12)]">
              {BOARD_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setCategory(item);
                    setMenuOpen(false);
                  }}
                  className={`block w-full px-4 py-2.5 text-left text-sm font-bold ${item === category ? 'text-[#6f31f9]' : 'text-[#17191a]'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button type="button" onClick={() => void publish()} disabled={pending || !description.trim()} className="ml-auto flex h-12 items-center px-4 text-base font-bold text-[#464a4d] disabled:opacity-40">
          {pending ? '게시 중' : '게시하기'}
        </button>
      </div>
      <div className="px-4 pt-4">
        <p className="text-xs font-bold text-[#464a4d]">이미지 추가 (선택)</p>
        <button type="button" onClick={() => fileRef.current?.click()} className="mt-2.5 block h-[92px] w-[158px] overflow-hidden rounded-xl bg-[#e7eef3]">
          {imageUrl ? (
            <img src={imageUrl} alt="추가한 이미지" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-1 text-[#7f9aaf]">
              <ImageGlyph />
              <span className="text-[11px] font-bold leading-none">Placeholder</span>
            </span>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            chooseImage(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <label className="mt-7 block text-xs font-bold text-[#464a4d]">
          설명 (필수)
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="질문, 제보, 요청 등 자유롭게 작성해주세요."
            className="mt-1 h-[201px] w-full resize-none rounded-xl border border-[#e8eef2] bg-white px-2 py-2 text-base font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
          />
        </label>
        {error ? <p className="mt-3 text-xs font-bold text-[#d14343]">{error}</p> : null}
      </div>
    </div>
  );
}
