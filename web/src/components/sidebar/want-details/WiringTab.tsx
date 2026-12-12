/** The Wiring tab — how this want is joined to the others. */
import React, { useEffect, useLayoutEffect, useState, useCallback, useMemo, useRef } from 'react';
import { LucideIcon, ArrowUpFromLine, ArrowDownToLine, Radio, Folder, Ear, BellRing, MessageCircleReply } from 'lucide-react';
import { HearSection } from './HearSection';
import { TimingsSection } from './TimingsSection';
import { AnswersSection, answersAsked } from './AnswersSection';
import type { AnswerSpec, HearSpec, VoiceSpec } from '@/types/want';
import { updateWantLabels } from '@/utils/wantUtils';
import { ThemeOrderSection } from '@/components/sidebar/ThemeOrderSection';
import { useConstellationStore } from '@/stores/constellationStore';
import { Want } from '@/types/want';
import { classNames } from '@/utils/helpers';
import { WantCard } from '@/components/dashboard/WantCard/WantCard';
import { readDefs } from '@/components/sidebar/DerivedFieldEditor';
import { useWiringMarks } from '@/hooks/useWiringMarks';
import { StateDef } from '@/types/wantType';
import { ExposeSection, ExposeEntry } from '@/components/forms/sections/ExposeSection';
import { ImportSection } from '@/components/forms/sections/ImportSection';
import { SubscriptionSection, type SubscriptionEntry } from '@/components/forms/sections/SubscriptionSection';
import { useWantStore } from '@/stores/wantStore';
import { apiClient } from '@/api/client';
import {
  DetailsSidebar,
  TabContent,
  TabSection,
  TabGrid,
  EmptyState,
  InfoRow,
  TabConfig
} from '../DetailsSidebar';
import { useCardGridNavigation } from '@/hooks/useCardGridNavigation';


// ---------------------------------------------------------------------------
// The Wiring tab — how this want is joined to the others
// ---------------------------------------------------------------------------

/** One half's heading: what it is, and how many of them there are. */
const WiringHeading: React.FC<{ icon: LucideIcon; label: string; count: number; className: string }> = ({
  icon: Icon, label, count, className,
}) => (
  <div className="flex items-center gap-1.5 mb-2">
    <Icon className={classNames('w-3 h-3', className)} />
    <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{label}</span>
    <span className="text-[10px] text-gray-400 dark:text-gray-500">({count})</span>
  </div>
);

/**
 * What comes in, and what goes out — in that order, on one page.
 *
 * Import and Expose were two tabs, and reading a want's wiring meant switching
 * between them and holding one half in your head while looking at the other.
 * They are the two ends of one sentence: values arrive from other wants, this
 * want does something, values leave for other wants. Imports are drawn first
 * because that is the end the value comes from — the same order the field
 * cards' badges read in (see useWiringMarks). The other wants it reads by
 * name (spec.stateSubscriptions — how a battle joins its wants) come in too,
 * so they are drawn next, before Expose.
 *
 * One want-type fetch serves both halves, which is also what the two tabs used
 * to do twice.
 *
 * The arrow keys walk the grids as one: only the one the focus is in
 * captures them, and down off the end of one lands on the next (see
 * useCardGridNavigation's onExitBottom).
 */
export const WiringTab: React.FC<{
  want: Want;
  updateWant: (id: string, req: any) => Promise<void>;
  onWantUpdate?: () => void;
  globalStateKeys?: string[];
  initialImportKey?: string | null;
  onImportKeyConsumed?: () => void;
  initialExposeKey?: string | null;
  onExposeKeyConsumed?: () => void;
  sidebarDetailFocused?: boolean;
  focusRequest?: number;
}> = ({
  want, updateWant, onWantUpdate, globalStateKeys = [],
  initialImportKey, onImportKeyConsumed, initialExposeKey, onExposeKeyConsumed,
  sidebarDetailFocused = false, focusRequest,
}) => {
  const [imports, setImports] = useState<Record<string, string>>(want.spec?.imports ?? {});
  const [exposes, setExposes] = useState<ExposeEntry[]>(want.spec?.exposes ?? []);
  const [wantTypeDef, setWantTypeDef] = useState<import('@/types/wantType').WantTypeDetailResponse | null>(
    () => (want.metadata?.type && apiClient.cachedWantType(want.metadata.type)) || null);

  useEffect(() => { setImports(want.spec?.imports ?? {}); }, [want.spec?.imports]);
  useEffect(() => { setExposes(want.spec?.exposes ?? []); }, [want.spec?.exposes]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionEntry[]>(want.spec?.stateSubscriptions ?? []);
  useEffect(() => { setSubscriptions(want.spec?.stateSubscriptions ?? []); }, [want.spec?.stateSubscriptions]);
  // The other wants, by name — what a subscription can name.
  const allWants = useWantStore(st => st.wants);
  const wantNames = React.useMemo(
    () => allWants.map(w => w.metadata?.name).filter((n): n is string => !!n && n !== want.metadata?.name).sort(),
    [allWants, want.metadata?.name],
  );
  useEffect(() => {
    const typeName = want.metadata?.type;
    if (!typeName) return;
    apiClient.getWantType(typeName).then(def => setWantTypeDef(def)).catch(() => {});
  }, [want.metadata?.type]);

  // Whose murmurs it hears (spec.hear), written as the others here are.
  const [hear, setHear] = useState<HearSpec[]>(want.spec?.hear ?? []);
  useEffect(() => { setHear(want.spec?.hear ?? []); }, [want.spec?.hear]);
  const handleHearChange = useCallback(async (next: HearSpec[]) => {
    const id = want.metadata?.id ?? want.id;
    if (!id) return;
    setHear(next);
    try {
      await updateWant(id, { metadata: want.metadata, spec: { ...want.spec, hear: next } });
      onWantUpdate?.();
    } catch { setHear(want.spec?.hear ?? []); }
  }, [want, updateWant, onWantUpdate]);

  // When it murmurs and notifies (spec.voice); the labels a want chose them in
  // before (murmur / notify) are let go, so there is one place it is said.
  const labels = want.metadata?.labels ?? {};
  const handleVoiceChange = useCallback(async (voice: VoiceSpec | undefined) => {
    const id = want.metadata?.id ?? want.id;
    if (!id) return;
    const { voice: _old, ...rest } = want.spec ?? {};
    try {
      await updateWant(id, { metadata: want.metadata, spec: voice ? { ...rest, voice } : rest });
      const had = want.metadata?.labels ?? {};
      if ('murmur' in had || 'notify' in had) {
        const { murmur: _m, notify: _n, ...kept } = had;
        await updateWantLabels(id, had, kept);
      }
      onWantUpdate?.();
    } catch { /* the want as it was stays shown */ }
  }, [want, updateWant, onWantUpdate]);

  // Whom it answers by its capabilities (spec.answer; undefined: the type's own).
  const handleAnswerChange = useCallback(async (answer: AnswerSpec | undefined) => {
    const id = want.metadata?.id ?? want.id;
    if (!id) return;
    const { answer: _old, ...rest } = want.spec ?? {};
    try {
      await updateWant(id, { metadata: want.metadata, spec: answer ? { ...rest, answer } : rest });
      onWantUpdate?.();
    } catch { /* the want as it was stays shown */ }
  }, [want, updateWant, onWantUpdate]);

  const handleImportsChange = useCallback(async (newImports: Record<string, string>) => {
    const id = want.metadata?.id;
    if (!id) return;
    const old = imports;
    setImports(newImports);
    try {
      await updateWant(id, { metadata: want.metadata, spec: { ...want.spec, imports: newImports } });
      onWantUpdate?.();
    } catch { setImports(old); }
  }, [want, imports, updateWant, onWantUpdate]);

  const handleSubscriptionsChange = useCallback(async (next: SubscriptionEntry[]) => {
    const id = want.metadata?.id;
    if (!id) return;
    const old = subscriptions;
    setSubscriptions(next);
    try {
      await updateWant(id, { metadata: want.metadata, spec: { ...want.spec, stateSubscriptions: next } });
      onWantUpdate?.();
    } catch { setSubscriptions(old); }
  }, [want, subscriptions, updateWant, onWantUpdate]);

  const handleExposesChange = useCallback(async (newExposes: ExposeEntry[]) => {
    const id = want.metadata?.id;
    if (!id) return;
    const old = exposes;
    setExposes(newExposes);
    try {
      await updateWant(id, { metadata: want.metadata, spec: { ...want.spec, exposes: newExposes } });
      onWantUpdate?.();
    } catch { setExposes(old); }
  }, [want, exposes, updateWant, onWantUpdate]);

  // User-custom fields (added via the add-field UI) aren't part of the want type's
  // schema, so they never show up in wantTypeDef.state — merge synthetic entries in
  // so they're selectable in the "add expose" candidate list too.
  const customFieldNames = React.useMemo(() => new Set(readDefs(want).map(d => d.key)), [want]);
  const mergedStateDefs = React.useMemo(() => {
    const schema = wantTypeDef?.state ?? [];
    const schemaNames = new Set(schema.map(s => s.name));
    const custom: StateDef[] = Array.from(customFieldNames)
      .filter(name => !schemaNames.has(name))
      .map(name => ({ name, description: 'User custom field', type: 'string', persistent: true, exposable: false }));
    return [...schema, ...custom];
  }, [wantTypeDef, customFieldNames]);

  /**
   * Which half the keys are in. Two grids on one page cannot both listen, so
   * one holds them at a time and the arrows hand them over at the seam.
   *
   * Each half is nudged to its first card as it takes over — the same request
   * the sidebar makes when a tab is switched into, so arriving by arrow and
   * arriving by tab land the same way.
   */
  const [half, setHalf] = useState<'import' | 'subscribe' | 'expose' | 'timing' | 'answer' | 'hear'>('import');
  const [voiceArrival, setVoiceArrival] = useState(0);
  const [answerArrival, setAnswerArrival] = useState(0);
  const [hearArrival, setHearArrival] = useState(0);
  const [importArrival, setImportArrival] = useState(0);
  const [subscribeArrival, setSubscribeArrival] = useState(0);
  const [exposeArrival, setExposeArrival] = useState(0);
  const base = focusRequest ?? 0;
  // A key asked for from a field card decides which half opens: that is the
  // half the question was about.
  useEffect(() => { if (initialExposeKey) setHalf('expose'); }, [initialExposeKey]);
  useEffect(() => { if (initialImportKey) setHalf('import'); }, [initialImportKey]);

  // What it says, answers and hears: below Expose, in that order, each there
  // only when the type has any.
  const hasTimings = !!wantTypeDef?.timings?.length;
  const hasAnswers = !!wantTypeDef?.capabilities?.some(answersAsked);
  const go = (to: typeof half) => {
    setHalf(to);
    if (to === 'expose') setExposeArrival(t => t + 1);
    else if (to === 'timing') setVoiceArrival(t => t + 1);
    else if (to === 'answer') setAnswerArrival(t => t + 1);
    else if (to === 'hear') setHearArrival(t => t + 1);
  };

  const wantId = want?.metadata?.id ?? want?.id;
  const constellationCount = useConstellationStore(s =>
    new Set(s.constellations.filter(c => !!wantId && c.members.includes(wantId)).map(c => c.name)).size);

  return (
    <div className="h-full overflow-y-auto pt-1 px-3 sm:px-4 pb-3 space-y-4">
      <div>
        <WiringHeading icon={ArrowDownToLine} label="Import" count={Object.keys(imports).length}
          className="text-teal-500 dark:text-teal-400" />
        <ImportSection
          imports={imports}
          onImportsChange={handleImportsChange}
          stateDefs={wantTypeDef?.state}
          globalStateKeys={globalStateKeys}
          initialAddKey={initialImportKey}
          onInitialKeyConsumed={onImportKeyConsumed}
          isActive={sidebarDetailFocused && half === 'import'}
          focusRequest={base + importArrival}
          onExitBottom={() => { setHalf('subscribe'); setSubscribeArrival(t => t + 1); }}
        />
      </div>
      <div>
        <WiringHeading icon={Radio} label="Subscribe" count={subscriptions.length}
          className="text-cyan-500 dark:text-cyan-400" />
        <SubscriptionSection
          subscriptions={subscriptions}
          onSubscriptionsChange={handleSubscriptionsChange}
          wantNames={wantNames}
          isActive={sidebarDetailFocused && half === 'subscribe'}
          focusRequest={base + subscribeArrival}
          onExitTop={() => { setHalf('import'); setImportArrival(t => t + 1); }}
          onExitBottom={() => { setHalf('expose'); setExposeArrival(t => t + 1); }}
        />
      </div>
      <div>
        <WiringHeading icon={ArrowUpFromLine} label="Expose" count={exposes.length}
          className="text-purple-500 dark:text-purple-400" />
        <ExposeSection
          exposes={exposes}
          onExposesChange={handleExposesChange}
          stateDefs={mergedStateDefs}
          customFieldNames={customFieldNames}
          initialAddKey={initialExposeKey}
          onInitialKeyConsumed={onExposeKeyConsumed}
          isActive={sidebarDetailFocused && half === 'expose'}
          focusRequest={base + exposeArrival}
          onExitTop={() => { setHalf('subscribe'); setSubscribeArrival(t => t + 1); }}
          onExitBottom={() => go(hasTimings ? 'timing' : hasAnswers ? 'answer' : 'hear')}
        />
      </div>
      {/* What it says, what it answers and whose words it hears — together:
          the want talking with the others; on the pad below Expose. */}
      {!!wantTypeDef?.timings?.length && (
        <div>
          <WiringHeading icon={BellRing} label="Timing" count={wantTypeDef.timings.length}
            className="text-amber-500 dark:text-amber-400" />
          <TimingsSection timings={wantTypeDef.timings} voice={want.spec?.voice} labels={labels} onChange={handleVoiceChange} want={want}
            typeName={want.metadata?.type} category={wantTypeDef.metadata?.category}
            isActive={sidebarDetailFocused && half === 'timing'} focusRequest={base + voiceArrival}
            onExitTop={() => go('expose')} onExitBottom={() => go(hasAnswers ? 'answer' : 'hear')} />
        </div>
      )}
      {!!wantTypeDef?.capabilities?.some(answersAsked) && (
        <div>
          <WiringHeading icon={MessageCircleReply} label="Answer" count={wantTypeDef.capabilities.filter(answersAsked).length}
            className="text-sky-500 dark:text-sky-400" />
          <AnswersSection capabilities={wantTypeDef.capabilities} answer={want.spec?.answer} onChange={handleAnswerChange} want={want}
            typeName={want.metadata?.type} category={wantTypeDef.metadata?.category}
            isActive={sidebarDetailFocused && half === 'answer'} focusRequest={base + answerArrival}
            onExitTop={() => go(hasTimings ? 'timing' : 'expose')} onExitBottom={() => go('hear')} />
        </div>
      )}
      <div>
        <WiringHeading icon={Ear} label="Hear" count={hear.length}
          className="text-violet-500 dark:text-violet-400" />
        <HearSection want={want} hear={hear} onHearChange={handleHearChange}
          isActive={sidebarDetailFocused && half === 'hear'} focusRequest={base + hearArrival}
          onExitTop={() => go(hasAnswers ? 'answer' : hasTimings ? 'timing' : 'expose')} />
      </div>
      {/* The constellations it is in — the thing panel's Constellations tab,
          about a want: joined, left, ordered here. A tie to other wants and
          things by name, so it is wiring too. Mouse and touch only for now:
          the arrow walk of the halves above does not go on into it. */}
      {wantId && (
        <div>
          <WiringHeading icon={Folder} label="Constellations" count={constellationCount}
            className="text-sky-500 dark:text-sky-400" />
          <ThemeOrderSection wantId={wantId} isActive={false} />
        </div>
      )}
    </div>
  );
};

