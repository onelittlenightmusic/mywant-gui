import { useWords } from '@/lib/i18n';
import { commonWords } from './common.i18n';
import React, { useEffect, useState } from 'react';
import {
  Check, X, Clock, Sparkles, ExternalLink, List, Square, CornerDownLeft, KeyRound, Play, Music,
  Navigation, Eye, BellOff, MapPin, Car, Footprints, type LucideIcon,
} from 'lucide-react';
import { GlassLens } from '@liquid-glass';
import { hostDrawsChoices, useHostChoices, type HostControlItem } from '@/lib/nativeHost';
import { classNames } from '@/utils/helpers';
import { openPage } from '@/lib/openPage';
import { inkForWhite } from '@/design/accentInk';

/** What an answer does, for how it is drawn: `go` is the one to take (filled
 *  with the speaker's colour), `quiet` turns down (words only), `stop` halts
 *  something under way. Unsaid: from its words (はい, いいえ, あとで) and
 *  whether it is recommended. */
export type AskTone = 'go' | 'quiet' | 'stop';

export interface AskChoice {
  label: string;
  recommended?: boolean;
  /** `open`: a page this screen opens when it is chosen (Google's consent screen). */
  open?: string;
  /** Its mark: a Lucide icon name (Check, Clock…) or one of ours (sled). */
  icon?: string;
  /** A smaller line under it: what it does (「Google のページが開きます」). */
  hint?: string;
  tone?: AskTone;
  /** The key that says it besides the pad's A / B (Esc). */
  key?: string;
}

/**
 * A want's question as the robot puts it to the person (the engine's
 * asks.go askView): the same in the robot's bubble on the board and in its
 * chat. Several questions about one thing go together — first the set as a
 * whole (what お任せ would choose), then one at a time — and each may
 * recommend its answer.
 */
export interface AskQuestion {
  id: string;
  topic?: string;
  want: string;
  /** The asking want's id (a choice's page may need to tell it, openPage). */
  want_id?: string;
  question: string;
  /** 1-based; 0 is the set as a whole. */
  step: number;
  total: number;
  multi?: boolean;
  choices?: AskChoice[];
  /** The set's own replies: お任せ, ひとつずつ決める, あとはお任せ, 決定. */
  replies?: string[];
  picked?: string[];
  /** The set as a whole: each question, and what お任せ would choose. */
  summary?: { question: string; choose?: string[] }[];
}

const DONE = '決定'; // i18n-ok: a reply the server offers, matched as it is

/** A no — it turns down what is asked; a yes goes ahead. */
const isNo = (label: string) => /^(いいえ|いや|no\b|いらない|あとで|今はいい)/i.test(label.trim()); // i18n-ok: words matched in a reply
const isYes = (label: string) => /^(はい|yes\b|ok\b|お願い)/i.test(label.trim()); // i18n-ok: words matched in a reply
const isLater = (label: string) => /^(あとで|later\b)/i.test(label.trim()); // i18n-ok: words matched in a reply

/**
 * Plain replies (はい / いいえ, the robot's offer; any words a reply waits
 * for) as a question for the picker, so every choice is drawn alike. A reply
 * may come with its mark and what it does ({label, icon, tone}).
 */
export function askFromChoices(id: string, choices: (string | AskChoice)[]): AskQuestion {
  return { id, want: '', question: '', step: 1, total: 1, choices: choices.map(c => (typeof c === 'string' ? { label: c } : c)) };
}
const LEAVE = new Set(['お任せ', 'あとはお任せ']); // i18n-ok: a reply the server offers, matched as it is

/** A sled, drawn as Lucide draws (24 box, round stroke): a person on runners. */
const Sled: LucideIcon = React.forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (
  <svg ref={ref} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 15h13a3 3 0 0 0 3-3" /><path d="M2 19h17a3 3 0 0 0 3-3" /><path d="M7 15v4M15 15v4" /><circle cx="11" cy="7" r="2.5" /><path d="M8 13l3-3 3 3" />
  </svg>
)) as unknown as LucideIcon;

/** The marks an answer may name. */
const ICONS: Record<string, LucideIcon> = {
  Check, X, Clock, Sparkles, ExternalLink, List, Square, KeyRound, Play, Music, Navigation, Eye, BellOff, MapPin, Car, Footprints,
  sled: Sled, Sled,
};

/** One answer: its mark in a square on the left, its words, a smaller line
 *  under them, the key that says it on the right. */
const Option: React.FC<{
  label: string;
  Icon?: LucideIcon;
  /** No mark: its number, in the same square. */
  n: number;
  hint?: string;
  tone: AskTone | 'plain' | 'on' | 'chosen' | 'faded';
  accent: string;
  /** Pointed at (the glass lens, the pad's A). */
  lensed: boolean;
  /** Several to choose: its box, ticked or not. */
  box?: boolean;
  recommended?: boolean;
  opens?: boolean;
  disabled?: boolean;
  compact?: boolean;
  padKey?: string;
  onPoint: () => void;
  onPress: () => void;
}> = ({ label, Icon, n, hint, tone, accent, lensed, box, recommended, opens, disabled, compact, padKey, onPoint, onPress }) => {
  const tr = useWords(commonWords);
  const fill = inkForWhite(accent);
  const go = tone === 'go';
  const style: React.CSSProperties =
    go ? { background: fill, borderColor: fill, color: '#fff', boxShadow: `0 4px 12px ${fill}47` }
      : tone === 'on' ? { background: `${accent}14`, borderColor: `${accent}88` }
      : {};
  const markStyle: React.CSSProperties =
    go ? { background: 'rgba(255,255,255,0.18)', color: '#fff' }
      : tone === 'on' ? { background: `${accent}22`, color: fill }
      : tone === 'chosen' ? {}
      : {};
  return (
    <button
      type="button"
      // A radio for the glass lens to find (GlassLens reads radios).
      role="radio"
      aria-checked={lensed}
      disabled={disabled}
      title={recommended ? tr.recommendedOf(label) : label}
      onMouseEnter={onPoint}
      onFocus={onPoint}
      onClick={onPress}
      style={style}
      className={classNames(
        'relative flex items-center gap-2 rounded-xl border text-left font-semibold transition-[box-shadow,filter]',
        compact ? 'min-h-9 px-2 py-1.5' : 'min-h-11 px-2.5 py-2',
        go ? 'hover:brightness-110'
          : tone === 'quiet' ? 'border-transparent bg-transparent font-medium text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800/60'
          : tone === 'stop' ? 'border-rose-200 bg-white text-rose-700 dark:border-rose-800 dark:bg-slate-800 dark:text-rose-300'
          : tone === 'chosen' ? 'border-green-300 bg-green-50 text-slate-800 dark:border-green-700 dark:bg-green-950 dark:text-slate-100'
          : tone === 'faded' ? 'border-slate-200 bg-white text-slate-400 opacity-60 dark:border-slate-700 dark:bg-slate-800'
          : 'border-slate-200 bg-white text-slate-800 shadow-[2px_3px_6px_rgba(15,23,42,0.07)] hover:shadow-[3px_4px_10px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
        disabled && 'cursor-default',
      )}
    >
      {/* Where the glass lens rests — hidden while it moves. */}
      {lensed && !go && (
        <span data-glass-highlight aria-hidden className="absolute inset-0 rounded-xl bg-sky-100/70 dark:bg-sky-900/50 [[data-glass-moving]_&]:opacity-0" />
      )}
      {recommended && (
        <span className="absolute -top-2.5 right-2.5 z-30 flex items-center gap-0.5 rounded-full bg-amber-700 px-1.5 text-[10px] font-bold leading-[1.6] text-white">
          <Sparkles className="h-2.5 w-2.5" aria-hidden />{tr.recommended}
        </span>
      )}
      {box !== undefined && (
        <span aria-hidden className={classNames('relative z-20 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px]', !box && 'border-2 border-slate-300 dark:border-slate-600')}
          style={box ? { background: fill, color: '#fff' } : undefined}>
          {box && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
      )}
      <span aria-hidden style={markStyle} className={classNames(
        'relative z-20 flex shrink-0 items-center justify-center rounded-lg',
        compact ? 'h-6 w-6' : 'h-7 w-7',
        tone === 'quiet' ? 'text-slate-500 dark:text-slate-400'
          : tone === 'stop' ? 'bg-rose-50 text-rose-600 dark:bg-rose-900 dark:text-rose-300'
          : tone === 'chosen' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
          : go || tone === 'on' ? ''
          : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
      )}>
        {tone === 'chosen' ? <Check className="h-4 w-4" /> : Icon ? <Icon className="h-4 w-4" /> : <span className="text-[11px] font-bold tabular-nums">{n}</span>}
      </span>
      <span className="relative z-20 min-w-0 flex-1 leading-tight wrap-break-word line-clamp-2">
        {label}
        {hint && <span className={classNames('block text-[0.8em] font-normal', go ? 'opacity-85' : 'text-slate-500 dark:text-slate-400')}>{hint}</span>}
      </span>
      {opens && <ExternalLink aria-hidden className="relative z-20 h-4 w-4 shrink-0 opacity-80" />}
      {padKey && (
        <span aria-hidden className={classNames(
          'relative z-20 shrink-0 rounded-[5px] border px-1.5 text-[0.75em] font-bold leading-[1.5]',
          go ? 'border-white/55 bg-white/15 text-white'
            : tone === 'stop' ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-900 dark:text-rose-200'
            : 'border-slate-300 border-b-2 bg-slate-50 text-slate-600 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200',
        )}>
          {padKey}
        </span>
      )}
    </button>
  );
};

/** Room for answers the app draws as its own buttons (Mac, iPhone:
 *  useHostChoices) — as tall as their rows will be, empty on the page. */
const ROW_H = 40;
const NativeChoices: React.FC<{ items: HostControlItem[]; columns: number; ruled?: boolean; onPress: (id: string) => void }> = ({ items, columns, ruled, onPress }) => {
  const ref = useHostChoices(items, columns, onPress);
  const rows = Math.ceil(items.length / columns);
  return (
    <div
      ref={ref}
      aria-hidden
      className={classNames('p-2', ruled && 'border-t border-slate-200 dark:border-slate-700')}
      style={{ height: rows * ROW_H + (rows - 1) * 6 + 16 }}
    />
  );
};

/**
 * The question as a card of answers. Every answer has its mark (its own, or
 * from its words: はい ✓, いいえ ✕, あとで 🕒; else its number); the one to
 * take is filled with the speaker's colour (`accent`, darkened until white
 * reads on it), turning down is words only, a recommended one carries an
 * おすすめ tag. With several to choose each has its box, and 決定 says how
 * many. A set of questions shows where it is as a row of dots. Pressing an
 * answer says it. Not live: kept as a record — what was answered (`answered`)
 * ticked in green, the rest faded.
 */
export const AskPicker: React.FC<{
  ask: AskQuestion;
  onChoose?: (said: string) => void;
  /** The question's words are shown above (the bubble, the chat line): not again. */
  hideQuestion?: boolean;
  compact?: boolean;
  className?: string;
  /** The speaker's colour: what to take is filled with it. */
  accent?: string;
  /** Answered (not live): with what — kept ticked. */
  answered?: string;
  /**
   * The question holds the keys (questionFocusStore): ringed as where the
   * keys are (.mw-walked), the lens on `pointed` — what A says — and A / B
   * on the answers the pad gives. The input itself is the asker's.
   */
  keys?: { pointed: string | null };
}> = ({ ask, onChoose, hideQuestion, compact, className, accent = '#2563eb', answered, keys }) => {
  const tr = useWords(commonWords);
  const live = !!onChoose;
  const [picked, setPicked] = useState<string[]>(ask.picked ?? []);
  const [pointed, setPointed] = useState<string | null>(null);
  // A new question (the next of the set) starts with nothing taken.
  useEffect(() => { setPicked(ask.picked ?? []); setPointed(null); }, [ask.id, ask.step]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (words: string) => { if (onChoose) onChoose(words); };
  const pick = (label: string) => {
    // Opened here, in the press itself — a browser lets a page open only so.
    const page = live && ask.choices?.find(c => c.label === label)?.open;
    if (page) openPage(page, ask.want_id);
    if (!ask.multi) { say(label); return; }
    setPicked(p => (p.includes(label) ? p.filter(x => x !== label) : [...p, label]));
  };
  const reply = (r: string) => {
    if (r === DONE) { if (picked.length) say(`${picked.join('、')} ${DONE}`); return; }
    say(r);
  };
  const stop = { onMouseDown: (e: React.MouseEvent) => e.stopPropagation(), onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };

  // A no first, as every yes / no on the board has it.
  const choices = [...(ask.choices ?? [])].sort((a, b) => Number(isNo(b.label)) - Number(isNo(a.label)));
  const replies = ask.replies ?? [];
  const resting = pointed
    ?? keys?.pointed
    ?? choices.find(c => picked.includes(c.label))?.label
    ?? choices.find(c => c.recommended)?.label
    ?? (replies.some(r => LEAVE.has(r)) ? replies.find(r => LEAVE.has(r)) ?? null : null);

  // What each answer is: said, else from its words.
  const toneOf = (c: AskChoice): AskTone | 'plain' =>
    c.tone ?? (ask.multi ? 'plain' : isYes(c.label) || c.recommended ? 'go' : isNo(c.label) ? 'quiet' : 'plain');
  const iconOf = (c: AskChoice): string | undefined =>
    c.icon ?? (ask.multi ? undefined : isLater(c.label) ? 'Clock' : isNo(c.label) ? 'X' : c.open ? 'KeyRound'
      : isYes(c.label) || toneOf(c) === 'go' ? 'Check' : toneOf(c) === 'quiet' ? 'X' : undefined);
  const replyChoice = (r: string): AskChoice =>
    // Filled only when there is no answer of the question's own to take (the
    // set as a whole): beside the answers it is a way out, not the one to take.
    LEAVE.has(r) ? { label: r, icon: 'Sparkles', tone: choices.length ? undefined : 'go' } : r === DONE ? { label: r, icon: 'Check', tone: 'go' } : { label: r, icon: 'List' };
  const goes = choices.filter(c => toneOf(c) === 'go').length;
  // Two answers, one to take: the one to take a little wider.
  const colsOf = (n: number) => Math.min(Math.max(n, 1), compact ? 2 : 3);
  const cols = (list: AskChoice[], tones: (c: AskChoice) => string) =>
    list.length === 2 && tones(list[0]) === 'quiet' && tones(list[1]) === 'go'
      ? { gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.4fr)' }
      : { gridTemplateColumns: `repeat(${colsOf(list.length)}, minmax(0, 1fr))` };
  const record = !live && !!answered;
  const optionTone = (c: AskChoice, taken: boolean): React.ComponentProps<typeof Option>['tone'] =>
    record ? (c.label === answered ? 'chosen' : 'faded') : taken ? 'on' : toneOf(c);
  // Not A / B: which answer the keys are on is the lens; only a key of its
  // own (Esc) is written on it.
  const padKeyOf = (c: AskChoice): string | undefined => c.key;
  // As the app draws them: each answer its words, its mark, what it is.
  const nativeTone = (c: AskChoice) => {
    const t = toneOf(c);
    return t === 'go' ? 'yes' : t === 'quiet' ? 'no' : t === 'stop' ? 'no' : LEAVE.has(c.label) ? 'leave' : c.label === DONE ? 'done' : 'choice';
  };
  const goInk = inkForWhite(accent);
  const nativeLook = (c: AskChoice, taken: boolean): HostControlItem['look'] => {
    const t = optionTone(c, taken);
    return t === 'plain' || t === 'go' || t === 'quiet' || t === 'stop' || t === 'on' || t === 'chosen' || t === 'faded' ? t : 'plain';
  };
  const nativeChoices: HostControlItem[] = choices.map((c, i) => ({
    id: c.label, label: c.label, tone: nativeTone(c), look: nativeLook(c, picked.includes(c.label)), color: goInk,
    icon: picked.includes(c.label) || (record && c.label === answered) ? 'Check' : iconOf(c),
    mark: iconOf(c) || picked.includes(c.label) ? undefined : String(i + 1),
    tag: c.recommended && !record ? tr.recommended : undefined,
    active: keys ? c.label === (keys.pointed ?? resting) : picked.includes(c.label) || (!!c.recommended && !picked.length),
    detail: [padKeyOf(c), c.hint, c.recommended ? tr.recommended : undefined].filter(Boolean).join(' · ') || undefined, disabled: !live,
  }));
  const nativeReplies: HostControlItem[] = replies.map(r => {
    const c = replyChoice(r);
    return { id: r, label: r === DONE && picked.length ? `${r}（${picked.length}）` : r, tone: nativeTone(c), icon: c.icon,
      look: record ? 'faded' : (c.tone ?? 'plain'), color: goInk, disabled: !live || (r === DONE && !picked.length) };
  });
  const done = replies.includes(DONE);
  const others = replies.filter(r => r !== DONE);

  return (
    <div
      // One body of glass under the answers: its lens goes to the one pointed at.
      data-glass-host
      role="radiogroup"
      className={classNames(
        'relative isolate mt-2 overflow-hidden rounded-2xl text-left',
        'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[6px_8px_20px_rgba(15,23,42,0.14)]',
        !live && !record && 'opacity-60', compact ? 'text-xs' : 'text-sm', keys && 'mw-walked', className,
      )}
      onMouseLeave={() => setPointed(null)}
      {...stop}
    >
      <GlassLens value={resting ?? ''} />
      {record && (
        <div className="flex items-center gap-1.5 px-3 pt-2.5 text-[0.85em] font-bold text-green-700 dark:text-green-400">
          <Check className="h-3.5 w-3.5" aria-hidden />{tr.answeredWith(answered!)}
        </div>
      )}
      {(ask.topic || ask.total > 1 || !hideQuestion) && (
        <div className="px-3 pt-2.5">
          {(ask.topic || ask.total > 1) && (
            <div className="mb-1 flex items-center gap-2 text-[0.85em] text-slate-500 dark:text-slate-400">
              {ask.total > 1 && (
                // Where in the set: the whole first, then each question.
                <span className="flex items-center gap-1" aria-label={ask.step ? `${ask.step} / ${ask.total}` : tr.nChecks(ask.total)}>
                  {Array.from({ length: ask.total + 1 }, (_, i) => (
                    <span key={i} className={classNames('h-[5px] w-4 rounded-full', i > ask.step && 'bg-slate-300 dark:bg-slate-600')}
                      style={i <= ask.step ? { background: i === ask.step ? inkForWhite(accent) : `${accent}77` } : undefined} />
                  ))}
                </span>
              )}
              <span className="ml-auto truncate">{ask.topic || ask.want}{ask.total > 1 ? ` · ${tr.nChecks(ask.total)}` : ''}</span>
            </div>
          )}
          {!hideQuestion && <p className="font-semibold wrap-break-word text-slate-800 dark:text-slate-100">{ask.question}</p>}
        </div>
      )}

      {ask.step === 0 && ask.summary?.length ? (
        // The set as a whole: what お任せ would choose for each.
        <ul className="grid gap-1.5 px-2 pt-2 text-slate-700 dark:text-slate-200">
          {ask.summary.map((s, i) => (
            <li key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">{i + 1}</span>
              <span className="min-w-0 flex-1 opacity-85">{s.question}</span>
              <span className="shrink-0 font-bold">{s.choose?.length ? s.choose.join(tr.listSep) : tr.askLater}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {hostDrawsChoices && !!choices.length && (
        <NativeChoices items={nativeChoices} columns={colsOf(choices.length)} onPress={pick} />
      )}
      {hostDrawsChoices && !!replies.length && (
        <NativeChoices items={nativeReplies} columns={colsOf(replies.length)} ruled={!!choices.length} onPress={reply} />
      )}
      {!hostDrawsChoices && !!choices.length && (
        <div className="grid gap-2 p-2" style={cols(choices, c => toneOf(c))}>
          {choices.map((c, i) => {
            const taken = picked.includes(c.label);
            const icon = iconOf(c);
            return (
              <Option
                key={c.label}
                label={c.label}
                Icon={icon ? ICONS[icon] : undefined}
                n={i + 1}
                hint={c.hint}
                tone={optionTone(c, taken)}
                accent={accent}
                lensed={!record && resting === c.label && (goes === 0 || toneOf(c) !== 'go')}
                box={ask.multi && !record ? taken : undefined}
                recommended={c.recommended && !record}
                opens={!!c.open && !record}
                disabled={!live}
                compact={compact}
                padKey={record ? undefined : padKeyOf(c)}
                onPoint={() => setPointed(c.label)}
                onPress={() => pick(c.label)}
              />
            );
          })}
        </div>
      )}

      {!hostDrawsChoices && !!others.length && (
        // The set's own replies (お任せ, ひとつずつ決める).
        <div className={classNames('grid gap-2 p-2', choices.length && 'border-t border-slate-200 dark:border-slate-700')}
          style={cols(others.map(replyChoice), c => (c.tone === 'go' ? 'go' : 'plain'))}>
          {[...others].sort((a, b) => Number(LEAVE.has(a)) - Number(LEAVE.has(b))).map((r, i) => {
            const c = replyChoice(r);
            return (
              <Option
                key={r}
                label={r}
                Icon={c.icon ? ICONS[c.icon] : undefined}
                n={i + 1}
                tone={record ? 'faded' : c.tone ?? 'plain'}
                accent={accent}
                lensed={!record && resting === r && c.tone !== 'go'}
                disabled={!live}
                compact={compact}
                padKey={undefined}
                onPoint={() => setPointed(r)}
                onPress={() => reply(r)}
              />
            );
          })}
        </div>
      )}

      {!hostDrawsChoices && done && !record && (
        // Several to choose: how many, and 決定 with the count.
        <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-800">
          <span className="flex-1 pl-1 text-[0.85em] text-slate-600 dark:text-slate-300">{picked.length ? tr.nPicked(picked.length) : tr.pickSome}</span>
          <button
            type="button"
            disabled={!live || !picked.length}
            onClick={() => reply(DONE)}
            className={classNames('flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 font-semibold text-white', !picked.length && 'opacity-50')}
            style={{ background: inkForWhite(accent) }}
          >
            {picked.length ? `${DONE}（${picked.length}）` : DONE}<CornerDownLeft className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
};
