import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';
import { missingAuthEnv } from '@/lib/auth-env';
import { LoginButtons } from '@/app/login/login-buttons';
import { SlideLink } from '@/lib/slide-away';

const PROVIDERS = [
  { id: 'naver', label: '네이버로 로그인', className: 'bg-[#00d03f] text-white' },
  { id: 'kakao', label: '카카오로 3초만에 시작하기', className: 'bg-[#fae100] text-[#212121]' },
  { id: 'google', label: '구글로 로그인', className: 'press-wash border border-[#e8eef2] bg-white text-[#17191a]' },
] as const;

async function startLogin(redirectTo: string, formData: FormData) {
  'use server';
  const provider = String(formData.get('provider') ?? '');
  if (provider !== 'naver' && provider !== 'kakao' && provider !== 'google') return;
  const missing = missingAuthEnv();
  if (missing.length) redirect(`/login?error=config&missing=${encodeURIComponent(missing.join(','))}`);
  await signIn(provider, { redirectTo });
}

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
        <SlideLink href="/" className="text-base font-bold text-[#464a4d]" aria-label="뒤로">
          ←
        </SlideLink>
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
        <LoginButtons action={startLogin.bind(null, redirectTo)} providers={[...PROVIDERS]} />
        <p className="absolute bottom-8 left-4 right-4 text-center text-xs font-bold leading-5 text-[#757b80]">
          가입을 진행할 경우, 이용약관과 개인정보 수집 및
          <br />
          이용에 대해 동의한 것으로 간주됩니다.
        </p>
      </div>
    </div>
  );
}
