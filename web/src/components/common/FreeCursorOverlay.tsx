import React from 'react';
import { CursorManIcon } from '@/components/dashboard/CursorManIcon';
import { MY_CHARACTER_SCALE } from '@/components/dashboard/CharacterBadge';
import type { UseGlobalFreeCursorResult } from '@/hooks/useFreeCursorNav';

/**
 * The floating CursorMan-like overlay for the single useGlobalFreeCursor (GlobalFreeCursor in App.tsx), fixed to the
 * viewport; it and its drag-preview frame are moved by the hook each frame, not React state.
 */
export const FreeCursorOverlay: React.FC<Pick<UseGlobalFreeCursorResult, 'cursorRef' | 'highlightRef' | 'active'>> = ({ cursorRef, highlightRef, active }) => {
  if (!active) return null;
  return (
    <>
      <div
        ref={highlightRef}
        className="fixed z-199 pointer-events-none rounded-md opacity-0"
        style={{
          boxSizing: 'border-box',
          borderWidth: 2,
          borderStyle: 'solid',
          transition: 'left .15s cubic-bezier(.4,0,.2,1), top .15s cubic-bezier(.4,0,.2,1), width .15s cubic-bezier(.4,0,.2,1), height .15s cubic-bezier(.4,0,.2,1), opacity .15s ease',
        }}
      />
      <div
        ref={cursorRef}
        data-testid="free-cursor"
        className="fixed left-0 top-0 z-200 pointer-events-none"
        style={{ willChange: 'transform' }}
      >
        <CursorManIcon size={Math.round(28 * MY_CHARACTER_SCALE)} />
      </div>
    </>
  );
};
