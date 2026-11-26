import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';
import { missingAuthEnv } from '@/lib/auth-env';

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.3 4.2-4.1 5.6l6.2 5.2C40.2 35.8 44 30.4 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

function KakaoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 3.4C6.7 3.4 2.4 6.7 2.4 10.8c0 2.6 1.7 4.8 4.3 6.1l-.9 3.3c-.1.5.4.8.8.6l3.9-2.6c.5.1 1 .1 1.5.1 5.3 0 9.6-3.3 9.6-7.4S17.3 3.4 12 3.4Z" />
    </svg>
  );
}

function NaverMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3.2 3.2h6.1l5.4 8.1V3.2h6.1v17.6h-6.1l-5.4-8.1v8.1H3.2V3.2Z" />
    </svg>
  );
}

const PROVIDERS = [
  { id: 'naver', label: '네이버로 로그인', className: 'bg-[#00d03f] text-white', mark: NaverMark },
  { id: 'kakao', label: '카카오로 3초만에 시작하기', className: 'bg-[#fae100] text-[#212121]', mark: KakaoMark },
  { id: 'google', label: '구글로 로그인', className: 'border border-[#e8eef2] bg-white text-[#17191a]', mark: GoogleMark },
] as const;

function redirectTarget(value: string | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string; missing?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = redirectTarget(params.callbackUrl);
  const session = await auth();
  if (session?.user) redirect(redirectTo);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative flex h-12 items-center justify-between px-3">
        <Link href="/" className="text-base font-bold text-[#464a4d]" aria-label="뒤로">
          ←
        </Link>
        <p className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-base font-bold text-[#464a4d]">콘팟 l CONPOT</p>
        <Link href="/" className="text-base font-bold text-[#6f31f9]">
          둘러보기
        </Link>
      </header>
      <div className="relative flex flex-1 flex-col justify-center px-4 pb-8">
        {params.error ? (
          <p className="mb-6 text-center text-sm font-bold text-[#d92d20]">
            {params.error === 'config'
              ? `로그인 설정이 배포에 없습니다: ${(params.missing ?? '').split(',').filter(Boolean).join(', ')}`
              : '로그인이 취소되었거나 완료되지 않았습니다.'}
          </p>
        ) : null}
        <div className="flex flex-col gap-3">
        {PROVIDERS.map((provider) => {
          const Mark = provider.mark;
          return (
            <form
              key={provider.id}
              action={async () => {
                'use server';
                const missing = missingAuthEnv();
                if (missing.length) redirect(`/login?error=config&missing=${encodeURIComponent(missing.join(','))}`);
                await signIn(provider.id, { redirectTo });
              }}
            >
              <button type="submit" className={`relative flex h-12 w-full items-center justify-center rounded-xl text-base font-bold ${provider.className}`}>
                <span className="absolute left-4 flex h-6 w-6 items-center justify-center">
                  <Mark />
                </span>
                {provider.label}
              </button>
            </form>
          );
        })}
        </div>
        <p className="absolute bottom-8 left-4 right-4 text-center text-xs font-bold leading-5 text-[#757b80]">
          가입을 진행할 경우, 이용약관과 개인정보 수집 및
          <br />
          이용에 대해 동의한 것으로 간주됩니다.
        </p>
      </div>
    </div>
  );
}
