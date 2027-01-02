import React, { useCallback } from 'react';
import { Want } from '@/types/want';
import { WantCard } from './WantCard';

type WantCardProps = React.ComponentProps<typeof WantCard>;

/**
 * One memoized card slot: the per-want closures (`onView`, `onOpenBalloon`) are bound here with useCallback so the
 * grid passes stable props. Keeps `data-reorder-id` (useReorderableGroup) and `data-flip-key` (useGridMotion).
 */
interface WantGridItemProps extends Omit<WantCardProps, 'onView' | 'onOpenBalloon' | 'children'> {
  wantId: string | undefined;
  childWants?: Want[];
  isKeyboardNavSelected: boolean;
  /** Grid-level view/select handlers; the per-want closure is built here. */
  onViewWant: (want: Want) => void;
  onSelectWant?: (wantId: string) => void;
  onOpenBalloonWant?: (want: Want) => void;
}

const WantGridItemInner: React.FC<WantGridItemProps> = ({
  wantId,
  childWants,
  isKeyboardNavSelected,
  onViewWant,
  onSelectWant,
  onOpenBalloonWant,
  ...cardProps
}) => {
  const { want, isSelectMode } = cardProps;

  const handleView = useCallback(
    (w: Want) => {
      if (isSelectMode && onSelectWant) onSelectWant(w.metadata?.id || w.id || '');
      else onViewWant(w);
    },
    [isSelectMode, onSelectWant, onViewWant],
  );

  const handleOpenBalloon = useCallback(
    () => onOpenBalloonWant?.(want),
    [onOpenBalloonWant, want],
  );

  return (
    <div
      data-want-id={wantId}
      data-reorder-id={wantId}
      data-flip-key={wantId}
      data-keyboard-nav-selected={isKeyboardNavSelected}
      className="transition-all duration-300 ease-out h-full relative"
    >
      <WantCard
        {...cardProps}
        children={childWants}
        onView={handleView}
        onOpenBalloon={onOpenBalloonWant ? handleOpenBalloon : undefined}
      />
    </div>
  );
};

export const WantGridItem = React.memo(WantGridItemInner);
