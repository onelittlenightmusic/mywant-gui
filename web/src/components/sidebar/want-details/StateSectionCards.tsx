/** A named group of state fields (Current / Goal / Plan), each drawn as a StateFieldCard. */
import React, { useEffect, useLayoutEffect, useState, useCallback, useMemo, useRef } from 'react';
import { X, LucideIcon } from 'lucide-react';
import { WantCard } from '@/components/dashboard/WantCard/WantCard';
import { StateDef } from '@/types/wantType';
import { ExposeEntry } from '@/components/forms/sections/ExposeSection';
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

import { StateFieldCard } from './StateFieldCard';
import { SectionHeading, type SectionTone } from './SectionHeading';

/** Each kind of state its heading's colour. */
const STATE_TONES: Record<string, SectionTone> = { Current: 'emerald', Goal: 'pink', Plan: 'indigo' };


export const StateSectionCards: React.FC<{
  /** The heading's colour; by its label when not given. */
  tone?: SectionTone;
  entries: [string, unknown][];
  icon: LucideIcon;
  label: string;
  stateDefs?: StateDef[];
  exposes?: ExposeEntry[];
  imports?: Record<string, string>;
  onGoToExpose?: (key?: string) => void;
  onGoToImport?: (key?: string) => void;
  isActive?: boolean;
  /** Up on the top row leaves the grid — see useCardGridNavigation.onExitTop. */
  onExitTop?: () => void;
  /**
   * A card here took the focus by being clicked.
   *
   * The panel steers either its card or its body, never both (see the parent's
   * detailRegion), and until now only the arrow keys ever moved that between
   * them. A click put the ring on a field while the region stayed on the card,
   * so the field looked focused, this grid's input capture stayed switched off
   * — it is gated on isActive, which is the region — and Shift+Enter went to
   * whoever was still listening: the want card above. Saying so here moves the
   * region with the click.
   */
  onFieldFocused?: () => void;
  /** Owning want and the state section these entries came from — passed through
   *  to each field card so it can address an aura mark on itself. */
  wantId?: string;
  wantType?: string;
  section?: string;
  /**
   * A control for this section, on the header line it already has.
   *
   * Clearing the state used to sit in a band of its own at the foot of the
   * panel — 37px and a border for one button, next to the way out, which is
   * both the most expensive space in the panel and the worst neighbour for
   * something destructive. It belongs to the state it erases, so it lives on
   * that section's title row and costs nothing.
   */
  action?: React.ReactNode;
}> = ({ entries, icon: Icon, label, tone, stateDefs, exposes, imports, onGoToExpose, onGoToImport, isActive = true, onExitTop, onFieldFocused, wantId, wantType, section, action }) => {
  const [navFocused, setNavFocused] = useState(-1);
  const [activatedIndex, setActivatedIndex] = useState<number | null>(null);
  // X and Y, held for whichever card is focused. Same shape as activatedIndex:
  // the grid receives the press (it owns the input slot) and the card acts.
  const [nameIndex, setNameIndex] = useState<number | null>(null);
  const [followIndex, setFollowIndex] = useState<number | null>(null);

  const { gridProps: navGridProps } = useCardGridNavigation({
    count: entries.length,
    cols: 3,
    isActive,
    focusedIndex: navFocused,
    setFocusedIndex: setNavFocused,
    // Shift+Enter / gamepad Start opens the focused field's action overlay —
    // the same binding every other card grid uses. Plain Enter is deliberately
    // unbound here: a field card's actions all live in that overlay, so there
    // is no separate "primary" action for confirm to run.
    onContextMenu: (i) => setActivatedIndex(i),
    onButtonX: (i) => setNameIndex(i),
    onYButton: (i) => setFollowIndex(i),
    onExitTop,
    copyValue: (i) => entries[i]?.[1],
  });

  useEffect(() => {
    if (isActive && navFocused < 0 && entries.length > 0) setNavFocused(0);
    if (!isActive) setNavFocused(-1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  return (
    <div>
      <SectionHeading icon={Icon} label={label} tone={tone ?? STATE_TONES[label] ?? 'slate'} count={entries.length} action={action} />
      <div data-card-grid className="grid grid-cols-3 gap-2 sm:gap-3 outline-hidden" {...navGridProps}>
        {entries.map(([k, v], i) => (
          <StateFieldCard key={k} name={k} value={v} stateDefs={stateDefs}
            exposes={exposes} imports={imports}
            nameRequest={nameIndex === i} onNameRequestConsumed={() => setNameIndex(null)}
            followRequest={followIndex === i} onFollowRequestConsumed={() => setFollowIndex(null)}
            onGoToExpose={onGoToExpose} onGoToImport={onGoToImport}
            wantId={wantId} wantType={wantType} section={section}
            isFocused={navFocused === i}
            activated={activatedIndex === i}
            onActivationConsumed={() => setActivatedIndex(null)}
            onFocusRequest={() => { setNavFocused(i); onFieldFocused?.(); }} />
        ))}
      </div>
    </div>
  );
};
