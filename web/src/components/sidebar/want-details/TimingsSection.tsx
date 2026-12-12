import { useWords } from '@/lib/i18n';
import { detailWords } from './wantDetails.i18n';
import React from 'react';
import { BellRing, MessageCircle, MessageCircleOff } from 'lucide-react';
import { SectionGrid, SectionLead, SettingCard, PillTile, WayBadge, OffBadge, useSettingsPad, type CardTone } from './SectionLead';
import { classNames } from '@/utils/helpers';
import type { TimingDef } from '@/types/wantType';
import type { VoiceSpec, Want } from '@/types/want';
import { solidTypeColor } from '@/components/dashboard/WantCardFace';
import { useWantMurmurs, murmurTime } from '@/hooks/useWantMurmurs';

/** The labels a want chose its timings in before spec.voice — still read when
 *  it has none, and let go when it is set (engine core/result_timings.go). */
const MURMUR = 'murmur';
const NOTIFY = 'notify';

/** How a want tells of its answer at a timing: not at all, a murmur on the
 *  board, or a murmur that also goes to the devices as their notification
 *  (one and the same, by one id: read on the board, gone from the devices). */
type Telling = 'none' | 'murmur' | 'notify';

/**
 * When the want tells of its answer: each of its type's timings (a song
 * changing, the album changing, coming near a saved place), each told in one
 * of three ways — なし, つぶやき (its tile's "♪"), つぶやき＋通知 (and the
 * devices' notification). Written to the want's spec.voice — { murmur:
 * [names], notify: [names] }, notify always within murmur; with neither
 * written, the type's own say — shown, and a press makes it the want's own.
 *
 * Drawn as the board says it: the want's own cube on the left, and a bubble
 * from it for each timing — the timing's cube inside, what it said last at
 * it, and the three ways at its end; the bubble dashed when it says nothing
 * there, white for a murmur, blue when it notifies too.
 */
export const TimingsSection: React.FC<{
  timings: TimingDef[];
  voice: VoiceSpec | undefined;
  /** A want's choice as labels held it before spec.voice. */
  labels: Record<string, string>;
  /** The new voice (undefined: back to the type's say). */
  onChange: (voice: VoiceSpec | undefined) => void;
  /** The want's type and its category: each timing's cube is in its colour. */
  typeName?: string;
  category?: string;
  /** The want itself: its cube speaks the bubbles, its murmurs fill them. */
  want?: Want;
  /** On the pad, as the panel's other grids (useSettingsPad). */
  isActive?: boolean;
  focusRequest?: number;
  onExitTop?: () => void;
  onExitBottom?: () => void;
}> = ({ timings, voice, labels, onChange, typeName, category, want, isActive = false, focusRequest, onExitTop, onExitBottom }) => {
  const tr = useWords(detailWords);
  const said = useWantMurmurs(want?.metadata?.id ?? want?.id, 'speaker');
  const lastAt = (name: string) => said.find(m => m.spec?.timings?.includes(name));
  const cubeColor = solidTypeColor(typeName ?? '', category ?? '');
  const chosen = (list: string[] | undefined, key: string, byDefault: (t: TimingDef) => boolean): Set<string> => {
    if (list) return new Set(list);
    const raw = labels[key]?.trim();
    if (!raw) return new Set(timings.filter(byDefault).map(t => t.name));
    const out = new Set<string>();
    for (const name of raw.split(',').map(s => s.trim())) {
      if (name === 'all') timings.forEach(t => out.add(t.name));
      else if (name && name !== 'none') out.add(name);
    }
    return out;
  };
  const murmurAt = chosen(voice?.murmur, MURMUR, t => !!t.murmur);
  const notifyAt = chosen(voice?.notify, NOTIFY, t => !!t.notify);

  // A notice is a murmur too: notified at a timing is told as both.
  const tellingAt = (name: string): Telling =>
    notifyAt.has(name) ? 'notify' : murmurAt.has(name) ? 'murmur' : 'none';

  const choose = (name: string, telling: Telling) => {
    const murmur = new Set(murmurAt);
    const notify = new Set(notifyAt);
    murmur.delete(name);
    notify.delete(name);
    if (telling !== 'none') murmur.add(name);
    if (telling === 'notify') notify.add(name);
    // Notified ones are murmured too, wherever they came from (labels).
    notify.forEach(n => murmur.add(n));
    // In the type's order, so the list reads as the section does. Both lists
    // written, so what is shown is what the want holds.
    const ordered = (set: Set<string>) => timings.map(t => t.name).filter(n => set.has(n));
    onChange({ murmur: ordered(murmur), notify: ordered(notify) });
  };
  const reset = () => onChange(undefined);
  const own = !!voice || MURMUR in labels || NOTIFY in labels;


  // Pressed, a card's icon opens the pill of the ways (PillTile).
  const choices: Array<{ telling: Telling; label: string; Icon: React.ElementType }> = [
    { telling: 'none', label: tr.tellNone, Icon: MessageCircleOff },
    { telling: 'murmur', label: tr.tellMurmur, Icon: MessageCircle },
    { telling: 'notify', label: tr.tellNotify, Icon: BellRing },
  ];
  const WAY: Record<Telling, { label: string; badge: React.ReactNode; tone: CardTone }> = {
    none: { label: tr.wayNone, badge: <OffBadge />, tone: 'none' },
    murmur: { label: tr.wayMurmur, badge: <WayBadge Icon={MessageCircle} tone="dark" />, tone: 'dark' },
    notify: { label: tr.wayNotify, badge: <WayBadge Icon={BellRing} tone="blue" />, tone: 'blue' },
  };

  const pad = useSettingsPad<Telling>({
    count: timings.length, isActive, focusRequest, onExitTop, onExitBottom,
    choicesOf: () => choices.map(c => c.telling),
    atOf: (i) => (timings[i] ? tellingAt(timings[i].name) : undefined),
    onChoose: (i, way2) => { if (timings[i]) choose(timings[i].name, way2); },
  });

  return (
    <div className="space-y-2 pt-2">
      <SectionGrid rows={Math.ceil(timings.length / 2)} gridProps={pad.gridProps}
        lead={<SectionLead role="talk" want={want} typeName={typeName} category={category} hint={tr.iconHint} />}>
        {timings.map((t, i) => {
          const telling = tellingAt(t.name);
          const way = WAY[telling];
          const last = lastAt(t.name);
          const onBlue = telling === 'notify';
          return (
            <SettingCard key={t.name} tone={way.tone} tail="left" title={t.description || t.name} focused={pad.focused === i}>
              <PillTile icon={t.icon} color={cubeColor} dim={telling === 'none'} badge={way.badge}
                label={tr.pressToChange(t.description || t.name, way.label)}
                choices={choices} at={telling} onChoose={way2 => choose(t.name, way2)} onDark={onBlue} {...pad.pillOf(i)} />
              <div className="flex-1 min-w-0">
                <div className={classNames('text-xs font-bold leading-tight line-clamp-2',
                  onBlue ? 'text-white' : telling === 'none' ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100')}>
                  {t.description || t.name}
                </div>
                <div className={classNames('text-[10px] truncate', onBlue ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400')}
                  title={last?.spec?.text ? `「${last.spec.text}」${murmurTime(last.metadata?.at)}` : undefined}>
                  {way.label}
                </div>
              </div>
            </SettingCard>
          );
        })}
      </SectionGrid>
      <div className="flex justify-end text-[11px] text-gray-400">
        {own ? (
          <button type="button" onClick={reset} className="underline hover:text-gray-600 dark:hover:text-gray-300">
            {tr.resetToType}
          </button>
        ) : (
          <span>{tr.typeDefault}</span>
        )}
      </div>
    </div>
  );
};

/**
 * A pill of choices that a finger can slide along as well as press: the one
 * under the finger is lit as it moves, and taken where it is let go. Only a
 * sideways slide is the pill's (touch-action pan-y): one up or down still
 * scrolls the panel.
 */
export function SwipePill<T extends string>({ choices, at, onChoose, onDark, label: groupLabel = detailWords.now().howTo }: {
  choices: Array<{ telling: T; label: string; Icon: React.ElementType }>;
  at: T;
  onChoose: (t: T) => void;
  /** Drawn on a blue bubble: its rest light on it. */
  onDark?: boolean;
  /** What the pill chooses, for a screen reader. */
  label?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [sliding, setSliding] = React.useState<T | null>(null);
  const startX = React.useRef<number | null>(null);
  const moved = React.useRef(false);
  const under = (x: number): T | null => {
    const kids = ref.current ? Array.from(ref.current.children) as HTMLElement[] : [];
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right) return choices[i]?.telling ?? null;
    }
    if (!kids.length) return null;
    // Past either end: the end it went past.
    return x < kids[0].getBoundingClientRect().left ? choices[0].telling : choices[choices.length - 1].telling;
  };
  const shown = sliding ?? at;
  return (
    <div ref={ref} role="radiogroup" aria-label={groupLabel}
      className={classNames('shrink-0 inline-flex rounded-full p-0.5 select-none', onDark ? 'bg-white/20' : 'bg-slate-900/5 dark:bg-white/10')}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={e => {
        startX.current = e.clientX;
        moved.current = false;
      }}
      onPointerMove={e => {
        if (startX.current === null) return;
        if (!moved.current && Math.abs(e.clientX - startX.current) < 6) return;
        if (!moved.current) {
          moved.current = true;
          try { ref.current?.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
        }
        setSliding(under(e.clientX));
      }}
      onPointerUp={e => {
        const slid = moved.current ? under(e.clientX) : null;
        startX.current = null;
        setSliding(null);
        if (slid && slid !== at) onChoose(slid);
      }}
      onPointerCancel={() => { startX.current = null; moved.current = false; setSliding(null); }}
    >
      {choices.map(({ telling, label, Icon }) => {
        const on = shown === telling;
        return (
          <button
            key={telling}
            type="button"
            role="radio"
            aria-checked={at === telling}
            // A slide ends on a button too: its own click is not a second choice.
            onClick={() => { if (!moved.current) onChoose(telling); moved.current = false; }}
            title={telling === 'notify' ? detailWords.now().wayNotify : label}
            aria-label={telling === 'notify' ? detailWords.now().wayNotify : label}
            className={classNames(
              'flex items-center justify-center w-7 h-7 rounded-full transition-colors',
              on
                // Lit on a blue bubble (the choice that made it blue): blue.
                ? classNames('bg-white shadow-xs', onDark ? 'text-blue-600' : 'text-gray-800')
                : onDark ? 'text-white/60 hover:text-white' : 'text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200',
            )}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        );
      })}
    </div>
  );
}
