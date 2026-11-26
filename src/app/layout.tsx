import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PhoneShell } from '@/components/phone-shell';

export const metadata: Metadata = {
  title: '콘팟',
  description: '콘텐츠 속 장소를 여행 코스로 탐색하는 콘팟',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: 'overlays-content',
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
    var height = window.innerHeight;
    var width = window.innerWidth;
    var widthChanged = Math.abs(width - baseWidth) > 40;
    var lost = baseHeight - height;
    if (!widthChanged && lost > 140) {
      root.style.setProperty('--keyboard-cover', lost + 'px');
      return;
    }
    baseHeight = height;
    baseWidth = width;
    root.style.setProperty('--keyboard-cover', '0px');
  };
  apply();
  window.addEventListener('resize', apply);
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <script dangerouslySetInnerHTML={{ __html: keepKeyboardInFront }} />
        <PhoneShell>{children}</PhoneShell>
      </body>
    </html>
  );
}
