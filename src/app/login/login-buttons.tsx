'use client';

import { useEffect, useState } from 'react';

type Provider = {
  id: 'naver' | 'kakao' | 'google';
  label: string;
  className: string;
};

function inFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function outsideLoginUrl() {
  return window.location.href;
}

function chromeIntent(url: URL) {
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${url.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url.toString())};end`;
}

export function LoginButtons({
  action,
  providers,
}: {
  action: (formData: FormData) => Promise<void>;
  providers: Provider[];
}) {
  const [framed, setFramed] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [copied, setCopied] = useState(false);
  const [android, setAndroid] = useState(false);

  useEffect(() => {
    setFramed(inFrame());
    setAndroid(/Android/i.test(navigator.userAgent));
  }, []);

  if (stuck) {
    const url = outsideLoginUrl();
    const openInChrome = android ? chromeIntent(new URL(url)) : '';
    return (
      <div className="flex flex-col gap-3">
        <p className="text-center text-sm font-bold leading-6 text-[#17191a]">
          이 화면 안에서는 네이버, 카카오, 구글 로그인이 열리지 않습니다.
          <br />
          Chrome 또는 Safari에서 아래 주소로 열어 주세요.
        </p>
        <p className="break-all rounded-xl bg-[#f2f8fc] px-3 py-3 text-center text-xs font-bold leading-5 text-[#464a4d]">{url}</p>
        <button
          type="button"
          className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white"
          onClick={() => {
            const done = () => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            };
            if (navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(url).then(done).catch(done);
              return;
            }
            done();
          }}
        >
          {copied ? '주소를 복사했습니다' : '주소 복사'}
        </button>
        {openInChrome ? (
          <a href={openInChrome} className="flex h-12 w-full items-center justify-center rounded-xl border border-[#e8eef2] text-base font-bold">
            Chrome에서 열기
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {providers.map((provider) => (
        <form
          key={provider.id}
          action={action}
          target={framed ? '_top' : undefined}
          onSubmit={() => {
            if (!framed) return;
            window.setTimeout(() => {
              if (inFrame()) setStuck(true);
            }, 1200);
          }}
        >
          <input type="hidden" name="provider" value={provider.id} />
          <button type="submit" className={`relative flex h-12 w-full items-center justify-center rounded-xl text-base font-bold ${provider.className}`}>
            <span className="absolute left-4 flex h-6 w-6 items-center justify-center">
              <ProviderMark id={provider.id} />
            </span>
            {provider.label}
          </button>
        </form>
      ))}
    </div>
  );
}

function ProviderMark({ id }: { id: Provider['id'] }) {
  if (id === 'google') {
    return (
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.3 4.2-4.1 5.6l6.2 5.2C40.2 35.8 44 30.4 44 24c0-1.3-.1-2.6-.4-3.9z" />
      </svg>
    );
  }
  if (id === 'kakao') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 3.4C6.7 3.4 2.4 6.7 2.4 10.8c0 2.6 1.7 4.8 4.3 6.1l-.9 3.3c-.1.5.4.8.8.6l3.9-2.6c.5.1 1 .1 1.5.1 5.3 0 9.6-3.3 9.6-7.4S17.3 3.4 12 3.4Z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3.2 3.2h6.1l5.4 8.1V3.2h6.1v17.6h-6.1l-5.4-8.1v8.1H3.2V3.2Z" />
    </svg>
  );
}
