import { useWords } from '@/lib/i18n';
import { commonWords } from './common.i18n';
import React, { useEffect, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { GlassLens } from '@liquid-glass';
import { FIELD_CARD_SURFACE, FIELD_CARD_HOVER } from '@/design/cards';
import { hostDrawsChoices, useHostChoices, type HostControlItem } from '@/lib/nativeHost';
import { classNames } from '@/utils/helpers';
import { openPage } from '@/lib/openPage';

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
  /** `open`: a page this screen opens when it is chosen (Google's consent screen). */
  choices?: { label: string; recommended?: boolean; open?: string }[];
  /** The set's own replies: お任せ, ひとつずつ決める, あとはお任せ, 決定. */
  replies?: string[];
  picked?: string[];
  /** The set as a whole: each question, and what お任せ would choose. */
  summary?: { question: string; choose?: string[] }[];
}

const DONE = '決定'; // i18n-ok: a reply the server offers, matched as it is

/** A no — it turns down what is asked; a yes goes ahead. */
const isNo = (label: string) => /^(いいえ|いや|no\b|いらない|あとで)/i.test(label.trim()); // i18n-ok: words matched in a reply
const isYes = (label: string) => /^(はい|yes\b|ok\b|お願い)/i.test(label.trim()); // i18n-ok: words matched in a reply

/**
 * Plain replies (はい / いいえ, the robot's offer; any words a reply waits
 * for) as a question for the picker, so every choice is drawn alike.
 */
export function askFromChoices(id: string, choices: string[]): AskQuestion {
  return { id, want: '', question: '', step: 1, total: 1, choices: choices.map(label => ({ label })) };
}
const LEAVE = new Set(['お任せ', 'あとはお任せ']); // i18n-ok: a reply the server offers, matched as it is

/** One answer, drawn as the hamburger menu draws an entry (NavCard): a field
 *  card on the menu's glass, its mark on the left and its words beside it;
 *  the one pointed at under the glass lens. */
const Option: React.FC<{
  label: string;
  mark?: React.ReactNode;
  /** The lens colour where it rests on this one. */
  lens: string;
  lensed: boolean;
  /** Taken (several to choose): its edge says so even without the lens. */
  taken?: boolean;
  recommended?: boolean;
  disabled?: boolean;
  compact?: boolean;
  /** The pad's button that says it, while the question holds the keys. */
  padKey?: 'A' | 'B';
  onPoint: () => void;
  onPress: () => void;
}> = ({ label, mark, lens, lensed, taken, recommended, disabled, compact, padKey, onPoint, onPress }) => {
  const tr = useWords(commonWords);
  return (
  <button
    type="button"
    // A radio for the glass lens to find (GlassLens reads radios): checked is
    // the one pointed at, as in the menu.
    role="radio"
    aria-checked={lensed}
    disabled={disabled}
    title={recommended ? tr.recommendedOf(label) : label}
    onMouseEnter={onPoint}
    onFocus={onPoint}
    onClick={onPress}
    className={classNames(
      'relative flex items-center gap-1.5 rounded-xl font-medium text-left transition-[color,box-shadow]',
      compact ? 'px-2 py-1.5' : 'px-2.5 py-2',
      FIELD_CARD_SURFACE, FIELD_CARD_HOVER,
      'text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white',
      taken && 'border-sky-400! dark:border-sky-500!',
      recommended && !taken && 'border-amber-400! dark:border-amber-500!',
      disabled && 'cursor-default',
    )}
  >
    {/* Where the glass lens rests — hidden while it moves. */}
    {lensed && (
      <span data-glass-highlight aria-hidden className={classNames('absolute inset-0 rounded-xl [[data-glass-moving]_&]:opacity-0', lens)} />
    )}
    {mark && <span className="relative z-20 shrink-0 [&_svg]:h-4 [&_svg]:w-4">{mark}</span>}
    <span className="relative z-20 min-w-0 flex-1 leading-tight wrap-break-word line-clamp-2">{label}</span>
    {padKey && (
      <span aria-hidden className="relative z-20 shrink-0 rounded-full bg-slate-700 px-1.5 text-[0.8em] font-bold leading-[1.5] text-white dark:bg-slate-200 dark:text-slate-900">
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
 * The question as a card: the hamburger menu's body of glass, its answers the
 * menu's entries on it (the recommended edged in amber, a yes marked ✓ in
 * green, a no ✕ in red) with the glass lens on the one pointed at, and the
 * set's replies under a rule as the menu's advanced entries are. Pressing an
 * answer says it; with several to choose, they are taken here and said
 * together with 決定. Not live (answered, or no longer asked): kept as a
 * record, dimmed.
 */
export const AskPicker: React.FC<{
  ask: AskQuestion;
  onChoose?: (said: string) => void;
  /** The question's words are shown above (the bubble, the chat line): not again. */
  hideQuestion?: boolean;
  compact?: boolean;
  className?: string;
  /**
   * The question holds the keys (questionFocusStore): ringed as where the
   * keys are (.mw-walked), the lens on `pointed` — what A says — and A / B
   * on the answers the pad gives. The input itself is the asker's.
   */
  keys?: { pointed: string | null };
}> = ({ ask, onChoose, hideQuestion, compact, className, keys }) => {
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
  // The lens rests on the one pointed at; else the first recommended (or
  // taken), as the menu's rests on where you are.
  const resting = pointed
    ?? keys?.pointed
    ?? choices.find(c => picked.includes(c.label))?.label
    ?? choices.find(c => c.recommended)?.label
    ?? (replies.some(r => LEAVE.has(r)) ? replies.find(r => LEAVE.has(r)) ?? null : null);
  const lensOf = (label: string, reply = false) =>
    !ask.multi && isYes(label) ? 'bg-emerald-100 dark:bg-emerald-900'
      : !ask.multi && isNo(label) ? 'bg-rose-100 dark:bg-rose-900'
      : reply && LEAVE.has(label) ? 'bg-amber-100 dark:bg-amber-900'
      : 'bg-sky-100 dark:bg-sky-900';
  const markOf = (label: string, opt?: { recommended?: boolean; taken?: boolean }) =>
    opt?.taken ? <Check className="text-sky-600" />
      : !ask.multi && isYes(label) ? <Check className="text-emerald-600" />
      : !ask.multi && isNo(label) ? <X className="text-rose-600" />
      : opt?.recommended || LEAVE.has(label) ? <Sparkles className="text-amber-500" />
      : label === DONE ? <Check className="text-sky-600" />
      : null;
  const colsOf = (n: number) => Math.min(Math.max(n, 1), compact ? 2 : 3);
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${colsOf(n)}, minmax(0, 1fr))` });
  // As the app draws them: each answer its words, its mark, what it is.
  const toneOf = (label: string, reply = false) =>
    !ask.multi && isYes(label) ? 'yes' : !ask.multi && isNo(label) ? 'no'
      : LEAVE.has(label) ? 'leave' : label === DONE ? 'done' : reply ? 'reply' : 'choice';
  const iconOf = (label: string, opt?: { recommended?: boolean; taken?: boolean }) =>
    opt?.taken || toneOf(label) === 'yes' || label === DONE ? 'Check'
      : toneOf(label) === 'no' ? 'X'
      : opt?.recommended || LEAVE.has(label) ? 'Sparkles' : undefined;
  // What the pad's A and B say while the question holds the keys.
  const noLabel = choices.find(c => isNo(c.label))?.label;
  const padKeyOf = (label: string): 'A' | 'B' | undefined =>
    !keys ? undefined : label === (keys.pointed ?? resting) ? 'A' : label === noLabel ? 'B' : undefined;
  const nativeChoices: HostControlItem[] = choices.map(c => ({
    id: c.label, label: c.label, tone: toneOf(c.label),
    icon: iconOf(c.label, { recommended: c.recommended, taken: picked.includes(c.label) }),
    active: keys ? c.label === (keys.pointed ?? resting) : picked.includes(c.label) || (!!c.recommended && !picked.length),
    detail: [padKeyOf(c.label), c.recommended ? tr.recommended : undefined].filter(Boolean).join(' · ') || undefined, disabled: !live,
  }));
  const nativeReplies: HostControlItem[] = replies.map(r => ({
    id: r, label: r, tone: toneOf(r, true), icon: iconOf(r),
    disabled: !live || (r === DONE && !picked.length),
  }));

  return (
    <div
      // One body of glass under the answers, as the hamburger menu's: its
      // lens goes to the one pointed at.
      data-glass-host
      role="radiogroup"
      className={classNames(
        'relative isolate mt-2 overflow-hidden rounded-2xl text-left',
        'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[6px_8px_20px_rgba(15,23,42,0.18)]',
        !live && 'opacity-60', compact ? 'text-xs' : 'text-sm', keys && 'mw-walked', className,
      )}
      onMouseLeave={() => setPointed(null)}
      {...stop}
    >
      <GlassLens value={resting ?? ''} />
      {(ask.topic || ask.total > 1 || !hideQuestion) && (
        <div className="px-3 pt-2.5">
          {(ask.topic || ask.total > 1) && (
            <div className="mb-1 flex items-center justify-between gap-2 text-[0.85em] text-slate-500 dark:text-slate-400">
              <span className="truncate">{ask.topic || ask.want}</span>
              {ask.total > 1 && <span className="shrink-0 tabular-nums">{ask.step ? `${ask.step} / ${ask.total}` : tr.nChecks(ask.total)}</span>}
            </div>
          )}
          {!hideQuestion && <p className="font-semibold wrap-break-word text-slate-800 dark:text-slate-100">{ask.question}</p>}
        </div>
      )}

      {ask.step === 0 && ask.summary?.length ? (
        // The set as a whole: what お任せ would choose for each.
        <ul className="space-y-1 px-3 pt-2 text-slate-700 dark:text-slate-200">
          {ask.summary.map((s, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />
              <span className="min-w-0">
                <span className="opacity-80">{s.question}</span>
                <span className="ml-1 font-semibold">{s.choose?.length ? s.choose.join(tr.listSep) : tr.askLater}</span>
              </span>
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
        <div className="grid gap-1.5 p-2" style={cols(choices.length)}>
          {choices.map(c => {
            const taken = picked.includes(c.label);
            return (
              <Option
                key={c.label}
                label={c.label}
                mark={markOf(c.label, { recommended: c.recommended, taken })}
                lens={lensOf(c.label)}
                lensed={resting === c.label}
                taken={taken}
                recommended={c.recommended}
                disabled={!live}
                compact={compact}
                padKey={padKeyOf(c.label)}
                onPoint={() => setPointed(c.label)}
                onPress={() => pick(c.label)}
              />
            );
          })}
        </div>
      )}

      {!hostDrawsChoices && !!replies.length && (
        // The set's own replies, under a rule — as the menu's advanced entries.
        <div className={classNames('grid gap-1.5 p-2', choices.length && 'border-t border-slate-200 dark:border-slate-700')} style={cols(replies.length)}>
          {replies.map(r => (
            <Option
              key={r}
              label={r}
              mark={markOf(r)}
              lens={lensOf(r, true)}
              lensed={resting === r}
              disabled={!live || (r === DONE && !picked.length)}
              compact={compact}
              onPoint={() => setPointed(r)}
              onPress={() => reply(r)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
