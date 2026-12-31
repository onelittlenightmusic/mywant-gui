/**
 * A speaker's colour made fit to carry white words: the answer a character
 * asks you to take is filled with its colour (AskPicker, SpeechFrame), and a
 * light colour — a yellow — is darkened until white on it reads (4.5:1).
 * The bubble itself keeps the colour as it is; only what is filled is changed.
 */
const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgbOf = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-fA-F]{6})/.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const luminance = ([r, g, b]: [number, number, number]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cache = new Map<string, string>();

/** `hex` darkened just enough for white text on it; not a hex: as it is. */
export function inkForWhite(hex: string): string {
  const hit = cache.get(hex);
  if (hit) return hit;
  const rgb = rgbOf(hex);
  if (!rgb) return hex;
  let out = rgb;
  for (let t = 0; t <= 1 && 1.05 / (luminance(out) + 0.05) < 4.5; t += 0.02) {
    out = rgb.map(v => Math.round(v * (1 - t))) as [number, number, number];
  }
  const res = '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
  cache.set(hex, res);
  return res;
}
