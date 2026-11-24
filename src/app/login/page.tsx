'use client';

import Link from 'next/link';

const PROVIDERS = [
  { label: '네이버로 로그인', className: 'bg-[#00d03f] text-white' },
  { label: '카카오로 3초만에 시작하기', className: 'bg-[#fae100] text-[#212121]' },
  { label: '구글로 로그인', className: 'border border-[#e8eef2] bg-white text-[#17191a]' },
] as const;

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-12 items-center justify-between px-3">
        <Link href="/" className="text-base font-bold text-[#464a4d]" aria-label="뒤로">
          ←
        </Link>
        <p className="text-base font-bold text-[#464a4d]">콘팟 l CONPOT</p>
        <Link href="/" className="text-base font-bold text-[#464a4d]">
          둘러보기
        </Link>
      </header>
      <div className="mt-auto flex flex-col gap-4 px-4 pb-10">
        {PROVIDERS.map((provider) => (
          <button key={provider.label} type="button" className={`h-12 rounded-xl text-base font-bold ${provider.className}`}>
            {provider.label}
          </button>
        ))}
        <p className="text-center text-xs font-bold leading-5 text-[#757b80]">
          가입을 진행할 경우, 이용약관과 개인정보 수집 및 이용
          <br />
          에 대해 동의한 것으로 간주됩니다.
        </p>
      </div>
    </div>
  );
}
