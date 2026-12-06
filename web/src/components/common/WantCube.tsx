import React from 'react';
import { HEAR_OUTSIDE } from '@/types/want';
import { getTypeIcon, getCategoryIcon } from '@/components/dashboard/WantTypeVisuals';
import { solidTypeColor } from '@/components/dashboard/WantCardFace';
import { OUTSIDE_SPEAKER } from '@/components/common/HearSpeakerBox';
import { classNames } from '@/utils/helpers';

/** A speaker's colour: its type's, or off the board's own. */
export const speakerColor = (type: string, category: string) =>
  type === HEAR_OUTSIDE ? OUTSIDE_SPEAKER.color : solidTypeColor(type, category);

/**
 * A want as the board draws it, small: a block of its type's colour with its
 * glyph, a wall below — the one who speaks a timing's bubble, or hears one
 * (a timing's cube, TimingCube, pale beside it). `dim`: not there to be heard
 * just now. `badge`: worn on its top-right corner (the ear of one that hears).
 */
export const WantCube: React.FC<{
  type: string; category: string; label?: string; title?: string; dim?: boolean; size?: number; badge?: React.ReactNode;
}> = ({ type, category, label, title, dim, size = 46, badge }) => {
  const outside = type === HEAR_OUTSIDE;
  const Icon = outside ? OUTSIDE_SPEAKER.Icon : getTypeIcon(type) ?? getCategoryIcon(category);
  const color = speakerColor(type, category);
  const wall = Math.max(3, Math.round(size * 0.1));
  return (
    <span title={title} className={classNames('relative inline-block flex-none', dim && 'opacity-40 grayscale')}
      style={{ width: size, height: size + wall }}>
      <span aria-hidden className="absolute inset-x-0 bottom-0 rounded-[22%]"
        style={{ top: wall, background: `color-mix(in srgb, ${color} 70%, black)` }} />
      <span className="absolute inset-x-0 top-0 rounded-[22%] flex flex-col items-center justify-center gap-0.5 text-white"
        style={{ height: size, background: color }}>
        <Icon style={{ width: size * 0.36, height: size * 0.36 }} strokeWidth={2.2} />
        {label && <span className="font-bold leading-none truncate max-w-[90%]" style={{ fontSize: Math.max(8, size * 0.17) }}>{label}</span>}
      </span>
      {badge && <span className="absolute -top-2 -right-2">{badge}</span>}
    </span>
  );
};
