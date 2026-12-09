import { useCallback, useRef, useState, type PointerEvent } from 'react';

type Transform = { scale: number; x: number; y: number };
const MIN = 1;
const MAX = 4;

/**
 * Pinch to zoom and drag to pan, for a container whose child is transformed.
 * Double-tap resets. Returns handlers for the container and the current transform.
 */
export function usePinchZoom() {
  const [t, setT] = useState<Transform>({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ t: Transform; dist: number; mid: { x: number; y: number } } | null>(null);
  const lastTap = useRef(0);
  const moved = useRef(false);

  const clamp = useCallback((next: Transform, el: HTMLElement): Transform => {
    const scale = Math.min(MAX, Math.max(MIN, next.scale));
    const w = el.clientWidth;
    const h = el.clientHeight;
    const x = Math.min(0, Math.max(w - w * scale, next.x));
    const y = Math.min(0, Math.max(h - h * scale, next.y));
    return { scale, x, y };
  }, []);

  const snapshot = (el: HTMLElement) => {
    const pts = [...pointers.current.values()];
    const rect = el.getBoundingClientRect();
    if (pts.length >= 2) {
      const [a, b] = pts;
      start.current = {
        t,
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        mid: { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top },
      };
    } else if (pts.length === 1) {
      start.current = { t, dist: 0, mid: { x: pts[0].x - rect.left, y: pts[0].y - rect.top } };
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    snapshot(e.currentTarget);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const pts = [...pointers.current.values()];
    const s = start.current;
    if (pts.length >= 2) {
      const [a, b] = pts;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
      const scale = Math.min(MAX, Math.max(MIN, s.t.scale * (dist / s.dist)));
      // Keep the content under the pinch midpoint fixed.
      const cx = (s.mid.x - s.t.x) / s.t.scale;
      const cy = (s.mid.y - s.t.y) / s.t.scale;
      setT(clamp({ scale, x: mid.x - cx * scale, y: mid.y - cy * scale }, el));
      moved.current = true;
    } else if (pts.length === 1 && s.t.scale > 1) {
      const p = { x: pts[0].x - rect.left, y: pts[0].y - rect.top };
      const dx = p.x - s.mid.x;
      const dy = p.y - s.mid.y;
      if (Math.hypot(dx, dy) > 6) moved.current = true;
      setT(clamp({ ...s.t, x: s.t.x + dx, y: s.t.y + dy }, el));
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    pointers.current.delete(e.pointerId);
    const now = Date.now();
    if (pointers.current.size === 0 && !moved.current) {
      if (now - lastTap.current < 300) setT({ scale: 1, x: 0, y: 0 });
      lastTap.current = now;
    }
    snapshot(e.currentTarget);
  };

  /** True if the last gesture moved or zoomed, so a tap should be ignored. */
  const wasGesture = () => moved.current;

  return {
    transform: t,
    reset: useCallback(() => setT({ scale: 1, x: 0, y: 0 }), []),
    wasGesture,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
