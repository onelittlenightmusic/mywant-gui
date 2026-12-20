import React from 'react';
import * as LucideIcons from 'lucide-react';
import { Clock, type LucideIcon } from 'lucide-react';
import { useAmbientTick } from '@/lib/ambientLayer';

/**
 * A timing — a moment of a type's answer worth telling of (engine
 * core/result_timings.go) — drawn as a cube, as the board draws a want: a face
 * and a wall below it. A timing belongs to the want that says it, so its cube
 * is that want's type colour, but pale: a face washed nearly white with the
 * glyph in the colour itself, beside a want's own cube filled with it. Seen
 * together (Hear: who hears whose moment) the two read as "the want" and "a
 * moment of it" at a glance.
 *
 * A moment is something happening, so the cube wears the sign of one: three
 * short lines flying off its top-right corner, as a cartoon draws a surprise —
 * amber, whatever the type's colour, so they read as the event and not the want.
 * They stand outside the cube and take no room of the row's.
 *
 * `icon` is the timing's own (its `icon` in the type's YAML): a lucide name,
 * kebab-case ("check-circle") or as the component is named ("CheckCircle").
 * None, or one this build does not know: a clock.
 */

const toPascal = (name: string) =>
  name.includes('-') || /^[a-z]/.test(name)
    ? name.split('-').filter(Boolean).map(s => s[0].toUpperCase() + s.slice(1)).join('')
    : name;

/** A timing's glyph by its name, a clock when there is none. */
export function timingIcon(name?: string): LucideIcon {
  if (!name) return Clock;
  const found = (LucideIcons as Record<string, unknown>)[toPascal(name.trim())];
  return found && (typeof found === 'function' || typeof found === 'object') ? found as LucideIcon : Clock;
}

/** `color` (any CSS colour) with `share` of it kept, the rest white — or black. */
const mix = (color: string, share: number, other = 'white') =>
  `color-mix(in srgb, ${color} ${Math.round(share * 100)}%, ${other})`;

/**
 * The lines off the corner, drawn from the cube's top-right corner outward:
 * one up and out, one out to the side, one up — in units of the cube (36 wide).
 */
const SPARK_LINES: Array<[number, number, number, number]> = [
  [-1, -1, 4, -6],
  [2, 5, 6, 4],
  [-7, -5, -6, -9],
];

/** Each of the sparks' two beats (bright, dim), ms. */
const SPARK_BEAT_MS = 600;
const reducedMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const Sparks: React.FC<{ size: number }> = ({ size }) => {
  const k = size / 36;
  // Blinking as a surprise does — bright, dim, a beat each — on the ambient
  // layer (lib/ambientLayer), written only when it turns: it was an infinite
  // CSS animation, which kept the browser drawing every frame.
  const ref = React.useRef<SVGSVGElement>(null);
  const lit = React.useRef<boolean | null>(null);
  useAmbientTick(reducedMotion ? null : (now) => {
    const on = Math.floor(now / SPARK_BEAT_MS) % 2 === 0;
    if (on === lit.current || !ref.current) return;
    lit.current = on;
    ref.current.style.opacity = on ? '1' : '0.25';
  });
  // A box around the corner holding every line and its round caps: x -9…8,
  // y -11…7 from the corner.
  return (
    <svg ref={ref} aria-hidden className="absolute pointer-events-none overflow-visible"
      width={17 * k} height={18 * k} viewBox="-9 -11 17 18"
      style={{ left: size - 9 * k, top: -11 * k }}>
      <g stroke="#f59e0b" strokeWidth={3} strokeLinecap="round">
        {SPARK_LINES.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      </g>
    </svg>
  );
};

export const TimingCube: React.FC<{
  /** The timing's icon name. */
  icon?: string;
  /** The colour of the type it belongs to (solidTypeColor). */
  color: string;
  /** The cube's width, px; its face is as tall, its wall below a tenth. */
  size?: number;
  /** A word under the glyph, on the face. */
  label?: string;
  title?: string;
  /** The strokes off its corner (a timing talking); off for a tile that is
   *  no timing (a character's mind or memory, CharacterConfigTab). */
  sparks?: boolean;
}> = ({ icon, color, size = 36, label, title, sparks = true }) => {
  const Icon = timingIcon(icon);
  const wall = Math.max(3, Math.round(size * 0.1));
  const face = mix(color, 0.16);
  const ink = mix(color, 0.75, 'black');
  return (
    <span title={title} className="relative inline-block flex-none" style={{ width: size, height: size + wall }}>
      <span aria-hidden className="absolute inset-x-0 bottom-0 rounded-[22%]"
        style={{ top: wall, background: mix(color, 0.55) }} />
      <span className="absolute inset-x-0 top-0 rounded-[22%] flex flex-col items-center justify-center gap-0.5 border"
        style={{ height: size, background: face, borderColor: mix(color, 0.35), color: ink }}>
        <Icon style={{ width: size * (label ? 0.36 : 0.48), height: size * (label ? 0.36 : 0.48) }} strokeWidth={2.2} />
        {label && <span className="font-bold leading-none truncate max-w-[90%]" style={{ fontSize: Math.max(8, size * 0.14) }}>{label}</span>}
      </span>
      {sparks && <Sparks size={size} />}
    </span>
  );
};
