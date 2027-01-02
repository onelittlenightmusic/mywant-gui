import { useWords } from '@/lib/i18n';
import { commonWords } from './common.i18n';
import React, { useState } from 'react';
import { ShieldQuestion } from 'lucide-react';
import type { Want } from '@/types/want';
import { apiClient } from '@/api/client';
import { classNames } from '@/utils/helpers';
import { AskPicker, type AskQuestion } from './AskPicker';

/** What a character asks — its mouth's mind_waiting (engine types/agent_mind_ask.go): what it wants to do and
 *  the answers it takes; a want's question put through it (question: its picker) or which of a few wants a
 *  request was (tiles) answered with the words chosen. */
export interface MindWaiting {
  title?: string;
  options?: { id: string; name: string; kind: string }[];
  at?: string;
  question?: AskQuestion;
  tiles?: { name: string; type?: string; summary?: string }[];
}

export function mindWaitingOf(want: Want): MindWaiting | null {
  const current = want.state?.current as Record<string, unknown> | undefined;
  const w = current?.mind_waiting as MindWaiting | null | undefined;
  return w && Array.isArray(w.options) && w.options.length ? w : null;
}

/** The words a button says for an ACP permission option's kind. */
function labelOf(o: { name: string; kind: string }): string {
  switch (o.kind) {
    case 'allow_once': return commonWords.now().allowOnce;
    case 'allow_always': return commonWords.now().allowAlways;
    case 'reject_once': return commonWords.now().rejectOnce;
    case 'reject_always': return commonWords.now().rejectAlways;
    default: return o.name;
  }
}

/**
 * 承認: what the mind is waiting on, with its answers as buttons. Pressed, the
 * answer goes to the mouth's mind_decision; the ask disappears when the mind
 * has taken it (mind_waiting cleared).
 */
export const MindAsk: React.FC<{ want: Want; compact?: boolean }> = ({ want, compact }) => {
  const tr = useWords(commonWords);
  const waiting = mindWaitingOf(want);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = waiting?.at ?? waiting?.title ?? '';
  const [sentFor, setSentFor] = useState('');
  if (!waiting) return null;
  const done = sent !== null && sentFor === key;
  const wantId = want.metadata?.id || want.id || '';

  const answer = async (decision: string) => {
    setSent(decision);
    setSentFor(key);
    setError(null);
    try {
      await apiClient.answerMind(wantId, decision);
    } catch (e) {
      setSent(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const tone = (kind: string) => kind.startsWith('allow')
    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
    : 'bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100';

  return (
    <div
      className={classNames(
        'rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-500/50',
        compact ? 'px-2 py-1.5 text-xs' : 'px-3 py-2 text-sm',
      )}
      role="group"
      aria-label={tr.approval}
    >
      <div className="flex items-start gap-1.5 text-amber-800 dark:text-amber-200">
        <ShieldQuestion className="h-4 w-4 mt-px shrink-0" />
        <span className="font-mono break-all">{waiting.title}</span>
      </div>
      {waiting.question ? (
        <AskPicker ask={waiting.question} hideQuestion compact={compact} className="mt-2"
          onChoose={done ? undefined : said => void answer(said)} />
      ) : (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {waiting.options!.map(o => (
          <button
            key={o.id}
            type="button"
            disabled={done}
            title={o.name}
            onClick={() => void answer(o.id)}
            className={classNames(
              'rounded-md px-2.5 py-1 font-medium transition-colors disabled:opacity-50',
              tone(o.kind),
              done && sent === o.id && 'ring-2 ring-offset-1 ring-amber-500',
            )}
          >
            {labelOf(o)}
          </button>
        ))}
        <button
          type="button"
          disabled={done}
          onClick={() => void answer('cancel')}
          className="rounded-md px-2.5 py-1 text-gray-600 dark:text-gray-300 hover:underline disabled:opacity-50"
        >
          {tr.cancel}
        </button>
      </div>
      )}
      {error && <div className="mt-1 text-red-600 dark:text-red-400">{error}</div>}
    </div>
  );
};
