/**
 * Whether a voice reads plainly, by its name: a Mac also lists its novelty
 * voices (Grandma, Grandpa, Eddy, Bubbles, Zarvox …), and one of them read a
 * route's times as a cartoon would (2026-12-04) — the extension's guide, in a
 * hoarse one, frightened (2027-01-01). The ordinary ones: Kyoko, Otoya,
 * Hattori, O-ren; Samantha, Alex, Daniel, Karen, Moira, Tessa; Google's,
 * Microsoft's, Siri. Self-contained — the extension takes its source as it
 * is (build-shared-visuals.js) for chrome.tts and the page's own voice.
 */
export function isPlainVoice(name: string): boolean {
  return /Kyoko|Otoya|Hattori|O-ren|Samantha|Alex|Daniel|Karen|Moira|Tessa|Google|Microsoft|Siri/i.test(name || '');
}
