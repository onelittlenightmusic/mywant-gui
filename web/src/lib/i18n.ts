import type { ReactNode } from 'react';
// The store itself, not hooks/useDisplaySettings: stores and utilities use
// these words too, and that module subscribes to the store as it loads — an
// import cycle through it would touch the store before it exists.
import { useCharacterStore } from '@/stores/characterStore';

/**
 * The words the interface itself is written in, in the language the person
 * reads the board in (their character's `language`, display settings).
 *
 * Only the interface's own fixed words go through here: labels, buttons,
 * notices. What a want says (its voice, its type's text) is the server's and
 * is translated there (engine server/translate.go), not here.
 *
 * A table is written next to what uses it, in a `*.i18n.ts` file (or
 * `*.i18n.tsx`, when a sentence carries markup — a word in bold, a code), both
 * languages side by side — mywant-guiex has its own words, and they belong in
 * its source, not in this one's. Japanese is written first and English must
 * have every key Japanese has, with the same shape: a missing word fails the
 * type check, not the person reading the screen.
 *
 *   // CaptureChoiceMenu.i18n.ts
 *   export const words = defineWords({
 *     ja: { restored: (hub: string) => `${hub} のハブを元に戻しました` },
 *     en: { restored: (hub: string) => `Put ${hub}'s hub back` },
 *   });
 *
 *   const w = useWords(words);        // in a component: follows the choice
 *   say(w.restored(hub));
 *   say(words.now().restored(hub));   // outside React: the choice right now
 *
 * scripts/check-i18n.mjs fails the build on Japanese written anywhere but in
 * a `*.i18n.ts(x)` file.
 */

export type Lang = 'ja' | 'en';
export const LANGS: readonly Lang[] = ['ja', 'en'];

/**
 * A word (or a sentence with markup), one that is made from values, or the
 * words for a set of codes (an event's kind → what it is called).
 */
type Word = ReactNode | ((...args: never[]) => ReactNode) | { readonly [code: string]: string };
type Table = { [key: string]: Word };

export interface Words<T extends Table> {
  /** The table in a language. */
  in(lang: Lang): T;
  /** The table in the language my character reads the board in, right now. */
  now(): T;
}

/** The language my character reads the board in, right now. */
export function currentLang(): Lang {
  return asLang(useCharacterStore.getState().getMyCharacter()?.display?.language);
}

/** The language my character reads the board in, as a subscription. */
export function useLang(): Lang {
  // The language alone: any other display choice changing re-renders nothing.
  return asLang(useCharacterStore(s => s.characters.find(c => c.id === s.myCharacterId)?.display?.language));
}

function asLang(v: unknown): Lang {
  return v === 'en' ? 'en' : 'ja';
}

export function defineWords<T extends Table>(t: { ja: T; en: NoInfer<T> }): Words<T> {
  return {
    in: (lang) => t[lang] ?? t.ja,
    now: () => t[currentLang()] ?? t.ja,
  };
}

/** The table in the language my character reads the board in, re-rendering when it changes. */
export function useWords<T extends Table>(words: Words<T>): T {
  return words.in(useLang());
}
