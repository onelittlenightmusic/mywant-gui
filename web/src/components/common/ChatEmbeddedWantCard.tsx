import React from 'react';
import { WantCard } from '@/components/dashboard/WantCard/WantCard';
import { useWantStore } from '@/stores/wantStore';
import { useMarkJump } from '@/components/common/MarkButton';
import { ARCHIVE_LABEL } from '@/utils/wantUtils';
import { ChatWantCard, type ChatCardRef } from '@/components/common/ChatWantCard';

/**
 * The want an answer is about, as the board draws it: its own card (WantCard),
 * live, under the answer in the browser's chat — where there is room for it,
 * unlike a phone's (whose chat shows the want's tile). Pressed, the character
 * goes to the want, as from every card; its controls (suspend, resume) work
 * here as on the board. Deleting is not offered from the chat.
 *
 * A thing, or a want not on the board (archived, gone, not loaded yet), is the
 * small card the engine settled with the answer (ChatWantCard).
 */
export const ChatEmbeddedWantCard: React.FC<{ card: ChatCardRef; compact?: boolean }> = ({ card, compact }) => {
  const want = useWantStore(s => s.wants.find(w => (w.metadata?.id || w.id) === card.id));
  const suspendWant = useWantStore(s => s.suspendWant);
  const resumeWant = useWantStore(s => s.resumeWant);
  const jump = useMarkJump();
  const archived = want?.metadata?.labels?.[ARCHIVE_LABEL] === 'true' || card.status === 'archived';
  if (card.kind !== 'want' || !want || archived) {
    return <ChatWantCard card={card} compact={compact} />;
  }
  const id = want.metadata?.id || want.id || card.id;
  const go = () => jump({ kind: 'want', id, name: want.metadata?.name || card.name });
  return (
    <div
      className="mt-1.5 w-full max-w-[380px]"
      // The thread's own handlers (selecting a line, dragging) stay out of it.
      onMouseDown={e => e.stopPropagation()}
    >
      <WantCard
        want={want}
        selected={false}
        onView={go}
        onEdit={go}
        onDelete={() => {}}
        onSuspend={w => { void suspendWant(w.metadata?.id || w.id || id); }}
        onResume={w => { void resumeWant(w.metadata?.id || w.id || id); }}
        index={0}
        className="scale-100!"
      />
    </div>
  );
};
