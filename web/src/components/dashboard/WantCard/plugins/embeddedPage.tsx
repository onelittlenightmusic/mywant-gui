import React, { useContext } from 'react';
import { TileFaceContext } from './registry';

/**
 * A page embedded in a card (Grafana, a note's link, a replay, an embed): on a card the iframe; on the tile up close
 * (TileFaceContext) its screenshot or nothing (WantCardPlugin.tileFace).
 */
export const EmbeddedPage = React.forwardRef<
  HTMLIFrameElement,
  React.IframeHTMLAttributes<HTMLIFrameElement> & {
    /** A screenshot of the page: what the face shows of it. */
    picture?: string;
  }
>(({ picture, ...frame }, ref) => {
  if (useContext(TileFaceContext)) {
    return (
      <div className={`${/\b(absolute|fixed)\b/.test(frame.className ?? '') ? '' : 'relative'} overflow-hidden ${frame.className ?? ''}`} style={frame.style}>
        {picture && <PagePicture shot={picture} />}
      </div>
    );
  }
  return <iframe ref={ref} {...frame} />;
});
EmbeddedPage.displayName = 'EmbeddedPage';

/** A page's screenshot, from the top, filling its box — as a card shows a page it cannot frame. */
export const PagePicture: React.FC<{ shot: string }> = ({ shot }) => (
  <img src={shot} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover object-top" />
);
