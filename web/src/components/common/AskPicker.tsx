import React, { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { GlassButton, GlassCard } from '@liquid-glass';
import { classNames } from '@/utils/helpers';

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
  question: string;
  /** 1-based; 0 is the set as a whole. */
  step: number;
  total: number;
  multi?: boolean;
  choices?: { label: string; recommended?: boolean }[];
  /** The set's own replies: お任せ, ひとつずつ決める, あとはお任せ, 決定. */
  replies?: string[];
  picked?: string[];
  /** The set as a whole: each question, and what お任せ would choose. */
  summary?: { question: string; choose?: string[] }[];
}

const DONE = '決定';
const LEAVE = new Set(['お任せ', 'あとはお任せ']);

/**
 * The question as a card of liquid glass: its choices as glass buttons (the
 * recommended marked), the set's replies under them. Pressing a choice says
 * it; with several to choose, they are taken here and said together with 決定.
 * Not live (answered, or no longer asked): kept as a record, dimmed.
 */
export const AskPicker: React.FC<{
  ask: AskQuestion;
  onChoose?: (said: string) => void;
  /** The question's words are shown above (the bubble, the chat line): not again. */
  hideQuestion?: boolean;
  compact?: boolean;
  className?: string;
}> = ({ ask, onChoose, hideQuestion, compact, className }) => {
  const live = !!onChoose;
  const [picked, setPicked] = useState<string[]>(ask.picked ?? []);
  // A new question (the next of the set) starts with nothing taken.
  useEffect(() => { setPicked(ask.picked ?? []); }, [ask.id, ask.step]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (words: string) => { if (onChoose) onChoose(words); };
  const pick = (label: string) => {
    if (!ask.multi) { say(label); return; }
    setPicked(p => (p.includes(label) ? p.filter(x => x !== label) : [...p, label]));
  };
  const reply = (r: string) => {
    if (r === DONE) { if (picked.length) say(`${picked.join('、')} ${DONE}`); return; }
    say(r);
  };
  const size = compact ? 'sm' : 'md';
  const stop = { onMouseDown: (e: React.MouseEvent) => e.stopPropagation(), onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };

  return (
    <GlassCard
      className={classNames('mt-2 rounded-2xl p-3 text-left', !live && 'opacity-60', compact ? 'text-xs' : 'text-sm', className)}
      {...stop}
    >
      {(ask.topic || ask.total > 1) && (
        <div className="mb-1 flex items-center justify-between gap-2 text-[0.85em] opacity-70">
          <span className="truncate">{ask.topic || ask.want}</span>
          {ask.total > 1 && <span className="shrink-0 tabular-nums">{ask.step ? `${ask.step} / ${ask.total}` : `${ask.total}つの確認`}</span>}
        </div>
      )}
      {!hideQuestion && <p className="mb-2 font-semibold wrap-break-word">{ask.question}</p>}

      {ask.step === 0 && ask.summary?.length ? (
        // The set as a whole: what お任せ would choose for each.
        <ul className="mb-2 space-y-1">
          {ask.summary.map((s, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
              <span className="min-w-0">
                <span className="opacity-80">{s.question}</span>
                <span className="ml-1 font-semibold">{s.choose?.length ? s.choose.join('・') : '（あとで聞きます）'}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {!!ask.choices?.length && (
        <div className="flex flex-wrap gap-1.5">
          {ask.choices.map(c => {
            const on = picked.includes(c.label);
            return (
              <GlassButton
                key={c.label}
                size={size}
                disabled={!live}
                material={on ? 'tinted' : 'clear'}
                className={classNames(on && 'bg-sky-500 text-white', c.recommended && !on && 'ring-1 ring-amber-400/80')}
                icon={on ? <Check /> : c.recommended ? <Sparkles /> : undefined}
                aria-pressed={ask.multi ? on : undefined}
                title={c.recommended ? `${c.label}（おすすめ）` : c.label}
                onClick={() => pick(c.label)}
              >
                {c.label}
              </GlassButton>
            );
          })}
        </div>
      )}

      {!!ask.replies?.length && (
        <div className="mt-2 flex flex-wrap justify-end gap-1.5">
          {ask.replies.map(r => (
            <GlassButton
              key={r}
              size={size}
              disabled={!live || (r === DONE && !picked.length)}
              material={LEAVE.has(r) || r === DONE ? 'tinted' : 'clear'}
              className={classNames(LEAVE.has(r) && 'bg-amber-500 text-white', r === DONE && 'bg-sky-600 text-white')}
              icon={LEAVE.has(r) ? <Sparkles /> : r === DONE ? <Check /> : undefined}
              onClick={() => reply(r)}
            >
              {r}
            </GlassButton>
          ))}
        </div>
      )}
    </GlassCard>
  );
};
