import Link from 'next/link';

export function MapPin() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[#8b9399]">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Photo({ seed = '', src, alt = '', className = '' }: { seed?: string; src?: string; alt?: string; className?: string }) {
  const url = src || (seed ? `https://picsum.photos/seed/${encodeURIComponent(seed)}/800/600` : '');
  if (!url) return null;
  return <img alt={alt} src={url} className={`block h-full w-full object-cover ${className}`} />;
}

export function PlacePhotoCard({
  href,
  seed,
  src,
  rank,
  name,
  saves,
  score,
  tag,
  badge,
  region,
  tagAboveName = false,
  largeRank = false,
}: {
  href: string;
  seed: string;
  src?: string;
  rank?: string;
  name: string;
  saves?: string;
  score?: string;
  tag?: string;
  badge?: string;
  region?: string;
  tagAboveName?: boolean;
  largeRank?: boolean;
}) {
  return (
    <Link href={href} className="w-[150px] shrink-0">
      <div className="relative h-[214px] overflow-hidden rounded-xl bg-[#d9e2ea]">
        <Photo seed={seed} src={src} alt={name} />
        {rank ? (
          <span
            className={`absolute left-2 font-bold leading-none text-white ${largeRank ? 'top-1 text-[44px]' : 'top-2 text-[32px] drop-shadow'}`}
          >
            {rank}
          </span>
        ) : null}
        {badge ? <span className="absolute left-2 top-3 rounded-lg bg-[#16a34a] px-2 py-1 text-[10px] font-bold text-white">{badge}</span> : null}
        {tag && !tagAboveName ? <span className="absolute bottom-2 left-2 rounded bg-[#6f31f9] px-1 text-[10px] font-bold text-white">{tag}</span> : null}
      </div>
      {tag && tagAboveName ? (
        <span className="mt-2 inline-block max-w-full rounded bg-[#6f31f9] px-1 py-0.5 text-[10px] font-bold leading-tight text-white">{tag}</span>
      ) : null}
      <div className={`flex flex-col gap-1 ${tag && tagAboveName ? 'mt-1' : 'mt-2'}`}>
        <p className="truncate text-base font-bold leading-none">{name}</p>
        {region ? (
          <p className="flex items-center gap-0.5 text-xs font-bold leading-none text-[#464a4d]">
            <MapPin />
            <span className="truncate">{region}</span>
          </p>
        ) : null}
        {saves || score ? (
          <p className="text-sm font-bold leading-none text-[#464a4d]">
            {saves ? <>{saves} </> : null}
            {score ? <span className="text-xs text-[#757b80]">★ {score}</span> : null}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

export function CourseRow({
  href,
  seed,
  title,
  subtitle,
  author,
  meta,
}: {
  href: string;
  seed: string;
  title: string;
  subtitle: string;
  author: string;
  meta?: string;
}) {
  return (
    <Link href={href} className="flex h-[88px] gap-2">
      <div className="h-[88px] w-[139px] shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
        <Photo seed={seed} alt={title} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <p className="truncate text-sm font-bold leading-5">{title}</p>
          <p className="truncate text-sm font-bold leading-5">{subtitle}</p>
        </div>
        <span className="flex items-center gap-1 text-xs font-bold">
          <span className="h-[22px] w-[22px] overflow-hidden rounded-full bg-[#d9e2ea]">
            <Photo seed={author} alt="" />
          </span>
          <span className="text-[#17191a]">{author}</span>
          {meta ? <span className="text-[#8b9399]">{meta}</span> : null}
        </span>
      </div>
    </Link>
  );
}

export function ProgressRate({ rate = 50 }: { rate?: number }) {
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#e8eef2]">
        <div className="h-full rounded-full bg-[#6f31f9]" style={{ width: `${rate}%` }} />
      </div>
      <p className="mt-1 text-sm font-bold">진행율 {rate}%</p>
    </div>
  );
}
