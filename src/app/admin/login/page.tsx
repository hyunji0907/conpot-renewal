'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        className="w-full max-w-sm rounded-2xl bg-white p-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError('');
          const response = await fetch('/api/admin/session', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ password }),
          });
          setPending(false);
          if (!response.ok) {
            const body = (await response.json().catch(() => null)) as { error?: string } | null;
            setError(body?.error ?? '로그인에 실패했습니다.');
            return;
          }
          router.replace('/admin');
          router.refresh();
        }}
      >
        <h1 className="text-xl font-bold">콘팟 관리</h1>
        <p className="mt-2 text-sm font-bold text-[#757b80]">운영자 비밀번호로 장소, 코스, 작품, 지역을 관리합니다.</p>
        <label className="mt-5 block text-sm font-bold" htmlFor="password">
          비밀번호
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none"
          autoComplete="current-password"
        />
        {error ? <p className="mt-3 text-sm font-bold text-[#d92d20]">{error}</p> : null}
        <button type="submit" disabled={pending} className="mt-5 flex h-11 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-sm font-bold text-white disabled:opacity-60">
          {pending ? '확인 중...' : '들어가기'}
        </button>
      </form>
    </div>
  );
}
