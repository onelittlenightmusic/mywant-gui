import React from 'react';
import { MinimapFrame, MinimapTile } from './WantMinimap';
import { hostPanelId, hostPanelRoute, hostSheetsOn, useHostSheet, useHostActs, postToHost } from '@/lib/nativeHost';
import { pageOf } from '@/utils/pagePath';

/** One tile of a page's minimap. */
export interface MinimapItem {
  id: string;
  title: string;
  /** The tile's fill — the item's colour, as its card has it. */
  background: string;
  icon: React.ReactNode;
}

/**
 * A page's minimap — the want list's layout (MinimapFrame, MinimapTile), for
 * any page whose items are cards in a grid: things, want types. A press goes
 * to the page's `onPick` (scroll to that card and land on it).
 *
 * In an app on a phone it is the app's own sheet, as every panel is: the page
 * at its own address asked to be its map (`?__panel=__minimap`), whose presses
 * come back to the page underneath as acts. See usePageMinimap.
 */
export const ItemMinimap: React.FC<{
  items: MinimapItem[];
  selectedId: string | null;
  map: PageMinimap;
}> = ({ items, selectedId, map }) => {
  if (!map.drawHere) return null;
  return (
    <MinimapFrame isOpen>
      <div className="grid grid-cols-3 gap-2 auto-rows-min p-2 sm:p-0">
        {items.map(item => (
          <MinimapTile
            key={item.id}
            background={item.background}
            icon={item.icon}
            selected={selectedId === item.id}
            title={item.title}
            onClick={() => map.pick(item.id)}
            dataAttrs={{ 'data-minimap-item-id': item.id }}
          />
        ))}
      </div>
    </MinimapFrame>
  );
};

export interface PageMinimap {
  /** Draw the map in this page now (open here, or this page is the app's map sheet). */
  drawHere: boolean;
  /** A tile pressed. */
  pick: (id: string) => void;
  /** Anything else done on the map (a double press, a draft…), by name. */
  send: (name: string, id: string) => void;
}

const SHEET_ID = '__minimap';

/**
 * A page's minimap, opened and closed by the page (its header's Minimap
 * button), wherever it is drawn: in the page, or — in an app on a phone — as
 * the app's sheet (the page asked to be its map), whose presses come back
 * here as acts. `handlers.pick` lands on an item, and any others carry out
 * what else the map can do; on a phone the map closes after a pick, as it
 * always has.
 */
export function usePageMinimap(
  open: boolean,
  setOpen: (open: boolean) => void,
  handlers: { pick: (id: string) => void } & Record<string, (id: string) => void>,
  /** Presses that leave the map open on a phone (a camera aimed from it). */
  opts?: { keepOpen?: string[] },
): PageMinimap {
  const inSheet = hostPanelId() === SHEET_ID;
  const asSheet = !inSheet && open && hostSheetsOn();
  // From the right edge, as the map has always come in on a wide screen.
  // The page, not the address: the board's goes on with its panel
  // (/canvas/want/<id>), and a route that changed set the map over that panel.
  useHostSheet(asSheet ? hostPanelRoute(pageOf(location.pathname), SHEET_ID) : null, 'Map', 'Map', () => setOpen(false), 'right');

  const here = (name: string, id: string) => {
    handlers[name]?.(id);
    // A press that took you somewhere — onto an item, or (the board's map) the
    // camera onto a cell — is done with the map on a phone.
    if ((name !== 'pick' && name !== 'cell') || opts?.keepOpen?.includes(name)) return;
    if (window.innerWidth < 1024) setOpen(false);
  };
  // Acts are named minimap-<name> on their way through the app.
  useHostActs((act, _kind, id) => {
    if (act.startsWith('minimap-')) here(act.slice(8), id);
  }, !inSheet);

  const send = (name: string, id: string) => inSheet
    ? postToHost({ type: 'card-act', act: `minimap-${name}`, kind: 'want', id })
    : here(name, id);
  return { drawHere: inSheet || (open && !asSheet), pick: (id) => send('pick', id), send };
}
