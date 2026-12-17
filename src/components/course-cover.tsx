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
  const frameRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; startX: number; startY: number; locked: boolean } | null>(null);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const count = photos.length;
  const slide = count > 0 ? 100 / count : 100;

  const settle = (nextIndex: number, releaseX: number) => {
    const width = frameRef.current?.clientWidth || 0;
    setIndex(nextIndex);
    setDragX((nextIndex - index) * width + releaseX);
    setDragging(true);
    requestAnimationFrame(() => {
      setDragging(false);
      requestAnimationFrame(() => setDragX(0));
    });
  };

  if (count === 0) return null;

  return (
    <>
      <div
        ref={frameRef}
        className="absolute inset-0 z-0 cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.button !== 0 || count < 2) return;
          pointer.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, locked: false };
        }}
        onPointerMove={(event) => {
          const drag = pointer.current;
          if (!drag || drag.id !== event.pointerId) return;
          const dx = event.clientX - drag.startX;
          const dy = event.clientY - drag.startY;
          if (!drag.locked) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) {
              pointer.current = null;
              return;
            }
            drag.locked = true;
            setDragging(true);
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // The pointer can already be gone; dragging still follows the move events.
            }
          }
          const atStart = index === 0 && dx > 0;
          const atEnd = index === count - 1 && dx < 0;
          setDragX(atStart || atEnd ? dx * 0.35 : dx);
        }}
        onPointerUp={(event) => {
          const drag = pointer.current;
          if (!drag || drag.id !== event.pointerId) return;
          pointer.current = null;
          const raw = event.clientX - drag.startX;
          if (!drag.locked) return;
          const atStart = index === 0 && raw > 0;
          const atEnd = index === count - 1 && raw < 0;
          const dx = atStart || atEnd ? raw * 0.35 : raw;
          const width = frameRef.current?.clientWidth || 1;
          const threshold = Math.max(48, width * 0.18);
          if (!atEnd && raw <= -threshold) settle(Math.min(count - 1, index + 1), dx);
          else if (!atStart && raw >= threshold) settle(Math.max(0, index - 1), dx);
          else settle(index, dx);
        }}
        onPointerCancel={() => {
          if (!pointer.current?.locked) {
            pointer.current = null;
            return;
          }
          pointer.current = null;
          settle(index, dragX);
        }}
      >
        <div
          className={`flex h-full ${dragging ? '' : 'reel-slide'}`}
          style={{
            width: `${count * 100}%`,
            transform: `translateX(calc(${-index * slide}% + ${dragX}px))`,
          }}
        >
          {photos.map((photo, photoIndex) => (
            <div key={photoIndex} className="h-full shrink-0" style={{ width: `${slide}%` }}>
              <Photo src={photo} alt={label} className="pointer-events-none select-none" />
            </div>
          ))}
        </div>
      </div>
      <span className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
        {index + 1}/{count}
      </span>
    </>
  );
}
