'use client';

import { useRef, useState, type ButtonHTMLAttributes, type PointerEvent as ReactPointerEvent } from 'react';

export function reorderList<T>(items: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function useReorderDrag(onMove: (from: number, to: number) => void) {
  const fromRef = useRef<number | null>(null);
  const overRef = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const pointAt = (clientX: number, clientY: number) => {
    const hit = document.elementFromPoint(clientX, clientY)?.closest('[data-reorder-index]');
    if (!hit) return;
    const next = Number(hit.getAttribute('data-reorder-index'));
    if (!Number.isFinite(next)) return;
    overRef.current = next;
    setOver(next);
  };

  const finish = () => {
    const from = fromRef.current;
    const target = overRef.current;
    fromRef.current = null;
    overRef.current = null;
    setOver(null);
    if (from != null && target != null && from !== target) onMove(from, target);
  };

  return {
    over,
    rowProps: (index: number) => ({ 'data-reorder-index': index }),
    handleProps: (index: number) => ({
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        fromRef.current = index;
        overRef.current = index;
        setOver(index);
      },
      onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (fromRef.current == null) return;
        pointAt(event.clientX, event.clientY);
      },
      onPointerUp: finish,
      onPointerCancel: () => {
        fromRef.current = null;
        overRef.current = null;
        setOver(null);
      },
    }),
  };
}

export function ReorderHandle(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label="순서 변경"
      {...props}
      className={`flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center text-[#17191a] active:cursor-grabbing ${props.className ?? ''}`}
    >
      <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true">
        <path d="M1 1.5h16M1 7h16M1 12.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}
