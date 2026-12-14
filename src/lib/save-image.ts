import { compressImage } from '@/lib/compress-image';

export function saveImage(file: File, options?: { maxEdge?: number; quality?: number }) {
  return compressImage(file, options).then(async (dataUrl) => {
    const response = await fetch('/api/admin/media', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    const body = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!response.ok || !body?.url) throw new Error(body?.error || '사진을 저장하지 못했습니다.');
    return body.url;
  });
}
