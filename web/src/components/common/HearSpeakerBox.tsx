import { commonWords } from './common.i18n';
import React from 'react';
import { Globe } from 'lucide-react';

/**
 * Whom a want hears and when, as one thing: the speaker's box holding the
 * moment of it heard (its TimingCube) — a moment belongs to the want that
 * says it, so it sits inside, rather than "the want の the moment" laid out
 * in a line. A speaker heard whenever it speaks (off the board, HEAR_OUTSIDE)
 * holds no moment.
 */
export const HearSpeakerBox: React.FC<{
  /** The speaker's colour (solidTypeColor), the box tinted with it. */
  color: string;
  /** The speaker's own cube. */
  speaker: React.ReactNode;
  /** The moment heard (a TimingCube, or an empty slot), none for every moment. */
  timing?: React.ReactNode;
  title?: string;
  className?: string;
}> = ({ color, speaker, timing, title, className }) => (
  <span title={title}
    className={['flex-none inline-flex items-center gap-1 rounded-2xl p-1', className].filter(Boolean).join(' ')}
    style={{
      background: `color-mix(in srgb, ${color} 12%, transparent)`,
      boxShadow: `inset 0 0 0 2px color-mix(in srgb, ${color} 40%, transparent)`,
    }}>
    {speaker}
    {timing}
  </span>
);

/** What comes from off the board, as a speaker: its colour, glyph, name. */
export const OUTSIDE_SPEAKER = { color: '#0284c7', Icon: Globe, get label() { return commonWords.now().outside; }, get description() { return commonWords.now().outsideWhat; } } as const;
