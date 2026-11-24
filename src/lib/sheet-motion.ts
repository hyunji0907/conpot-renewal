'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

let latestSheetHeight = 0;

export function useSheetHandoff(ratio: number, containerRef: RefObject<HTMLElement | null>) {
  const [sheetHeight, setSheetHeightState] = useState<number | null>(() => (latestSheetHeight > 0 ? latestSheetHeight : null));
  const [motion, setMotion] = useState(false);
  const targetRef = useRef<number | null>(null);

  const setSheetHeight = useCallback((height: number | null) => {
    if (typeof height === 'number' && height > 0) latestSheetHeight = height;
    setSheetHeightState(height);
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const target = container.clientHeight * ratio;
    targetRef.current = target;
    const previous = latestSheetHeight;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && previous > 0 && Math.abs(previous - target) > 2) {
      latestSheetHeight = previous;
      setSheetHeightState(previous);
      setMotion(true);
    } else {
      setSheetHeight(target);
    }
  }, [containerRef, ratio, setSheetHeight]);

  useEffect(() => {
    if (!motion) return;
    const target = targetRef.current;
    if (target == null) return;
    const frame = requestAnimationFrame(() => setSheetHeight(target));
    return () => cancelAnimationFrame(frame);
  }, [motion, setSheetHeight]);

  return {
    sheetHeight,
    setSheetHeight,
    motion,
    stopMotion: () => setMotion(false),
  };
}
