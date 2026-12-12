import { useWords } from '@/lib/i18n';
import { detailWords } from './wantDetails.i18n';
import React, { useEffect, useMemo, useState } from 'react';
import { Plus, X, Ear, EarOff, Check, ArrowRight } from 'lucide-react';
import { HEAR_OUTSIDE, type Want, type HearSpec } from '@/types/want';
import type { TimingDef, WantTypeDetailResponse } from '@/types/wantType';
import { apiClient, type WantMurmur } from '@/api/client';
import { useWantStore } from '@/stores/wantStore';
import { useWantTypeStore } from '@/stores/wantTypeStore';
import { TimingCube } from '@/components/common/TimingCube';
import { OUTSIDE_SPEAKER } from '@/components/common/HearSpeakerBox';
import { WantCube, speakerColor } from '@/components/common/WantCube';
import { SayBubble } from '@/components/common/SayBubble';
import { useWantMurmurs, murmurTime } from '@/hooks/useWantMurmurs';
import { classNames } from '@/utils/helpers';
import { SectionGrid, SectionLead, CloudCard, useSettingsPad } from './SectionLead';
import { useCardGridNavigation } from '@/hooks/useCardGridNavigation';

/**
 * Whose murmurs this want hears (spec.hear) — the board's Hear, read and
 * written here too. Each entry is a type it listens to and the moments of it
 * (each a cube, as the timing is drawn everywhere), and who that is now: the
 * engine hears the nearest want of the type within HEAR_RADIUS_CELLS of this
 * one on the board (server/hear.go), so the answer moves when wants do.
 *
 * Added by choosing a type and its moments (the ones it murmurs at); taken
 * away whole. The canvas offers the same when a want is set down beside
 * another, for the one beside it.
 */

/** How far a want hears, in cells (engine server/hear.go HearRadiusCells). */
const HEAR_RADIUS_CELLS = 10;

const idOf = (w: Want) => w.metadata?.id ?? w.id ?? '';
const cellOf = (w: Want | undefined) => {
  const x = Number(w?.metadata?.annotations?.['mywant.io/canvas-x']);
  const y = Number(w?.metadata?.annotations?.['mywant.io/canvas-y']);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
};

/** What comes from outside, by what it holds (want-spec OutsideTiming*):
 *  heard as an outside murmur's timings. */
const OUTSIDE_TIMINGS: TimingDef[] = [
  { name: 'text', get description() { return detailWords.now().text; }, icon: 'type' },
  { name: 'url', get description() { return detailWords.now().link; }, icon: 'link' },
  { name: 'photo', get description() { return detailWords.now().photo; }, icon: 'image' },
];

/** The timings a type murmurs at by default — what another want can hear. */
const heardTimings = (def: WantTypeDetailResponse | null | undefined): TimingDef[] =>
  (def?.timings ?? []).filter(t => t.murmur || t.notify);

/** A type's definition, read once (the client keeps it). */
function useTypeDef(type: string | undefined): WantTypeDetailResponse | null {
  const [def, setDef] = useState<WantTypeDetailResponse | null>(() => (type && apiClient.cachedWantType(type)) || null);
  useEffect(() => {
    if (!type) { setDef(null); return; }
    let live = true;
    apiClient.getWantType(type).then(d => { if (live) setDef(d); }).catch(() => {});
    return () => { live = false; };
  }, [type]);
  return def;
}

/** What hearing with no timings named hears: every moment the type murmurs at. */
const allTimings = () => detailWords.now().allTimings;

const kindLabel = (kind: string): string | undefined =>
  ({ say: detailWords.now().kindSay, propose: detailWords.now().kindPropose, act: detailWords.now().kindAct } as Record<string, string>)[kind];

/**
 * One moment it hears, as the board's Hear bubble says it: this want, the one
 * it hears, the moment — three cubes — then what it is and what this want does
 * with it. Who "the one it hears" is, is worked out as the engine does: the
 * nearest of the type within the radius, now.
 */
const HearRow: React.FC<{ hearer: Want; entry: HearSpec; timing: TimingDef | null; onRemove: () => void; onEdit: () => void; heardMurmurs: WantMurmur[]; focused?: boolean }> = ({
  hearer, entry, timing, onRemove, onEdit, heardMurmurs, focused,
}) => {
  const tr = useWords(detailWords);
  const types = useWantTypeStore(s => s.wantTypes);
  const wants = useWantStore(s => s.wants);
  const outside = entry.type === HEAR_OUTSIDE;
  const speakerDef = useTypeDef(outside ? undefined : entry.type);
  const hearerDef = useTypeDef(hearer.metadata?.type);
  const categoryOf = (type: string, def?: WantTypeDetailResponse | null) =>
    types.find(t => t.name === type)?.category ?? def?.metadata?.category ?? '';
  const speakerCategory = categoryOf(entry.type, speakerDef);

  const heard = useMemo(() => {
    const here = cellOf(hearer);
    if (outside) return undefined;
    const of = wants.filter(w => w.metadata?.type === entry.type && idOf(w) !== idOf(hearer));
    if (!here) return of[0];
    return of
      .map(w => ({ w, c: cellOf(w) }))
      .filter((x): x is { w: Want; c: { x: number; y: number } } => !!x.c)
      .map(x => ({ w: x.w, d: Math.hypot(x.c.x - here.x, x.c.y - here.y) }))
      .filter(x => x.d <= HEAR_RADIUS_CELLS)
      .sort((a, b) => a.d - b.d)[0]?.w;
  }, [hearer, wants, entry.type, outside]);

  const typeTitle = outside ? OUTSIDE_SPEAKER.label : types.find(t => t.name === entry.type)?.title ?? entry.type;
  const what = outside
    ? (timing ? tr.outsideTiming(timing.description || timing.name) : OUTSIDE_SPEAKER.description)
    : timing?.description || timing?.name || allTimings();
  const hearing = (hearerDef as { hearing?: { kind?: string; description?: string } } | null)?.hearing;
  const action = hearing?.description || tr.replyOnce;
  const kind = kindLabel(hearing?.kind ?? 'say') ?? hearing?.kind;

  // What it last heard of this moment: from that type (or from outside), at
  // this timing (any, hearing every one).
  const last = heardMurmurs.find(m => {
    const from = m.spec?.from;
    const fromIt = outside ? from?.kind === 'Outside' : from?.type === entry.type;
    return fromIt && (!timing || (m.spec?.timings ?? []).includes(timing.name));
  });
  const color = speakerColor(entry.type, speakerCategory);

  return (
    // Someone else's words, thought: a cloud (as a murmur is drawn in the
    // chat), its trail out toward them — the speaker, on the corner of what is
    // heard — the want with its ear leading.
    <CloudCard className="group" focused={focused}
      title={outside ? OUTSIDE_SPEAKER.description : heard ? tr.hearing(heard.metadata?.name ?? '') : tr.noneNear(HEAR_RADIUS_CELLS, typeTitle)}>
      <span className="relative flex-none">
        <TimingCube icon={timing?.icon} color={color} size={48} label={timing || outside ? undefined : 'all'} title={timing?.description ?? allTimings()} />
        <span className="absolute -right-2 -top-2">
          <WantCube type={entry.type} category={speakerCategory} size={22} dim={!outside && !heard}
            title={outside ? OUTSIDE_SPEAKER.label : heard?.metadata?.name ?? typeTitle} />
        </span>
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold leading-tight line-clamp-2 text-gray-900">{what}</div>
        <div className="text-[10px] text-gray-500 truncate flex items-center gap-1"
          title={last?.spec?.text ? `「${last.spec.text}」${murmurTime(last.metadata?.at)}` : undefined}>
          {!outside && !heard ? <><EarOff className="w-2.5 h-2.5" />{tr.notNear(HEAR_RADIUS_CELLS)}</> : `→ ${action}`}
        </div>
        <div className="sr-only">{kind}</div>
      </div>
      {/* The whole cloud opens it to be changed: whom, and when. */}
      <button type="button" onClick={onEdit} aria-label={tr.editHear} title={tr.editHear}
        className="absolute inset-0 z-10 rounded-[1.25rem] cursor-pointer hover:bg-violet-500/5 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-violet-400" />
      <button type="button" onClick={onRemove} aria-label={tr.stopHearing} title={tr.stopHearing}
        className="absolute z-20 -left-1.5 -top-1.5 w-5 h-5 rounded-full bg-white dark:bg-gray-700 shadow ring-1 ring-gray-200 dark:ring-gray-600 text-gray-400 hover:text-rose-600 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity">
        <X className="w-3 h-3" />
      </button>
    </CloudCard>
  );
};

/** One entry of spec.hear, a row per moment it hears (or one for "every murmur"). */
const HearEntryRows: React.FC<{ hearer: Want; entry: HearSpec; onChange: (entry: HearSpec | null) => void; onEdit: () => void; heardMurmurs: WantMurmur[]; base: number; focused: number }> = ({
  hearer, entry, onChange, onEdit, heardMurmurs, base, focused,
}) => {
  const def = useTypeDef(entry.type === HEAR_OUTSIDE ? undefined : entry.type);
  const named = entry.timings ?? [];
  const known = entry.type === HEAR_OUTSIDE ? OUTSIDE_TIMINGS : def?.timings;
  const rows: Array<TimingDef | null> = named.length
    ? named.map(n => known?.find(t => t.name === n) ?? { name: n })
    : [null];
  return (
    <>
      {rows.map((t, k) => (
        <HearRow key={t?.name ?? '*'} hearer={hearer} entry={entry} timing={t} heardMurmurs={heardMurmurs} focused={focused === base + k}
          onEdit={onEdit}
          onRemove={() => {
            const left = named.filter(n => n !== t?.name);
            onChange(t && left.length ? { ...entry, timings: left } : null);
          }} />
      ))}
    </>
  );
};

/** A slot of the row still to be filled: a cube's outline, waiting. */
const EmptyCube: React.FC<{ active?: boolean; label: string; onClick?: () => void; size?: number }> = ({ active, label, onClick, size = 46 }) => (
  <button type="button" onClick={onClick} aria-label={label} title={label}
    className={classNames('flex-none rounded-[22%] border-2 border-dashed flex items-center justify-center text-[10px] font-bold transition-colors',
      active ? 'border-violet-500 text-violet-600 bg-violet-50 dark:bg-violet-900/30 dark:text-violet-300'
        : 'border-gray-300 dark:border-gray-600 text-gray-400')}
    style={{ width: size, height: size + Math.max(3, Math.round(size * 0.1)) }}>
    ?
  </button>
);

/**
 * A new moment to hear, made as a row of the list above is read: this want,
 * then whom it hears, then when — each slot filled in turn, the choices for
 * the slot being filled laid out under it as cubes, the row reading out what
 * it will do as it fills. Whom: the types of the wants on the board, the
 * nearest first (one has to be in earshot to be heard). When: that type's
 * moments, as many as wanted.
 */
const AddHear: React.FC<{ hearer: Want; onAdd: (entry: HearSpec) => void; onCancel: () => void; padActive?: boolean;
  /** One it hears already, opened to be changed: its whom and when chosen. */
  initial?: HearSpec;
}> = ({
  hearer, onAdd, onCancel, padActive = false, initial,
}) => {
  const tr = useWords(detailWords);
  // On the pad: its buttons in the order they are drawn, a row of five; A
  // presses the one lit, B (or up past the top) puts it away.
  const box = React.useRef<HTMLDivElement>(null);
  const [padAt, setPadAt] = useState(-1);
  const [buttons, setButtons] = useState(0);
  const PAD_COLS = 5;
  const buttonsNow = () => Array.from(box.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
  useEffect(() => { setButtons(buttonsNow().length); });
  const { gridProps: padGrid } = useCardGridNavigation({
    count: buttons, cols: PAD_COLS, isActive: padActive, focusedIndex: padAt, setFocusedIndex: setPadAt,
    entry: 'top', onExitTop: onCancel,
    onConfirm: (i) => { buttonsNow()[i]?.click(); setPadAt(0); },
  });
  useEffect(() => {
    buttonsNow().forEach((b, i) => {
      b.classList.toggle('ring-2', i === padAt);
      b.classList.toggle('ring-sky-400', i === padAt);
    });
  });
  const types = useWantTypeStore(s => s.wantTypes);
  const fetchWantTypes = useWantTypeStore(s => s.fetchWantTypes);
  useEffect(() => { if (!types.length) void fetchWantTypes(); }, [types.length, fetchWantTypes]);
  const wants = useWantStore(s => s.wants);
  const hearerType = hearer.metadata?.type ?? '';
  const hearerDef = useTypeDef(hearerType);
  const categoryOf = (type: string) => types.find(t => t.name === type)?.category ?? '';

  // Whom it could hear: each type on the board once, by its nearest want.
  const speakers = useMemo(() => {
    const here = cellOf(hearer);
    const best = new Map<string, { want: Want; d: number }>();
    for (const w of wants) {
      const type = w.metadata?.type;
      if (!type || idOf(w) === idOf(hearer) || w.metadata?.isSystemWant) continue;
      if (types.length && !types.some(t => t.name === type && !t.system_type)) continue;
      const c = cellOf(w);
      const d = here && c ? Math.hypot(c.x - here.x, c.y - here.y) : Infinity;
      const had = best.get(type);
      if (!had || d < had.d) best.set(type, { want: w, d });
    }
    return [...best.entries()].sort((a, b) => a[1].d - b[1].d).map(([type, v]) => ({ type, ...v }));
  }, [wants, hearer, types]);

  const [type, setType] = useState(initial?.type ?? '');
  const outside = type === HEAR_OUTSIDE;
  const def = useTypeDef(type && !outside ? type : undefined);
  const offered = outside ? OUTSIDE_TIMINGS : heardTimings(def);
  const [chosen, setChosen] = useState<string[]>(initial?.timings ?? []);
  // Every moment it murmurs at, now and any it is given later: spec.hear
  // with no timings (engine server/hear.go hearsAt).
  const [all, setAll] = useState(!!initial && initial.type !== HEAR_OUTSIDE && !initial.timings?.length);
  // Another whom: its when chosen afresh (not on first showing one being changed).
  const firstType = React.useRef(true);
  useEffect(() => {
    if (firstType.current) { firstType.current = false; return; }
    setChosen([]); setAll(false);
  }, [type]);
  const step: 'whom' | 'when' = type ? 'when' : 'whom';
  const speaker = speakers.find(sp => sp.type === type);
  const color = speakerColor(type, categoryOf(type));
  const firstTiming = offered.find(t => t.name === chosen[0]);
  const hearing = (hearerDef as { hearing?: { description?: string } } | null)?.hearing;

  return (
    <div {...padGrid} ref={(el) => { (padGrid.ref as React.MutableRefObject<HTMLDivElement | null>).current = el; box.current = el; }}
      className="rounded-2xl p-2 space-y-3 ring-2 ring-violet-300/60 dark:ring-violet-700/60 bg-white/30 dark:bg-white/5 outline-hidden">
      {/* The row, as it will read once filled: the one heard, its bubble
          (the moment heard in it), and this want with its ear — a row of
          the list above, with what is still to choose left open. */}
      <div className="flex items-center gap-2.5">
        {type ? (
          <button type="button" onClick={() => setType('')} title={tr.chooseAgain} className="flex-none">
            <WantCube type={type} category={categoryOf(type)} size={44}
              label={outside ? OUTSIDE_SPEAKER.label : speaker?.want.metadata?.name ?? type} />
          </button>
        ) : <EmptyCube active label={tr.whomToHear} size={44} />}
        <SayBubble tone={outside || all || firstTiming ? 'heard' : 'none'}>
          {type && !(outside && !all && !firstTiming) && (
            all ? <TimingCube color={color} size={30} label="all" title={allTimings()} />
            : firstTiming ? (
              <span className="relative flex-none">
                <TimingCube icon={firstTiming.icon} color={color} size={30} title={firstTiming.description} />
                {chosen.length > 1 && (
                  <span className="absolute -bottom-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center">
                    +{chosen.length - 1}
                  </span>
                )}
              </span>
            ) : <EmptyCube active label={tr.when} size={30} />
          )}
          <div className="flex-1 min-w-0">
            <div className={classNames('text-sm font-bold truncate', outside || all || firstTiming ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400 dark:text-gray-500')}>
              {outside && !firstTiming ? OUTSIDE_SPEAKER.description
                : all ? allTimings()
                : firstTiming ? `${firstTiming.description || firstTiming.name}${chosen.length > 1 ? tr.andMore(chosen.length - 1) : ''}`
                : step === 'whom' ? tr.whose : tr.whenAsk}
            </div>
            <div className="text-[10px] text-gray-400 truncate">→ {hearing?.description || tr.replyOnce}</div>
          </div>
        </SayBubble>
        <ArrowRight className="flex-none w-4 h-4 text-violet-500" aria-hidden />
        <WantCube type={hearerType} category={categoryOf(hearerType)} size={44} label={hearer.metadata?.name} title={hearer.metadata?.name}
          badge={<span className="w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-violet-600"><Ear className="w-3.5 h-3.5" /></span>} />
      </div>

      {/* The choices for the slot being filled. */}
      {step === 'whom' && (
        speakers.length ? (
          <div className="flex flex-wrap gap-2 pl-1">
            {/* Off the board: what is shared to it from another app, say. */}
            <button type="button" onClick={() => setType(HEAR_OUTSIDE)} className="flex flex-col items-center gap-0.5 w-[54px]"
              title={OUTSIDE_SPEAKER.description}>
              <WantCube type={HEAR_OUTSIDE} category="" size={40} />
              <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-full">{OUTSIDE_SPEAKER.label}</span>
            </button>
            {speakers.map(sp => (
              <button key={sp.type} type="button" onClick={() => setType(sp.type)} className="flex flex-col items-center gap-0.5 w-[54px]"
                title={`${sp.want.metadata?.name}（${types.find(t => t.name === sp.type)?.title ?? sp.type}）${Number.isFinite(sp.d) ? tr.cells(sp.d.toFixed(1)) : ''}`}>
                <WantCube type={sp.type} category={categoryOf(sp.type)} size={40} dim={sp.d > HEAR_RADIUS_CELLS} />
                <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-full">{sp.want.metadata?.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pl-1">
            <button type="button" onClick={() => setType(HEAR_OUTSIDE)} className="flex flex-col items-center gap-0.5 w-[54px]"
              title={OUTSIDE_SPEAKER.description}>
              <WantCube type={HEAR_OUTSIDE} category="" size={40} />
              <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-full">{OUTSIDE_SPEAKER.label}</span>
            </button>
            <span className="text-[11px] text-gray-500">{tr.noOtherWants}</span>
          </div>
        )
      )}
      {step === 'when' && (
        offered.length ? (
          <div className="flex flex-wrap gap-2 pl-1">
            <button type="button" aria-pressed={all} title={allTimings()}
              onClick={() => { setAll(a => !a); setChosen([]); }}
              className={classNames('relative flex flex-col items-center gap-0.5 w-[64px] rounded-lg p-0.5', all && 'bg-violet-100 dark:bg-violet-900/40')}>
              <TimingCube color={color} size={40} label="all" />
              <span className="text-[10px] leading-tight text-gray-600 dark:text-gray-300 line-clamp-2 text-center">{allTimings()}</span>
              {all && <Check className="absolute top-0 right-1 w-3.5 h-3.5 text-violet-600" />}
            </button>
            {offered.map(t => {
              const on = chosen.includes(t.name);
              return (
                <button key={t.name} type="button" aria-pressed={on} title={t.description || t.name}
                  onClick={() => { setAll(false); setChosen(prev => (on ? prev.filter(n => n !== t.name) : [...prev, t.name])); }}
                  className={classNames('relative flex flex-col items-center gap-0.5 w-[64px] rounded-lg p-0.5', on && 'bg-violet-100 dark:bg-violet-900/40')}>
                  <TimingCube icon={t.icon} color={color} size={40} label={t.name} />
                  <span className="text-[10px] leading-tight text-gray-600 dark:text-gray-300 line-clamp-2 text-center">{t.description || t.name}</span>
                  {on && <Check className="absolute top-0 right-1 w-3.5 h-3.5 text-violet-600" />}
                </button>
              );
            })}
          </div>
        ) : <div className="text-[11px] text-gray-500 pl-1">{tr.noTimings}</div>
      )}

      {/* Done, or not after all — whichever step it is at. */}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel}
          className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-full bg-white/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300 ring-1 ring-gray-300 dark:ring-gray-600 hover:bg-white">
          <X className="w-3.5 h-3.5" /> {tr.cancel}
        </button>
        {step === 'when' && (
          <button type="button" disabled={!outside && !all && chosen.length === 0}
            onClick={() => onAdd(outside ? (chosen.length && !all ? { type, timings: offered.map(t => t.name).filter(n => chosen.includes(n)) } : { type })
              : all ? { type, nearest: 1 }
              : { type, timings: offered.map(t => t.name).filter(n => chosen.includes(n)), nearest: 1 })}
            className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-full bg-violet-600 text-white disabled:opacity-40">
            {initial ? <Check className="w-3.5 h-3.5" /> : <Ear className="w-3.5 h-3.5" />} {initial ? tr.save : tr.hear}
          </button>
        )}
      </div>
    </div>
  );
};

export const HearSection: React.FC<{
  want: Want;
  hear: HearSpec[];
  onHearChange: (hear: HearSpec[]) => void;
  /** On the pad, as the panel's other grids (useSettingsPad). */
  isActive?: boolean;
  focusRequest?: number;
  onExitTop?: () => void;
  onExitBottom?: () => void;
}> = ({ want, hear, onHearChange, isActive = false, focusRequest, onExitTop, onExitBottom }) => {
  const tr = useWords(detailWords);
  const [adding, setAdding] = useState(false);
  /** The one it hears that is open to be changed (its type), if any. */
  const [editing, setEditing] = useState<string | null>(null);
  const editingEntry = editing ? hear.find(h => h.type === editing) : undefined;
  // Each row the pad walks: an entry per moment it hears (one for every murmur), then the add card.
  const flat = hear.flatMap(h => (h.timings?.length ? h.timings.map(n => ({ entry: h, timing: n as string | null })) : [{ entry: h, timing: null as string | null }]));
  const remove = (i: number) => {
    const r = flat[i];
    if (!r) return;
    const left = (r.entry.timings ?? []).filter(n => n !== r.timing);
    onHearChange(r.timing && left.length
      ? hear.map(x => (x.type === r.entry.type ? { ...r.entry, timings: left } : x))
      : hear.filter(x => x.type !== r.entry.type));
  };
  // Back from adding: the pad on the list again.
  const [back, setBack] = useState(0);
  const endAdding = () => { setAdding(false); setEditing(null); setBack(b => b + 1); };
  const open = adding || !!editingEntry;
  const pad = useSettingsPad<string>({
    count: flat.length + (open ? 0 : 1), isActive: isActive && !open, focusRequest: (focusRequest ?? 0) + back, onExitTop, onExitBottom,
    choicesOf: () => null, atOf: () => undefined, onChoose: () => {},
    onConfirm: (i) => { if (i === flat.length) setAdding(true); else if (flat[i]) setEditing(flat[i].entry.type); },
    onX: (i) => { if (i < flat.length) remove(i); },
    xHint: tr.remove,
  });
  const types = useWantTypeStore(s => s.wantTypes);
  const hearerCategory = types.find(t => t.name === want.metadata?.type)?.category ?? '';
  const heardMurmurs = useWantMurmurs(want.metadata?.id ?? want.id, 'hearer');
  const rows = hear.reduce((n, h) => n + Math.max(1, h.timings?.length ?? 0), 0) + (open ? 0 : 1);
  return (
    <div className="space-y-2">
      <SectionGrid rows={Math.ceil(rows / 2)} gridProps={pad.gridProps}
        lead={<SectionLead role="hear" want={want} typeName={want.metadata?.type} category={hearerCategory} />}>
        {hear.map((h, j) => (
          <HearEntryRows key={h.type} hearer={want} entry={h} heardMurmurs={heardMurmurs} focused={pad.focused}
            base={hear.slice(0, j).reduce((n, x) => n + Math.max(1, x.timings?.length ?? 0), 0)}
            onEdit={() => { setAdding(false); setEditing(h.type); }}
            onChange={(next) => onHearChange(next ? hear.map(x => (x.type === h.type ? next : x)) : hear.filter(x => x.type !== h.type))} />
        ))}
        {!open && (
          <button type="button" onClick={() => setAdding(true)}
            className={classNames('mr-2.5 min-h-[56px] flex items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-xs text-gray-500 dark:text-gray-400 hover:border-gray-400 hover:text-gray-700 dark:hover:text-gray-200',
              pad.focused === flat.length && 'ring-2 ring-sky-400')}>
            <Plus className="w-3.5 h-3.5" /> {tr.addHear}
          </button>
        )}
      </SectionGrid>
      {open ? (
        <AddHear key={editing ?? '+'} hearer={want} padActive={isActive} initial={editingEntry}
          onAdd={(entry) => {
            // Changing one: it is taken out first, then put back as chosen —
            // merged into another it already hears, if whom was changed to that.
            const base = editingEntry ? hear.filter(h => h.type !== editingEntry.type) : hear;
            if (editingEntry && !base.some(h => h.type === entry.type)) {
              onHearChange(hear.map(h => (h.type === editingEntry.type ? entry : h)));
              endAdding();
              return;
            }
            // A type it hears already gains the moments; a new one is added.
            // Every moment (no timings), on either side, is every moment.
            const had = base.find(h => h.type === entry.type);
            const merged = (h: HearSpec): HearSpec => {
              if (!h.timings?.length || !entry.timings?.length) {
                const { timings: _drop, ...rest } = h;
                return rest;
              }
              return { ...h, timings: [...new Set([...h.timings, ...entry.timings])] };
            };
            onHearChange(had
              ? base.map(h => (h.type === entry.type ? merged(h) : h))
              : [...base, entry]);
            endAdding();
          }}
          onCancel={endAdding} />
      ) : null}
    </div>
  );
};
