import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { InstallServiceWorker } from '@/components/install-service-worker';
import { PhoneShell } from '@/components/phone-shell';
import { SiteAnalytics } from '@/components/site-analytics';

const description = '여행에 콘텐츠를 더하다';

export const metadata: Metadata = {
  metadataBase: new URL('https://conpot-sable.vercel.app'),
  title: '콘팟',
  description,
  applicationName: '콘팟',
  openGraph: {
    title: '콘팟',
    description,
    siteName: '콘팟',
    type: 'website',
    locale: 'ko_KR',
    images: [{ url: '/og.png', width: 1024, height: 1024, alt: '콘팟' }],
  },
  twitter: {
    card: 'summary',
    title: '콘팟',
    description,
    images: ['/og.png'],
  },
  appleWebApp: {
    capable: true,
    title: '콘팟',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/apple-touch-icon.png',
    shortcut: '/apple-touch-icon.png',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: 'overlays-content',
  themeColor: '#3E1D8E',
};

const keepKeyboardInFront = `(function(){
  var meta = document.querySelector('meta[name="viewport"]');
  if (meta && meta.content.indexOf('interactive-widget') < 0) {
    meta.setAttribute('content', meta.content + ', interactive-widget=overlays-content');
  }
  if (navigator.virtualKeyboard) navigator.virtualKeyboard.overlaysContent = true;
  var root = document.documentElement;
  var baseHeight = window.innerHeight;
  var baseWidth = window.innerWidth;
  var apply = function () {
    var viewport = window.visualViewport;
    var cover = 0;
    if (viewport) {
      cover = window.innerHeight - viewport.offsetTop - viewport.height;
    } else {
      var height = window.innerHeight;
      var width = window.innerWidth;
      var widthChanged = Math.abs(width - baseWidth) > 40;
      var lost = baseHeight - height;
      if (!widthChanged && lost > 140) cover = lost;
      else {
        baseHeight = height;
        baseWidth = width;
      }
    }
    root.style.setProperty('--keyboard-cover', (cover > 140 ? Math.round(cover) : 0) + 'px');
  };
  apply();
  window.addEventListener('resize', apply);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', apply);
    window.visualViewport.addEventListener('scroll', apply);
  }
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <script dangerouslySetInnerHTML={{ __html: keepKeyboardInFront }} />
        <InstallServiceWorker />
        <PhoneShell>{children}</PhoneShell>
        <Suspense fallback={null}>
          <SiteAnalytics />
        </Suspense>
      </body>
    </html>
  );
}
