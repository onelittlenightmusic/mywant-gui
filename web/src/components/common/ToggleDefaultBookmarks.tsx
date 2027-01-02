import React from 'react';
import { ThingDot } from './ThingDot';

interface Mark {
  color: string;
  /** true = marked as the toggle's "on" default, false = "off" default */
  value: boolean;
}

interface ToggleDefaultBookmarksProps {
  marks: Mark[];
  /** Matches the toggle knob's own compact sizing so the marks line up with it */
  compact: boolean;
}

const MARK_H = 11;
const MARK_W = MARK_H * 0.72;

/**
 * Bookmark badges marking which side of a boolean toggle each character set as aura default: on at the on-knob's
 * top right, off at the off-knob's top left; the remembered-value dot's shape.
 */
export const ToggleDefaultBookmarks: React.FC<ToggleDefaultBookmarksProps> = ({ marks, compact }) => {
  if (marks.length === 0) return null;

  const knobSize = compact ? 18 : 22;
  const onKnobLeft = compact ? 23 : 29;
  const offKnobLeft = compact ? 3 : 4;

  const renderGroup = (group: Mark[], on: boolean) =>
    group.map((m, i) => (
      <ThingDot
        key={`${on}-${i}`}
        color={m.color}
        size={MARK_H}
        style={{
          position: 'absolute',
          top: -6,
          left: on
            ? onKnobLeft + knobSize - MARK_W * 0.7 + i * 5
            : offKnobLeft - MARK_W * 0.5 - i * 5,
          pointerEvents: 'none',
        }}
      />
    ));

  return (
    <>
      {renderGroup(marks.filter(m => !m.value), false)}
      {renderGroup(marks.filter(m => m.value), true)}
    </>
  );
};
