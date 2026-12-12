import { appWords } from '@/lib/app.i18n';
/**
 * A datetime parameter (subType datetime: an instant, RFC3339) is filled in
 * words as a person says them — 明日, 土曜の朝, 明日 9時 — and the server reads
 * them into the instant when the want is made (the engine's ReadWhenWords).
 * These are the form's side of it: the instant shown as it is said, and the
 * words a press on a day or a part of the day puts together.
 */


/** Whether a value is already an instant (RFC3339). */
export function isDatetimeValue(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v.trim());
}

/** An instant as it is said: 明日 11/30(月) 9:00 — null for anything else. */
export function formatDatetimeValue(v: string, now = new Date()): string | null {
  if (!isDatetimeValue(v)) return null;
  const t = new Date(v);
  if (isNaN(t.getTime())) return null;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(t) - day(now)) / 86400000);
  const w = appWords.now();
  const rel = days === 0 ? w.today : days === 1 ? w.tomorrow : days === 2 ? w.dayAfter : '';
  const hm = `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
  return `${rel}${t.getMonth() + 1}/${t.getDate()}(${w.weekdays[t.getDay()]}) ${hm}`;
}

/** The days and parts of a day offered as presses, in the dictionary's words. */
export const WHEN_DAYS = ['今日', '明日', '明後日'] as const; // i18n-ok: the words the server reads a when in
export const WHEN_PARTS = ['朝', '昼', '夕方', '夜'] as const; // i18n-ok: the words the server reads a when in

const ALL_DAYS = ['明々後日', '明後日', '明日', '今日']; // i18n-ok: the words the server reads a when in
const ALL_PARTS = ['今夜', '夕方', '朝', '昼', '夜']; // i18n-ok: the words the server reads a when in
/** A clock time as it may be said: 9:15, 21時, 9時半, 午後3時10分. */
const CLOCK_WORDS = /(午前|午後)?\d{1,2}(:\d{2}|時(半|\d{1,2}分)?)/; // i18n-ok: the words the server reads a when in

/**
 * The words with a clock time put in, in place of a part of the day or a time
 * said before: 「明日の朝」 and 9:15 → 「明日 9:15」. The day stays.
 */
export function composeWhenClock(current: string, hm: string): string {
  let rest = isDatetimeValue(current) ? '' : current.trim();
  const day = ALL_DAYS.find(w => rest.includes(w));
  if (day) rest = rest.replace(day, '');
  for (const p of ALL_PARTS) rest = rest.replace(p, '');
  rest = rest.replace(CLOCK_WORDS, '').replace(/^[\sの]+|[\sの]+$/g, ''); // i18n-ok: the words the server reads a when in
  return [day, rest, hm].filter(Boolean).join(' ');
}

/**
 * An instant as words the server reads back to it, for the clock and the day
 * pills to change: 明日 12:00, 12/20 9:30. Words are kept as they are.
 */
export function wordsOfInstant(v: string, now = new Date()): string {
  if (!isDatetimeValue(v)) return v;
  const t = new Date(v);
  if (isNaN(t.getTime())) return v;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(t) - day(now)) / 86400000);
  const said = days >= 0 && days <= 2 ? WHEN_DAYS[days] : `${t.getMonth() + 1}/${t.getDate()}`;
  return `${said} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
}

/** H:MM, minutes moved by `by` (wrapping round the day). */
export function stepClock(hours: number, minutes: number, by: number): { h: number; m: number } {
  const t = ((hours * 60 + minutes + by) % 1440 + 1440) % 1440;
  return { h: Math.floor(t / 60), m: t % 60 };
}

/**
 * The words with a day or a part of the day put in, in place of the one there:
 * 「明日の朝」 and 夜 pressed → 「明日の夜」. Anything else said (a clock time)
 * stays. An instant already there is started over from.
 */
export function composeWhenWords(current: string, kind: 'day' | 'part', word: string): string {
  let rest = isDatetimeValue(current) ? '' : current.trim();
  const take = (list: string[]) => {
    const found = list.find(w => rest.includes(w));
    if (found) rest = rest.replace(found, '');
    return found;
  };
  // Any other way the day was named goes with it — a weekday, 12/3, 3日後 —
  // or the press would leave two days said, and the first one read.
  const otherDay = /(来週|今週)?の?[日月火水木金土]曜日?|\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}月\d{1,2}日|\d{1,2}\/\d{1,2}|\d{1,2}日後/; // i18n-ok: the words the server reads a when in
  let day = take(ALL_DAYS);
  if (kind === 'day') rest = rest.replace(otherDay, '');
  let part = take(ALL_PARTS);
  // A part of the day pressed sets the time: a clock time said before it goes.
  if (kind === 'part') rest = rest.replace(CLOCK_WORDS, '');
  rest = rest.replace(/^[\sの]+|[\sの]+$/g, ''); // i18n-ok: the words the server reads a when in
  if (kind === 'day') day = word;
  else part = word;
  return [day && part ? `${day}の${part}` : (day ?? part ?? ''), rest].filter(Boolean).join(' '); // i18n-ok: the words the server reads a when in
}
