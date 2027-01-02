import React from 'react';
import { Header } from '@/components/layout/Header';
import { useAppHeaderStore } from '@/stores/appHeaderStore';
import { useExtensionInteract } from '@/extensions/registry';
import { Slot } from '@/extensions/Slot';

/**
 * The single app-root Header in Layout, drawing what the page registered via useAppHeader (nothing before). The
 * interact bubble is wired here from an extension's `interact` (extensions/registry), overriding page props.
 */
export const AppHeaderHost: React.FC = () => {
  const props = useAppHeaderStore(s => s.props);
  const interact = useExtensionInteract();
  // Whatever is waiting on an answer said in the bubble sits over the header,
  // next to the one input box that can give it — see interactOverlay.
  const overlay = interact && <Slot name="interactOverlay" onSay={interact.handleInteractSubmit} />;
  if (!props) return overlay || null;
  return (
    <>
    {overlay}
    <Header
      {...props}
      onInteractSubmit={interact?.handleInteractSubmit}
      isInteractThinking={interact?.isSubmitting}
      hasUnreadReply={interact?.hasUnreadReply}
      onViewReply={interact?.handleViewReply}
    />
    </>
  );
};
