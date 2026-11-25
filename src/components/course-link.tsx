export function courseLinkHref(link: string) {
  const value = link.trim();
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) return value;
  return `https://${value}`;
}

export function LinkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function CourseLinkChip({ link }: { link: string }) {
  return (
    <a href={courseLinkHref(link)} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-9 items-center gap-2 rounded-full bg-[#f5f1ff] px-3 text-sm font-bold text-[#6f31f9]">
      <LinkIcon />
      <span className="min-w-0 flex-1 truncate">{link}</span>
    </a>
  );
}
