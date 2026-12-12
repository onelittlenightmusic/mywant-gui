import { useWords } from '@/lib/i18n';
import { detailWords } from './wantDetails.i18n';
import React, { useEffect, useRef, useState } from 'react';
import { CornerDownRight, HelpCircle } from 'lucide-react';
import { apiClient, type ConversationLine } from '@/api/client';
import { Want } from '@/types/want';
import { murmurTime } from '@/hooks/useWantMurmurs';
import { classNames } from '@/utils/helpers';

/**
 * A want's whole conversation, as the server keeps it (one store: its chat,
 * its murmurs, what it was asked by a capability and what it answered, what
 * came from outside) — read as it is, oldest first, nothing put together
 * here. Each kind drawn its own way:
 *   chat     — the chat's own bubbles: said to it on the left, its answer on
 *              the right, filled;
 *   murmur   — what it said at a timing or heard: a thought cloud;
 *   inquiry  — a question by a capability and its answer, a card with the
 *              capability, the answer under it.
 */
const POLL_MS = 4000;

const idOf = (w: Want) => w.metadata?.id ?? w.id ?? '';

const partyName = (p?: { kind?: string; name?: string; id?: string }) =>
  p?.name || p?.id || (p?.kind === 'Outside' ? detailWords.now().outside : '');

export const ConversationView: React.FC<{ want: Want }> = ({ want }) => {
  const tr = useWords(detailWords);
  const id = idOf(want);
  const [lines, setLines] = useState<ConversationLine[] | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    const read = () => apiClient.getWantConversation(id).then(l => { if (live) setLines(l); }).catch(() => {});
    read();
    const t = window.setInterval(read, POLL_MS);
    return () => { live = false; window.clearInterval(t); };
  }, [id]);
  const count = lines?.length ?? 0;
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [count]);

  if (lines === null) return <p className="text-xs text-gray-400 px-1 py-2">{tr.loading}</p>;
  if (lines.length === 0) {
    return <p className="text-xs text-gray-500 dark:text-gray-400 px-1 py-2">{tr.nothingSaid}</p>;
  }
  return (
    <div className="flex flex-col gap-2 py-1">
      {lines.map((l, i) => <Line key={l.murmur.metadata?.id ?? i} line={l} />)}
      <div ref={bottom} />
    </div>
  );
};

const When: React.FC<{ at?: string; right?: boolean }> = ({ at, right }) =>
  at ? <span className={classNames('text-[10px] text-gray-400', right && 'text-right')}>{murmurTime(at)}</span> : null;

/** The Chat tab of a want nobody talks to: its conversation, read only. */
export const ConversationTab: React.FC<{ want: Want }> = ({ want }) => (
  <div className="h-full overflow-y-auto px-4 py-3">
    <ConversationView want={want} />
  </div>
);

const Line: React.FC<{ line: ConversationLine }> = ({ line }) => {
  const tr = useWords(detailWords);
  const m = line.murmur;
  const text = m.spec?.text ?? '';
  const at = m.metadata?.at;
  const who = partyName(m.spec?.from);
  const capability = m.metadata?.labels?.capability;

  switch (line.kind) {
    case 'chat-message':
    case 'chat-response': {
      const right = line.mine;
      return (
        <div className={classNames('flex flex-col max-w-[85%]', right ? 'self-end items-end' : 'self-start items-start')}>
          {!right && who && <span className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 px-1">{who}</span>}
          <div className={classNames(
            'rounded-2xl px-3 py-1.5 text-xs whitespace-pre-wrap wrap-break-word',
            right
              ? 'bg-blue-500 text-white rounded-br-md'
              : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100 rounded-bl-md',
          )}>
            {text}
          </div>
          <When at={at} right={right} />
        </div>
      );
    }
    case 'inquiry':
    case 'answer': {
      const isAnswer = line.kind === 'answer';
      return (
        <div className={classNames(
          'rounded-lg border px-2.5 py-1.5 text-xs',
          isAnswer
            ? 'ml-5 border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40'
            : 'border-amber-200 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/40',
        )}>
          <div className="flex items-center gap-1.5 mb-0.5 text-[10px] text-gray-500 dark:text-gray-400">
            {isAnswer ? <CornerDownRight className="w-3 h-3" /> : <HelpCircle className="w-3 h-3" />}
            <span>{isAnswer ? tr.answered(who) : tr.asked(who)}</span>
            {capability && (
              <span className="rounded-full bg-white/80 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 px-1.5 font-mono">{capability}</span>
            )}
            <span className="ml-auto"><When at={at} /></span>
          </div>
          <div className="whitespace-pre-wrap wrap-break-word text-gray-800 dark:text-gray-200">{text}</div>
        </div>
      );
    }
    default: {
      // Murmurs: thought, not said to anyone — a thought cloud, its trail of
      // little rounds down to whoever thought it (theirs left, its own right).
      const heard = !line.mine;
      const moments = (m.spec?.timings ?? []).filter(t => t !== 'answer');
      return (
        <div className={classNames('flex flex-col max-w-[85%] px-1', heard ? 'self-start items-start' : 'self-end items-end')}>
          {heard && who && (
            <span className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 px-2">
              {line.kind === 'outside' ? tr.fromOutside(who) : who}
            </span>
          )}
          <ThoughtCloud right={!heard}>
            <span className="whitespace-pre-wrap wrap-break-word">{text}</span>
            {/* The moment it was said at — the standard "answer" (every new
                answer) left out, as the engine leaves it out of what it says
                (TimingMoments): it says nothing of which moment this was. */}
            {moments.length ? <span className="ml-1 text-[10px] text-gray-400">{tr.timingList(moments.join(tr.timingSep))}</span> : null}
          </ThoughtCloud>
          <When at={at} right={!heard} />
        </div>
      );
    }
  }
};

/** A thought cloud: a soft, lumpy body (rounds along its top and bottom
 *  edges), and its trail of two little rounds down to the thinker. The rounds
 *  are drawn twice — outlined behind the body, and filled only over it — so
 *  the outline runs around the lumps, not straight under them. */
const LUMPS = [
  'top-[-6px] left-3 w-5 h-5',
  'top-[-8px] left-1/2 -ml-3 w-6 h-6',
  'top-[-6px] right-3 w-5 h-5',
  'bottom-[-6px] left-1/3 w-5 h-5',
  'bottom-[-6px] right-1/4 w-4 h-4',
];
const FILL = 'bg-sky-50 dark:bg-slate-800';
const EDGE = 'border border-sky-200 dark:border-slate-600';
const ThoughtCloud: React.FC<{ right?: boolean; children: React.ReactNode }> = ({ right, children }) => (
  <div className="relative pb-3 pt-1.5">
    <div className="relative">
      {LUMPS.map(l => <span key={l} aria-hidden className={classNames('absolute rounded-full', l, FILL, EDGE)} />)}
      <div className={classNames('relative rounded-[1.25rem] px-3.5 py-2 text-[11px] text-slate-700 dark:text-slate-200', FILL, EDGE)}>
        {LUMPS.map(l => (
          <span key={l} aria-hidden className={classNames('absolute rounded-full', FILL, l)}
            style={{ transform: 'scale(0.82)' }} />
        ))}
        <span className="relative">{children}</span>
      </div>
    </div>
    <span aria-hidden className={classNames('absolute bottom-0.5 w-2.5 h-2.5 rounded-full', FILL, EDGE, right ? 'right-3' : 'left-3')} />
    <span aria-hidden className={classNames('absolute -bottom-1.5 w-1.5 h-1.5 rounded-full', FILL, EDGE, right ? 'right-1' : 'left-1')} />
  </div>
);
