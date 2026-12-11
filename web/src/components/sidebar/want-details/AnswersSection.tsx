import React from 'react';
import { MessageCircleOff, LayoutGrid, Globe, CornerDownLeft } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import type { CapabilityDef } from '@/types/wantType';
import type { AnswerSpec, Want } from '@/types/want';
import { TimingCube } from '@/components/common/TimingCube';
import { WantCube } from '@/components/common/WantCube';
import { solidTypeColor } from '@/components/dashboard/WantCardFace';
import { SwipePill } from './TimingsSection';

/** Whom a capability answers: nobody, the wants on the board (the robot is
 *  one), or those and the outside too — a person or another agent alike. */
type Answering = 'none' | 'want' | 'outside';

/** A capability that answers when asked — not one that only attends to a need. */
export const answersAsked = (c: CapabilityDef) =>
  !!c.returns || !!c.reads?.length || !!c.prompt?.trim() || !!c.skill?.trim();

/** The capability as the question it answers: its description's first part,
 *  what it can do taken off — 「これからのゴルフの予約の一覧を答えられる — …」
 *  is asked 「これからのゴルフの予約の一覧は？」. */
const askedAs = (c: CapabilityDef) => {
  const head = (c.description || c.name).split(/\s+[—–-]\s+/)[0].trim().replace(/[。.]$/, '');
  const what = head.replace(/(を|が)?(答えられる|調べられる|検索できる|分かる|わかる|教えられる|読める|見られる)$/, '').trim();
  return `${what || c.name}は？`;
};

/** How asked: by nobody (dashed), by the wants (white), from outside too (sky). */
const ASK_SURFACE: Record<Answering, string> = {
  none: 'bg-white/35 dark:bg-white/5 outline-2 outline-dashed -outline-offset-2 outline-slate-400/60',
  want: 'bg-white dark:bg-gray-800 shadow-xs',
  outside: 'bg-sky-600 text-white shadow-xs',
};
const ASK_TAIL: Record<Answering, string> = {
  none: 'border-l-white/35 dark:border-l-white/5',
  want: 'border-l-white dark:border-l-gray-800',
  outside: 'border-l-sky-600',
};

/**
 * A question put to the want — the other way from what it says (SayBubble):
 * asked by whoever is on its right (the pill: nobody, the wants, the outside
 * too), its tail toward them; the want's answer comes back from its own
 * side, the reply mark and what it answers with (data or words) at the left.
 */
const AskedBubble: React.FC<{ at: Answering; children: React.ReactNode; title?: string }> = ({ at, children, title }) => (
  <div title={title} className={classNames('relative flex-1 min-w-0 flex items-center gap-2 rounded-2xl pl-1.5 pr-2 py-1.5', ASK_SURFACE[at])}>
    <span aria-hidden className={classNames('absolute right-[-7px] top-1/2 mt-[-6px] w-0 h-0 border-y-[6px] border-y-transparent border-l-8', ASK_TAIL[at])} />
    {children}
  </div>
);

/**
 * Whom the want answers by each of its type's capabilities: the want's cube
 * on the left, and for each capability the question it is asked — 「…は？」,
 * from the right, where who may ask stands (答えない, 盤面だけ,
 * ＋エージェント) — with its answer coming back to it: the bubble dashed when
 * nobody may ask, white to the wants, sky when the outside may too.
 * Written to the want's spec.answer — { want: [names], outside: [names] },
 * outside always within want; with neither written, the type's own: every
 * one to the wants, none to the outside.
 */
export const AnswersSection: React.FC<{
  capabilities: CapabilityDef[];
  answer: AnswerSpec | undefined;
  /** The new answer (undefined: back to the type's own). */
  onChange: (answer: AnswerSpec | undefined) => void;
  typeName?: string;
  category?: string;
  want?: Want;
}> = ({ capabilities, answer, onChange, typeName, category, want }) => {
  const caps = capabilities.filter(answersAsked);
  const cubeColor = solidTypeColor(typeName ?? '', category ?? '');
  const toWants = new Set(answer?.want ?? caps.map(c => c.name));
  const toOutside = new Set(answer?.outside ?? []);
  toOutside.forEach(n => toWants.add(n));

  const answeringBy = (name: string): Answering =>
    toOutside.has(name) ? 'outside' : toWants.has(name) ? 'want' : 'none';

  const choose = (name: string, to: Answering) => {
    const w = new Set(toWants);
    const o = new Set(toOutside);
    w.delete(name);
    o.delete(name);
    if (to !== 'none') w.add(name);
    if (to === 'outside') o.add(name);
    // In the type's order; both written, so what is shown is what it holds.
    const ordered = (set: Set<string>) => caps.map(c => c.name).filter(n => set.has(n));
    onChange({ want: ordered(w), outside: ordered(o) });
  };

  const choices: Array<{ telling: Answering; label: string; Icon: React.ElementType }> = [
    { telling: 'none', label: '答えない', Icon: MessageCircleOff },
    { telling: 'want', label: 'want からだけ', Icon: LayoutGrid },
    { telling: 'outside', label: 'want＋外部', Icon: Globe },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        {want && (
          <WantCube type={typeName ?? ''} category={category ?? ''} label={want.metadata?.name} title={want.metadata?.name} size={52} />
        )}
        <div className="flex-1 min-w-0 space-y-2">
          {caps.map(c => {
            const at = answeringBy(c.name);
            const onBlue = at === 'outside';
            const data = !!c.returns;
            return (
              <div key={c.name} className="flex items-center gap-2">
                <AskedBubble at={at} title={c.name}>
                  {/* The want's answer, back toward it: the reply mark on what it answers with. */}
                  <span className={classNames('relative flex-none', at === 'none' && 'opacity-50')}>
                    <TimingCube icon={data ? 'database' : 'message-square-text'} color={cubeColor} size={30}
                      title={data ? 'データで答える' : 'ことばで答える'} />
                    <CornerDownLeft aria-hidden className={classNames('absolute -left-1 -bottom-1 w-3.5 h-3.5 rounded-full p-0.5',
                      onBlue ? 'bg-white text-sky-600' : 'bg-sky-600 text-white')} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className={classNames('text-sm font-bold truncate', onBlue ? 'text-white' : at === 'none' ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100')}>
                      {askedAs(c)}
                    </div>
                    <div className={classNames('text-[11px] truncate', onBlue ? 'text-sky-100' : 'text-gray-500 dark:text-gray-400')}>
                      {at === 'none' ? '聞かれても答えない'
                        : <><span className="font-mono">{c.name}</span>{' · '}{data ? 'データで答える' : 'ことばで答える'}{at === 'outside' ? ' · 外部にも' : ''}</>}
                    </div>
                  </div>
                </AskedBubble>
                {/* Who may ask: standing where the question comes from. */}
                <SwipePill choices={choices} at={at} onChoose={to => choose(c.name, to)} label="どこからの問い合わせに答えるか" />
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex justify-end text-[11px] text-gray-400">
        {answer ? (
          <button type="button" onClick={() => onChange(undefined)} className="underline hover:text-gray-600 dark:hover:text-gray-300">
            type の既定に戻す
          </button>
        ) : (
          <span>type の既定どおり（want からだけ）</span>
        )}
      </div>
    </div>
  );
};
