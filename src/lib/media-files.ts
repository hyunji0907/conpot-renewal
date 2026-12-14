import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_URL = /^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/=\s]+)$/;
const mediaDir = path.join(process.cwd(), 'public', 'media');

function extension(type: string) {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/gif') return 'gif';
  return 'jpg';
}

export function storeImageData(value: string) {
  const matched = value.match(DATA_URL);
  if (!matched) return value;
  const bytes = Buffer.from(matched[2].replace(/\s/g, ''), 'base64');
  if (!bytes.length) throw new Error('사진을 저장하지 못했습니다.');
  if (bytes.length > 6_000_000) throw new Error('사진 용량이 너무 큽니다.');
  const name = `${createHash('sha256').update(bytes).digest('hex').slice(0, 20)}.${extension(matched[1])}`;
  fs.mkdirSync(mediaDir, { recursive: true });
  const file = path.join(mediaDir, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, bytes);
  return `/media/${name}`;
}

export function externalizeCatalogImages(value: unknown) {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const item = value[index];
      if (typeof item === 'string') value[index] = storeImageData(item);
      else externalizeCatalogImages(item);
    }
    return;
  }
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const item = record[key];
    if (typeof item === 'string') record[key] = storeImageData(item);
    else externalizeCatalogImages(item);
  }
}
