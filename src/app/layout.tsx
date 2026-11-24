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
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <PhoneShell>{children}</PhoneShell>
      </body>
    </html>
  );
}
