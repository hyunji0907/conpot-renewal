import Link from 'next/link';

const LINKS = [
  { href: '/admin', label: '장소' },
  { href: '/admin/courses', label: '코스' },
  { href: '/admin/contents', label: '작품' },
  { href: '/admin/regions', label: '지역' },
  { href: '/admin/home', label: '홈' },
];

export function AdminFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#e8eef2] bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <p className="text-base font-bold">콘팟 관리</p>
          <nav className="flex items-center gap-5 text-sm font-bold">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="text-[#17191a]">
                {link.label}
              </Link>
            ))}
            <Link href="/" className="text-[#757b80]">
              앱 보기
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-6">{children}</div>
    </div>
  );
}

function LogoutButton() {
  return (
    <form action="/api/admin/logout" method="post">
      <button type="submit" className="text-[#757b80]">
        로그아웃
      </button>
    </form>
  );
}
