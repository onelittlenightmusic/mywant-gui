import type { ComponentType, ReactElement } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Character, CharacterDisplay } from '@/types/character';
import type { CardAction } from '@/components/dashboard/WantCard/cardActions';
import type { Want } from '@/types/want';
import type { ThingRecord } from '@/types/thing';
import type { CharacterSeenTile } from '@/api/client';
import { registerOverlayDesign, type OverlayDesign } from '@/components/overlay/design';

/**
 * What an extension of this GUI can add, and where.
 *
 * The GUI is built in two editions from one source: mywant-gui, which is the
 * public one, and mywant-guiex, which is the same app with the canvas, kata,
 * the robot and the browser extension added. Nothing public
 * imports those; instead they register here (see extensions/installed), and
 * the public code asks what has been registered at the few places it can be
 * extended — a page, a menu entry, a panel section, a hook run at the root.
 *
 * Registration happens once, at startup, before the first render. The lists
 * never change after that, which is what makes it safe to call registered
 * hooks from a component (see useExtensionHooks).
 */

/** A menu entry, as Header draws it. */
export interface ExtensionMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  color: string;
  /** The entry it follows in the menu; at the end when absent or unknown. */
  after?: string;
}

/**
 * Named places a component can be put. Each is rendered with the props its
 * host passes, and several extensions may fill the same one (drawn in
 * registration order).
 */
export interface ExtensionSlots {
  /** Mounted once at the app root, inside the router. Render nothing or float. */
  appRoot: ComponentType;
  /**
   * Cells of the global control pill, before its bell — an extension's own
   * switches, in the one place every tab carries (the canvas puts its mode
   * lamp here). `board` is whether this page has a board (the header's
   * showZModeLamp); `compact` the phone's shrunk pill, whose cells are hidden
   * until it opens.
   */
  pillCells: ComponentType<{ board: boolean; compact: boolean; below: boolean; onPointerDown?: () => void }>;
  /**
   * The first cells of a web want's page pill (the expanded card's, /w/:id's)
   * — how the page is moved through: the canvas puts the browser extension's
   * own Browse / Canvas switch and mode lamp here, the cells its pill has on a
   * page of its own. Filled, it replaces the card's plain Browse / Canvas
   * switch. `frameName` names the frame, `frameWindow` gives its window (to
   * tell its messages from others'), `canvas` / `setCanvas` are the card's
   * Browse / Canvas.
   */
  webFramePillCells: ComponentType<{
    frameName: string;
    frameWindow: () => Window | null;
    canvas: boolean;
    setCanvas: (on: boolean) => void;
  }>;
  /** Over the header, for things waiting on an answer said in the bubble. */
  interactOverlay: ComponentType<{ onSay: (text: string) => Promise<void> | void }>;
  /** Beside the header's bubble: who answers what is said in it. */
  interactProviderSelect: ComponentType<{ open: boolean }>;
  /** A section of the Settings modal. */
  settingsSection: ComponentType;
  /**
   * A constellation's whole panel — its card, its kata, its members — for its
   * panel's own page (`?__panel=group:<name>`, the page an app opens as a
   * sheet, as a thing's). The public edition has none.
   */
  groupDetails: ComponentType<{ groupName: string }>;
  /** Marks in a theme's header, after its count — what the theme turned out to be. */
  themeMarks: ComponentType<{ themeName: string; color?: string }>;
  /** In a character's sheet, after the colour and the shape — how they appear
   *  on a board the extension draws (the canvas: tile, aura, speeds). */
  characterDetails: ComponentType<{ character: Character }>;
  /** A character drawn as the extension's board draws it (the canvas's figure,
   *  a face under its icon), `size` px, facing `facing` — where the public
   *  edition draws its badge (the ride preview, RideVehiclePreview). */
  characterFigure: ComponentType<{ character: Character; size: number; facing?: 'up' | 'down' | 'left' | 'right' }>;
  /**
   * A character's sheet's 技能 tab, whole: the Y skills an extension gives the
   * board (the canvas's skill slot), each with its picture. Filled, the sheet
   * shows the tab; the public edition has no skills, and no tab.
   */
  characterSkills: ComponentType<{ character: Character }>;
  /** In a character's Display tab, after Icon Style — look choices only an
   *  extension has (the canvas's design). `put` saves a patch of the display. */
  characterDisplay: ComponentType<{ display: CharacterDisplay; put: (patch: Partial<CharacterDisplay>) => void }>;
  /**
   * A want card's own actions — what its content offers through useCardActions
   * (a web want's 開く) — drawn on the card's top-right corner, as an app draws
   * them on the card's native frame. The public edition offers them and draws
   * nothing; an app framing the page draws them itself. `ownPage` is a want's
   * own page (/w/:id), where there is no card and a bell has the corner.
   */
  wantCardActions: ComponentType<{ actions: CardAction[]; ownPage: boolean }>;
  /**
   * What a want card in the list says, over its top edge — drawn the way the
   * extension has a want say it elsewhere (the canvas: its bubble over the
   * tile). `standing` is the one being looked at (the keyboard's, the
   * character's). The public edition draws nothing.
   */
  wantCardSpeech: ComponentType<{ want: Want; standing: boolean }>;
  /**
   * Before the name in a detail panel's identity row — what the panel is
   * about, drawn the way the extension draws it elsewhere (the canvas: the
   * want's tile, the thing's ball), so a want's panel and a thing's tell
   * apart before either name is read. `size` is the room the row has for it.
   */
  /** inert: drawn only, not a way to the tile (a float card's head, whose tap
   *  is the card's own). */
  panelIdentityMark: ComponentType<{ subject: PanelSubject; size: number; inert?: boolean }>;
  /** After the mark: what the subject is saying, in a bubble beside it (a
   *  want's line, said here rather than over its tile while its panel is up). */
  panelIdentitySpeech: ComponentType<{ subject: PanelSubject }>;
  /**
   * A character's 見たこと map: the board itself, as the extension that has
   * one draws it, through a window onto the cells x0..x0+cols, y0..y0+rows,
   * `step` px a cell from the window's top-left — only the tiles they saw.
   * The map lays its fog and the characters over it. Unfilled, there is no
   * board to show and the map is not drawn.
   */
  seenBoard: ComponentType<{ x0: number; y0: number; cols: number; rows: number; step: number; tiles: CharacterSeenTile[] }>;
}

/** What a detail panel is about — see PanelIdentityRow. */
export type PanelSubject =
  | { kind: 'want'; want: Want }
  | { kind: 'thing'; record: ThingRecord }
  | { kind: 'group'; name: string; color?: string }
  | { kind: 'character'; character: Character };

/** What the header's bubble does with what is typed into it. */
export interface InteractApi {
  handleInteractSubmit: (message: string) => Promise<void> | void;
  isSubmitting: boolean;
  hasUnreadReply: boolean;
  handleViewReply: () => void;
}

export interface GuiExtension {
  id: string;
  /** Pages inside the app frame. */
  routes?: Array<{ path: string; element: ReactElement }>;
  /** Pages outside it — no header, no sidebar. */
  bareRoutes?: Array<{ path: string; element: ReactElement }>;
  menu?: ExtensionMenuItem[];
  /** Tabs of the logs page, after its own. */
  logTabs?: Array<{ id: string; label: string; icon: LucideIcon; component: ComponentType }>;
  slots?: { [K in keyof ExtensionSlots]?: ExtensionSlots[K] };
  /**
   * Answers the header's bubble. The bubble is only drawn when some extension
   * answers it; the first registered wins.
   */
  interact?: () => InteractApi;
  /** More endpoints listing runtime plugin modules to load (see App). */
  pluginEndpoints?: string[];
  /** Hooks run once, at the app root. */
  appHooks?: Array<() => void>;
  /** Hooks run by the layout (inside the router). */
  layoutHooks?: Array<() => void>;
  /**
   * Overlay designs this extension brings — skins for every overlay menu and
   * dialog, chosen per person in their character's display (see
   * components/overlay/design). Their class names come from the extension's
   * own stylesheet.
   */
  overlayDesigns?: OverlayDesign[];
  /** Run once when registered — for registries and globals of its own. */
  setup?: () => void;
}

const extensions: GuiExtension[] = [];

export function registerExtension(ext: GuiExtension): void {
  if (extensions.some(e => e.id === ext.id)) return;
  extensions.push(ext);
  ext.overlayDesigns?.forEach(registerOverlayDesign);
  ext.setup?.();
}

export function getExtensions(): readonly GuiExtension[] {
  return extensions;
}

/** Whether some extension serves this path — for links that lead only there. */
export function hasExtensionRoute(path: string): boolean {
  return extensions.some(e => e.routes?.some(r => r.path === path || r.path === `${path}/*`));
}

export function extensionRoutes(): Array<{ path: string; element: ReactElement }> {
  return extensions.flatMap(e => e.routes ?? []);
}

export function extensionBareRoutes(): Array<{ path: string; element: ReactElement }> {
  return extensions.flatMap(e => e.bareRoutes ?? []);
}

export function extensionLogTabs(): NonNullable<GuiExtension['logTabs']> {
  return extensions.flatMap(e => e.logTabs ?? []);
}

export function extensionPluginEndpoints(): string[] {
  return extensions.flatMap(e => e.pluginEndpoints ?? []);
}

export function extensionMenu(): ExtensionMenuItem[] {
  return extensions.flatMap(e => e.menu ?? []);
}

export function extensionSlot<K extends keyof ExtensionSlots>(name: K): Array<ExtensionSlots[K]> {
  // A loop, not flatMap: flatMap's `U | readonly U[]`, U every slot's
  // component, was related member by member — half the whole type check, and
  // CI's tsc ran out of memory once there were 26 slots.
  const parts: Array<ExtensionSlots[K]> = [];
  for (const e of extensions) {
    const part = e.slots?.[name];
    if (part) parts.push(part as ExtensionSlots[K]);
  }
  return parts;
}

/** Calls every registered app hook. Safe: the list is fixed before the first render. */
export function useExtensionHooks(kind: 'appHooks' | 'layoutHooks'): void {
  for (const e of extensions) for (const h of e[kind] ?? []) h();
}

const noInteract = (): null => null;

/**
 * The bubble's handler, or null when nothing answers it. The same hook every
 * render: which one is decided at registration, before the first.
 */
export function useExtensionInteract(): InteractApi | null {
  const hook = extensions.find(e => e.interact)?.interact ?? noInteract;
  return hook();
}
