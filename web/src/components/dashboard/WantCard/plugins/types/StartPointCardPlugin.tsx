import { useWords } from '@/lib/i18n';
import { cardWords } from '../cards.i18n';
import React from 'react';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';
import { CardFrame, CardFrameBadge, CardFrameTitle, CardFrameNote } from '../../CardFrame';
import { Flag, LogOut } from 'lucide-react';
import { StageJumpButton, readStageTarget } from '../stageJump';

/**
 * Where you came in and the way back (NextStageCardPlugin's pair): back to the portal you walked through; the first
 * stage has no button (rpg_prev_stage_id unset).
 */
const StartPointContentSection: React.FC<WantCardPluginProps> = ({ want, isInnerFocused }) => {
  const tr = useWords(cardWords);
  const { stageId, targetX, targetY } = readStageTarget(want, 'rpg_prev_stage_id');
  const rawLabel = (want.state?.current?.label ?? want.spec?.params?.label);
  const label = typeof rawLabel === 'string' ? rawLabel : '';

  const content = (
    <CardFrame
      eyecatch={
        <CardFrameBadge
          color="#0ea5e9"
          icon={<Flag className="w-[1.8em] h-[1.8em]" strokeWidth={2.5} />}
          caption={tr.startPoint}
        />
      }
    >
      <CardFrameTitle>
        {label || <span className="italic text-gray-400">(unnamed)</span>}
      </CardFrameTitle>
      {stageId
        ? <CardFrameNote>← {stageId} ({targetX}, {targetY})</CardFrameNote>
        : <CardFrameNote>{tr.noWayBack}</CardFrameNote>}

      {stageId && (
        <StageJumpButton
          want={want}
          stageId={stageId}
          targetX={targetX}
          targetY={targetY}
          label={tr.backDownstairs}
          pendingLabel="Going back…"
          icon={<LogOut className="-scale-x-100" />}
          isInnerFocused={isInnerFocused}
        />
      )}
    </CardFrame>
  );

  return <WantCardLayout content={content} />;
};

registerWantCardPlugin({
  types: ['startpoint'],
  ContentSection: StartPointContentSection,
});
