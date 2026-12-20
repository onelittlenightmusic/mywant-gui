import { useWords } from '@/lib/i18n';
import { detailWords } from './wantDetails.i18n';
import React from 'react';
import { LayoutGrid, Globe, MessageCircleOff, Footprints } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import type { CapabilityDef } from '@/types/wantType';
import type { AnswerSpec, Want } from '@/types/want';
import { solidTypeColor } from '@/components/dashboard/WantCardFace';
import { SectionGrid, SectionLead, SettingCard, PillTile, WayBadge, OffBadge, useSettingsPad, type CardTone } from './SectionLead';

/** Whom a capability answers: nobody, the wants on the board (the robot is
 *  one), or those and the outside too — a person or another agent alike; or,
 *  one it offers (its suggest), whether it offers it whoever stays on it. */
type Answering = 'none' | 'want' | 'outside' | 'visitor';

/** A capability that answers when asked — not one that only attends to a need. */
export const answersAsked = (c: CapabilityDef) =>
  !!c.returns || !!c.reads?.length || !!c.prompt?.trim() || !!c.skill?.trim();

/** A capability it offers whoever stays on it (its suggest; the server's
 *  want_suggest.go) — searched again, its page opened. */
export const offersVisitor = (c: CapabilityDef) => !!c.suggest?.fact;

/** One the Answer section shows: asked, or offered. */
export const answersShown = (c: CapabilityDef) => answersAsked(c) || offersVisitor(c);

/** The capability as the question it answers: its description's first part,
 *  what it can do taken off — 「これからのゴルフの予約の一覧を答えられる — …」
 *  is asked 「これからのゴルフの予約の一覧は？」. */
const askedAs = (c: CapabilityDef) => {
  const head = (c.description || c.name).split(/\s+[—–-]\s+/)[0].trim().replace(/[。.]$/, '');
  const what = head.replace(/(を|が)?(答えられる|調べられる|検索できる|分かる|わかる|教えられる|読める|見られる)$/, '').trim(); // i18n-ok: the ending of a capability's own description, taken off
  return detailWords.now().askedAs(what || c.name);
};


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
  /** On the pad, as the panel's other grids (useSettingsPad). */
  isActive?: boolean;
  focusRequest?: number;
  onExitTop?: () => void;
  onExitBottom?: () => void;
}> = ({ capabilities, answer, onChange, typeName, category, want, isActive = false, focusRequest, onExitTop, onExitBottom }) => {
  const tr = useWords(detailWords);
  const asked = capabilities.filter(answersAsked);
  const offered = capabilities.filter(c => offersVisitor(c) && !answersAsked(c));
  const caps = [...asked, ...offered];
  const isOffer = (c: CapabilityDef) => offered.includes(c);
  const toVisitor = new Set(answer?.visitor ?? capabilities.filter(offersVisitor).map(c => c.name));
  const cubeColor = solidTypeColor(typeName ?? '', category ?? '');
  const toWants = new Set(answer?.want ?? asked.map(c => c.name));
  const toOutside = new Set(answer?.outside ?? []);
  toOutside.forEach(n => toWants.add(n));

  const answeringBy = (name: string): Answering =>
    offered.some(c => c.name === name) ? (toVisitor.has(name) ? 'visitor' : 'none')
      : toOutside.has(name) ? 'outside' : toWants.has(name) ? 'want' : 'none';

  const choose = (name: string, to: Answering) => {
    if (offered.some(c => c.name === name)) {
      const v = new Set(toVisitor);
      if (to === 'visitor') v.add(name); else v.delete(name);
      onChange({ ...answer, visitor: capabilities.filter(offersVisitor).map(c => c.name).filter(n => v.has(n)) });
      return;
    }
    const w = new Set(toWants);
    const o = new Set(toOutside);
    w.delete(name);
    o.delete(name);
    if (to !== 'none') w.add(name);
    if (to === 'outside') o.add(name);
    // In the type's order; both written, so what is shown is what it holds.
    const ordered = (set: Set<string>) => asked.map(c => c.name).filter(n => set.has(n));
    onChange({ ...answer, want: ordered(w), outside: ordered(o) });
  };

  // Pressed, a card's icon opens the pill of whom it answers (PillTile).
  const choices: Array<{ telling: Answering; label: string; Icon: React.ElementType }> = [
    { telling: 'none', label: tr.answerNone, Icon: MessageCircleOff },
    { telling: 'want', label: tr.answerWant, Icon: LayoutGrid },
    { telling: 'outside', label: tr.answerOutside, Icon: Globe },
  ];
  const offerChoices: Array<{ telling: Answering; label: string; Icon: React.ElementType }> = [
    { telling: 'none', label: tr.offerNone, Icon: MessageCircleOff },
    { telling: 'visitor', label: tr.offerVisitor, Icon: Footprints },
  ];
  const WAY: Record<Answering, { label: string; badge: React.ReactNode; tone: CardTone }> = {
    visitor: { label: tr.offerVisitor, badge: <WayBadge Icon={Footprints} tone="dark" />, tone: 'dark' },
    none: { label: tr.answerNone, badge: <OffBadge />, tone: 'none' },
    want: { label: tr.answerWant, badge: <WayBadge Icon={LayoutGrid} tone="dark" />, tone: 'dark' },
    outside: { label: tr.answerOutside, badge: <WayBadge Icon={Globe} tone="sky" />, tone: 'sky' },
  };

  const pad = useSettingsPad<Answering>({
    count: caps.length, isActive, focusRequest, onExitTop, onExitBottom,
    choicesOf: (i) => (caps[i] && isOffer(caps[i]) ? offerChoices : choices).map(c => c.telling),
    atOf: (i) => (caps[i] ? answeringBy(caps[i].name) : undefined),
    onChoose: (i, to) => { if (caps[i]) choose(caps[i].name, to); },
  });

  return (
    <div className="space-y-2">
      <SectionGrid rows={Math.ceil(caps.length / 2)} gridProps={pad.gridProps}
        lead={<SectionLead role="answer" want={want} typeName={typeName} category={category} />}>
        {caps.map((c, i) => {
          const at = answeringBy(c.name);
          const offer = isOffer(c);
          const way = offer && at === 'none' ? { ...WAY.none, label: tr.offerNone } : WAY[at];
          const onSky = at === 'outside';
          // What it is asked about: the capability's own icon, else what it answers with.
          const icon = c.icon || (offer ? 'footprints' : c.returns ? 'database' : 'message-square-text');
          // An offer, by what it does (its description's first part); asked, by its question.
          const head = offer ? (c.description || c.name).split(/[（(]|\s+[—–-]\s+/)[0].trim() : askedAs(c);
          return (
            <SettingCard key={c.name} tone={way.tone} tail="right"
              title={offer ? `${c.name} · ${tr.offerWhen(c.suggest!.fact)}` : `${c.name} · ${c.returns ? tr.answersWithData : tr.answersWithWords}`}
              focused={pad.focused === i}>
              <PillTile icon={icon} color={cubeColor} dim={at === 'none'} badge={way.badge}
                label={tr.pressToChange(head, way.label)} groupLabel={offer ? tr.whoToOffer : tr.whoToAnswer}
                choices={offer ? offerChoices : choices} at={at} onChoose={to => choose(c.name, to)} onDark={false} {...pad.pillOf(i)} />
              <div className="flex-1 min-w-0">
                <div className={classNames('text-xs font-bold leading-tight line-clamp-2',
                  onSky ? 'text-white' : at === 'none' ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100')}>
                  {head}
                </div>
                <div className={classNames('text-[10px] truncate', onSky ? 'text-sky-100' : 'text-gray-500 dark:text-gray-400')}>
                  {way.label}
                </div>
              </div>
            </SettingCard>
          );
        })}
      </SectionGrid>
      <div className="flex justify-end text-[11px] text-gray-400">
        {answer ? (
          <button type="button" onClick={() => onChange(undefined)} className="underline hover:text-gray-600 dark:hover:text-gray-300">
            {tr.resetToType}
          </button>
        ) : (
          <span>{tr.typeDefaultWant}</span>
        )}
      </div>
    </div>
  );
};
