import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';

const PROVIDERS = [
  { id: 'google', label: '구글로 로그인', className: 'border border-[#e8eef2] bg-white text-[#17191a]' },
  { id: 'kakao', label: '카카오로 3초만에 시작하기', className: 'bg-[#fae100] text-[#212121]' },
  { id: 'naver', label: '네이버로 로그인', className: 'bg-[#00d03f] text-white' },
] as const;

function redirectTarget(value: string | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = redirectTarget(params.callbackUrl);
  const session = await auth();
  if (session?.user) redirect(redirectTo);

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
        {params.error ? (
          <p className="text-center text-sm font-bold text-[#d92d20]">로그인이 취소되었거나 완료되지 않았습니다.</p>
        ) : null}
        {PROVIDERS.map((provider) => (
          <form
            key={provider.id}
            action={async () => {
              'use server';
              await signIn(provider.id, { redirectTo });
            }}
          >
            <button type="submit" className={`h-12 w-full rounded-xl text-base font-bold ${provider.className}`}>
              {provider.label}
            </button>
          </form>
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
