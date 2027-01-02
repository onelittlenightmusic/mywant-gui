import { cardWords } from './cards.i18n';
import React from 'react';
import { WantCardPluginProps } from './registry';
import { WantCardLayout } from '../WantCardLayout';
import { CardFrame, CardFrameBadge, CardFrameTitle, CardFrameNote } from '../CardFrame';

/**
 * Every effect card (chime, fireworks, hearts) as one CardFrame: the glyph the eyecatch, the count the detail.
 */
export function makeEffectContentSection(opts: {
  /** The state field holding the count, e.g. "chime_triggers". */
  stateKey: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
  /** What the count is of, in the detail line. */
  label: string;
}): React.FC<WantCardPluginProps> {
  const { stateKey, icon: Icon, color } = opts;

  const Section: React.FC<WantCardPluginProps> = ({ want }) => {
    const raw = want.state?.current?.[stateKey];
    const triggers = typeof raw === 'number' ? raw : 0;

    const content = (
      <CardFrame
        eyecatch={
          <CardFrameBadge
            color={color}
            round
            icon={<Icon className="w-[2em] h-[2em] animate-pulse" style={{ color }} />}
          />
        }
      >
        <CardFrameTitle>
          <span className="tabular-nums" style={{ color }}>{triggers}</span>
          <span className="text-gray-500 dark:text-gray-400">{cardWords.now().times}</span>
        </CardFrameTitle>
        <CardFrameNote>{opts.label}</CardFrameNote>
      </CardFrame>
    );

    return <WantCardLayout content={content} />;
  };

  Section.displayName = `EffectContentSection(${stateKey})`;
  return Section;
}
