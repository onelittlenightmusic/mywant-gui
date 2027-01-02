import type { ReactNode } from 'react';
// The store itself, not hooks/useDisplaySettings: stores and utilities use
// these words too, and that module subscribes to the store as it loads — an
// import cycle through it would touch the store before it exists.
import { useCharacterStore } from '@/stores/characterStore';

/**
 * The interface's own words in the person's language (their character's `language`); what a want says is the
 * server's (server/translate.go). Tables sit beside their users in `*.i18n.ts(x)`, Japanese first, English with every
 * key (a missing word fails the type check):
 * // CaptureChoiceMenu.i18n.ts
 * export const words = defineWords({
 * ja: { restored: (hub: string) => `${hub} のハブを元に戻しました` },
 * en: { restored: (hub: string) => `Put ${hub}'s hub back` },
 * });
 * const w = useWords(words); say(w.restored(hub));   // outside React: words.now().restored(hub)
 * scripts/check-i18n.mjs fails the build on Japanese outside those files.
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
