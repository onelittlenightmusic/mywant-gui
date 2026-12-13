import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { powerSource, onPowerSource } from '@/lib/frameLoop';

/**
 * What keeps moving — the board's ongoing decorations (two wants talking, a
 * figure's blink, a live clock), the control pill's breathing, a timing's
 * sparks — drawn together on one canvas, or moved on its own elements, at one
 * pace, rather than each as an animation of its own.
 *
 * Every flash and ring of a conversation was a Web Animation on an SVG group
 * under a blur filter: thirty of them on a quiet board, each drawn again by
 * the browser every frame, the blur worked out again each time. On the phone
 * the GPU spent what the screen did with nothing moving (Power Profiler,
 * 2026-12-05). Here they are painted by one timer, onto one canvas per layer:
 * thirty times a second on a charger, fifteen on the battery (frameLoop's
 * power source) — a flash reads the same either way — and not at all while
 * the page is not seen.
 *
 * A painter draws its part for the moment `now` (performance.now's clock) and
 * says whether it is still moving (true: the timer goes on). paintAmbientNow
 * draws at once — the board moved under it, its tiles with it.
 */
export type AmbientPainter = (ctx: CanvasRenderingContext2D, now: number) => boolean;

const PACE_MS = { charging: 1000 / 30, unknown: 1000 / 30, battery: 1000 / 15 } as const;

/** The decorations' pace, a second, now — for one the browser animates in
 *  steps (PulseLine), as this layer paints its own. Follows the power source. */
export function useAmbientFps(): number {
  const [fps, setFps] = useState(() => Math.round(1000 / PACE_MS[powerSource()]));
  useEffect(() => onPowerSource(p => setFps(Math.round(1000 / PACE_MS[p]))), []);
  return fps;
}

interface Layer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** What painters are handed: the ctx, noting (drawn) whether they drew. */
  pen: CanvasRenderingContext2D;
  painters: Set<AmbientPainter>;
  /** Something was drawn since the canvas was last cleared. */
  drawn: boolean;
}

/** Calls that put nothing on the canvas — anything else is a drawing. */
const NOT_DRAWING = new Set(['save', 'restore', 'setTransform', 'resetTransform', 'translate', 'scale', 'rotate', 'transform',
  'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo',
  'setLineDash', 'getLineDash', 'measureText', 'createLinearGradient', 'createRadialGradient', 'createPattern', 'getTransform', 'isPointInPath']);

/**
 * The ctx as a painter is handed it: the same, but it says when something is
 * drawn on it (layer.drawn). A canvas nothing was drawn on is not cleared
 * again — a layer whose painters had nothing to draw (a conversation off
 * screen) was cleared thirty times a second, each a whole-screen canvas sent
 * to be drawn again (2026-12-13).
 */
function penFor(layer: Layer): CanvasRenderingContext2D {
  const ctx = layer.ctx;
  return new Proxy(ctx, {
    get(target, key) {
      const v = Reflect.get(target, key, target);
      if (typeof v !== 'function') return v;
      if (typeof key === 'string' && NOT_DRAWING.has(key)) return v.bind(target);
      return (...args: unknown[]) => { layer.drawn = true; return (v as (...a: unknown[]) => unknown).apply(target, args); };
    },
    set(target, key, value) { return Reflect.set(target, key, value, target); },
  });
}
// One canvas for each depth in each place: a layer is drawn where its
// painters are mounted (their `host`'s parent), so it stacks with the page
// they are part of — appended to <body> at its depth, the board's rings
// stood over the sidebars and every panel drawn over the board (2026-12-06).
const layers = new Map<string, Layer>();
/** What is moved on at the layer's pace without being painted on it — a
 *  pulse's dashes, written straight to its path (PulseLine). */
const tickers = new Set<(now: number) => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let watching = false;

const hostIds = new WeakMap<Element, number>();
let nextHostId = 1;

function layerFor(z: number, parent: Element): Layer | null {
  let hid = hostIds.get(parent);
  if (!hid) { hid = nextHostId++; hostIds.set(parent, hid); }
  const key = `${hid}:${z}`;
  let layer = layers.get(key);
  if (layer?.canvas.isConnected) return layer;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:${z}`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  parent.appendChild(canvas);
  layer = { canvas, ctx, pen: ctx, painters: new Set(), drawn: true };
  layer.pen = penFor(layer);
  layers.set(key, layer);
  size(layer);
  return layer;
}

function size(layer: Layer): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
  if (layer.canvas.width !== w || layer.canvas.height !== h) {
    layer.canvas.width = w;
    layer.canvas.height = h;
  }
  layer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function watch(): void {
  if (watching) return;
  watching = true;
  window.addEventListener('resize', () => { layers.forEach(size); paintAmbientNow(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
  onPowerSource(() => schedule());
}

/** Paints every layer now, and says whether any painter is still moving. */
export function paintAmbientNow(): boolean {
  const now = performance.now();
  let moving = tickers.size > 0;
  for (const tick of tickers) {
    try { tick(now); } catch (err) { console.error('[ambientLayer]', err); }
  }
  for (const layer of layers.values()) {
    // Cleared only if something is on it: drawn on since the last clear.
    if (layer.drawn) layer.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    layer.drawn = false;
    for (const paint of layer.painters) {
      try {
        if (paint(layer.pen, now)) moving = true;
      } catch (err) {
        console.error('[ambientLayer]', err);
      }
    }
  }
  return moving;
}

function schedule(): void {
  if (timer) { clearTimeout(timer); timer = null; }
  if (document.hidden) return;
  if (!tickers.size && ![...layers.values()].some(l => l.painters.size)) return;
  timer = setTimeout(() => {
    timer = null;
    if (paintAmbientNow()) schedule();
  }, PACE_MS[powerSource()]);
}

/** Runs `tick` at the layer's pace until the returned removal — useAmbientTick
 *  for what is not a component (a module moving many elements at once). */
export function addAmbientTick(tick: (now: number) => void): () => void {
  watch();
  const t = (now: number) => tick(now);
  tickers.add(t);
  schedule();
  return () => { tickers.delete(t); };
}

/** Runs `tick` at the layer's pace while the component is up (and the page
 *  is seen): for what moves on its own element rather than on a canvas. */
export function useAmbientTick(tick: ((now: number) => void) | null): void {
  const ref = useRef(tick);
  ref.current = tick;
  const on = !!tick;
  useEffect(() => {
    if (!on) return;
    watch();
    const t = (now: number) => ref.current?.(now);
    tickers.add(t);
    schedule();
    return () => { tickers.delete(t); };
  }, [on]);
}

/** Puts `paint` on the layer at `z` while the component is up, drawn where
 *  `host` is (beside it, in its parent; on <body> without one). The latest
 *  `paint` is used (a ref), so it may read the component's current values. */
export function useAmbientPainter(z: number, paint: AmbientPainter | null, host?: React.RefObject<Element | null>): void {
  const ref = useRef(paint);
  ref.current = paint;
  const on = !!paint;
  useEffect(() => {
    if (!on) return;
    const layer = layerFor(z, host?.current?.parentElement ?? document.body);
    if (!layer) return;
    watch();
    const painter: AmbientPainter = (ctx, now) => ref.current?.(ctx, now) ?? false;
    layer.painters.add(painter);
    paintAmbientNow();
    schedule();
    return () => {
      layer.painters.delete(painter);
      if (!layer.painters.size) {
        layer.canvas.remove();
        layers.forEach((l, k) => { if (l === layer) layers.delete(k); });
      }
      paintAmbientNow();
      schedule();
    };
  }, [z, on]);
}
