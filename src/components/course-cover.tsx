'use client';

import { useRef, useState } from 'react';
import { Photo } from '@/components/photo';

export function courseGallery(
  stops: { placeId: string; day: number; order: number }[],
  entries: Record<string, { photos?: string[] } | undefined>,
  cover = '',
) {
  const added = [...stops]
    .sort((a, b) => a.day - b.day || a.order - b.order)
    .flatMap((stop) => entries[stop.placeId]?.photos ?? [])
    .map((photo) => photo.trim())
    .filter(Boolean);
  const photos = [...new Set(added)];
  const thumb = cover.trim();
  if (!thumb) return photos;
  return [thumb, ...photos.filter((photo) => photo !== thumb)];
}

export function CoursePhotoReel({ photos, label }: { photos: string[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, startX: 0, scrollLeft: 0 });
  const [index, setIndex] = useState(0);

  if (photos.length === 0) return null;

  const sync = () => {
    const el = ref.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.min(photos.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  };

  return (
    <>
      <div
        ref={ref}
        className="scrollbar-none absolute inset-0 flex snap-x snap-mandatory touch-pan-x overflow-x-auto overscroll-x-contain"
        onScroll={sync}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          const el = ref.current;
          if (!el) return;
          try {
            el.setPointerCapture(event.pointerId);
          } catch {
            // The pointer can already be gone; dragging still follows the move events.
          }
          drag.current = { id: event.pointerId, startX: event.clientX, scrollLeft: el.scrollLeft };
        }}
        onPointerMove={(event) => {
          const el = ref.current;
          if (!el || drag.current.id !== event.pointerId) return;
          el.scrollLeft = drag.current.scrollLeft - (event.clientX - drag.current.startX);
        }}
        onPointerUp={(event) => {
          if (drag.current.id !== event.pointerId) return;
          drag.current.id = -1;
          const el = ref.current;
          if (!el || el.clientWidth === 0) return;
          const next = Math.min(photos.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
          el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
        }}
        onPointerCancel={() => {
          drag.current.id = -1;
        }}
      >
        {photos.map((photo, photoIndex) => (
          <div key={photoIndex} className="h-full w-full shrink-0 snap-center touch-pan-x">
            <Photo src={photo} alt={label} className="pointer-events-none select-none" />
          </div>
        ))}
      </div>
      <span className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
        {index + 1}/{photos.length}
      </span>
    </>
  );
}
