export function youtubeId(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watch = parsed.searchParams.get('v');
      if (watch) return watch;
      const [kind, id] = parsed.pathname.split('/').filter(Boolean);
      if ((kind === 'shorts' || kind === 'embed' || kind === 'live') && id) return id;
    }
  } catch {
    return '';
  }
  return '';
}

export function youtubeThumbnail(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
