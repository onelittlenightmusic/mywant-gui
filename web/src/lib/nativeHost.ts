import { createContext, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { RefCallback, RefObject } from 'react';
import { create } from 'zustand';
import { onFrame, wakeFrames, setPowerSource } from './frameLoop';

/**
 * The GUI framed by a native app — an iPhone app showing it in a web view.
 *
 * The app draws its own controls in native UI, so the page gives up its
 * header and lets the board take the whole screen. What the header would have
 * offered is not lost: the page tells the app which buttons there are, the app
 * draws them, and a press comes back here to run the button's own action.
 *
 * The app announces itself before any of this script runs, by defining
 * `window.__mywantHost` from a document-start user script. Read once: an app
 * does not arrive or leave while a page is loaded.
 *
 *   page → app   window.webkit.messageHandlers.mywantHost.postMessage(msg)
 *   app  → page  window.__mywantHost.press(id)
 *
 * What the app draws as controls — the header's buttons, the software pad,
 * the board's rings, the bubbles' frames — goes one way, native controls
 * (useHostControl, at the end of this file).
 *
 * The app's buttons float over the page, along the top or just above its tab
 * bar — wherever this person keeps the header. It sets --host-inset-top or
 * --host-inset-bottom to how tall they are, for what has to stay clear.
 */

export interface HostButton {
  id: string;
  label: string;
  /** A Lucide icon name (e.g. "Globe"); the app picks its own glyph for it. */
  icon: string;
  /** Lit: its panel is open, its mode is on. */
  active?: boolean;
  /** For a menu entry that is a page: where it goes. The app may open a page
   *  it has a place of its own for (a tab) there, rather than in this one. */
  href?: string;
  /** Kept off the app's bar at first: in its "…" menu, for a button that is
   *  occasional rather than the page's everyday one. */
  more?: boolean;
  /** A picture to draw in place of the label's emoji — the character's own
   *  (Character.avatarImage) on the way back to them (camera-return). */
  image?: string;
  /** A menu entry's own colour (#rrggbb), which the app draws its icon in on
   *  a faint ground of it, as the page's menu does. */
  color?: string;
  /** One of the menu's main entries (Wants, Canvas, Thing), drawn larger in a
   *  row of their own. */
  main?: boolean;
  /** Something behind the entry wants attention (the menu's dot). */
  badge?: boolean;
}

export interface HostMessage {
  type: 'header';
  /** The header's buttons and the card in hand's actions are native controls
   *  (useHostControl: 'pill' and 'card'), not part of this message. */
  menu: HostButton[];
  /** Where the header cursor is (Select / Alt+Enter walks it — the gamepad's
   *  way into the header): on the hamburger ("menu"), on a button (its id), or
   *  nowhere; whether the menu is open, and on which entry. The app draws the
   *  ring on its own buttons and opens its own menu to match. */
  focus: { slot: string | null; menu: boolean; menuIndex: number };
  /** The panel (a phone sheet) that is open, whose frame the app draws. */
  panel: HostPanel | null;
  /** A panel the app shows as a sheet of its own, from this route. */
  sheet: HostSheet | null;
  /** The corner cards for what is underfoot, front first, for the app to draw
   *  natively (useHostFloatStore). Empty when there are none. */
  float: HostFloatCard[];
  /** Where this person keeps the header (their character's display setting):
   *  the app puts its own bar there. */
  position: 'top' | 'bottom';
}

interface HostBridge {
  platform?: string;
  press?: (id: string) => void;
  /** The app reads the controller itself and hands the page its state. */
  ownsController?: boolean;
  /** The app runs on a Mac (Catalyst), not an iPhone or iPad. */
  mac?: boolean;
  controller?: (frame: { buttons: boolean[]; axes: number[] }) => void;
  /** The app saying where its power comes from: 'charging' or 'battery' (frameLoop). */
  power?: (p: string) => void;
  /** …and where it came from as the page loaded. */
  powerSource?: string;
  /** The device in Low Power Mode as the page loaded (hostLowPower)… */
  lowPower?: boolean;
  /** …and the app saying so when it changes, or when the page asks
   *  (a `low-power` message). */
  lowPowerMode?: (on: boolean) => void;
  /** Panels as the app's drawers from the side, whatever the width — the
   *  app on a Mac, whose window is never a phone's (see hostSheetsOn). */
  sideSheets?: boolean;
  /** It draws a panel's own buttons (kind 'actions') in the room the page keeps. */
  actionBars?: boolean;
  /** How wide those drawers are, in px. */
  sideSheetWidth?: number;
  /** A card page is shown as the corner card ('corner'), embedded in a
   *  panel ('embed') or maximized ('max'): the same page moved between them,
   *  told so rather than sent to another address (useHostCardMode). */
  cardMode?: (mode: 'corner' | 'embed' | 'max') => void;
  /** The app says how it draws panels now, as it changes (a Mac's window
   *  narrowed to a phone's, or widened again): see hostSideSheetsNow. */
  layout?: (layout: { sideSheets: boolean }) => void;
  /** A and B the other way round — the one setting, MyWantPad's 「A と B を
   *  入れ替える」, which the app reads and keeps current here (controllerHub). */
  swapAB?: boolean;
  /** The app reads aloud what the character lands on, and X reads it out
   *  (its setting 「乗ったものを読み上げる」, kept current here). */
  speaks?: boolean;
  /** Something on one of the page's native controls (useHostControl) was
   *  pressed, or put down or let go. */
  input?: (control: string, item: string, phase: HostInputPhase) => void;
  /** The app wrote to the board on its own (the robot, a capture): the page
   *  says "reflecting…" until its next read brings it back (reflectingStore).
   *  Which parts — 'wants', 'things' — or, left out, both. */
  sent?: (parts?: ('wants' | 'things')[]) => void;
  /** A panel page: the keys are now yours (true), or the board's again
   *  (false) — the app has moved them between its web views (focusOwner). */
  focusPanel?: (on: boolean) => void;
  /** The app draws a chat want's conversation itself, in its chat window's
   *  own lines, where the page leaves room for it (useHostChatThread). */
  chatThreads?: boolean;
  /** The app draws pick mode's banner itself (a control of kind 'pick'). */
  pickBanner?: boolean;
  /** The app draws a question's choices itself (a control of kind 'choices'). */
  choices?: boolean;
  /** The app moves a scrolling box at the page's word (a `scroll` message) —
   *  see hostScroll. */
  scrollDrive?: boolean;
  /** How the app's move of box `id` went: at rest where it was sent, taken by
   *  a finger, or not possible here (no scroll view of that box). */
  scroll?: (id: string, state: 'arrived' | 'stopped' | 'unavailable') => void;
}

declare global {
  interface Window {
    __mywantHost?: HostBridge;
    webkit?: { messageHandlers?: Record<string, { postMessage: (message: unknown) => void }> };
  }
}

/** True when a native app frames this page. */
export const nativeHost: boolean = typeof window !== 'undefined' && !!window.__mywantHost;
// For the stylesheet: the page goes edge to edge (styles/index.css).
if (nativeHost && typeof document !== 'undefined') document.documentElement.classList.add('native-host');

/** A menu entry chosen with the header cursor (A on it): the app decides —
 *  a page it holds a tab for opens in that tab; anything else it sends back
 *  as a press of the entry's id. */
export interface HostChoice {
  type: 'choose';
  id: string;
  href?: string;
}

// ── The controller, read by the app ─────────────────────────────────────────
//
// In a web view a page sees a gamepad only after one of its buttons has been
// pressed while that page was showing, and an app keeps a page per tab: each
// time the tab changed, the first press went to waking the gamepad up and did
// nothing (measured — Select on the Want tab, pads=0 until it). An app that
// says it owns the controller reads it natively and hands the page the state
// in the standard mapping, to the page that is showing only; then this page
// reads that and never the Gamepad API, so there is one source and no first
// press lost. What the buttons mean stays here (useInputActions).

export const hostOwnsController: boolean = nativeHost && !!window.__mywantHost?.ownsController;
let hostFrame: { buttons: boolean[]; axes: number[] } | null = null;
if (hostOwnsController && window.__mywantHost) {
  // A frame from the app's pad: the loop that reads it runs (frameLoop).
  window.__mywantHost.controller = frame => { hostFrame = frame; wakeFrames(undefined, 'host-pad'); };
}
// Where the app's power comes from (its charger or its battery): how often the
// board looks again while nothing moves (frameLoop).
if (nativeHost && typeof window !== 'undefined' && window.__mywantHost) {
  const told = (p: string | undefined) => setPowerSource(p === 'charging' ? 'charging' : p === 'battery' ? 'battery' : 'unknown');
  window.__mywantHost.power = told;
  told(window.__mywantHost.powerSource);
}

/** The controller as the app last handed it over (null before it has). */
export function hostControllerFrame(): { buttons: boolean[]; axes: number[] } | null {
  return hostFrame;
}

/**
 * How much of the top and bottom of the page an app framing it covers, in px:
 * its floating bar (--host-inset-top / --host-inset-bottom) and, at the
 * bottom, the safe area its tab bar sits in. Zero for both outside an app.
 * For what is placed by measuring rather than by CSS — a maximized card.
 */
export function hostInsets(): { top: number; bottom: number } {
  if (!nativeHost || typeof document === 'undefined') return { top: 0, bottom: 0 };
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding-top:calc(env(safe-area-inset-top, 0px) + var(--host-inset-top, 0px));' +
    'padding-bottom:calc(env(safe-area-inset-bottom, 0px) + var(--host-inset-bottom, 0px));';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const out = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  probe.remove();
  return out;
}

/** Where a map panel page's map itself stands (its ground, the letterbox
 *  left out), in the page's own coordinates: the app shows just that, as a
 *  small map in the corner over the board, at the scale it is drawn at. */
export interface HostMapRect { type: 'map-rect'; rect: { x: number; y: number; w: number; h: number } | null }

/** A panel page (see nativePanelPage) whose panel has closed itself. */
export interface HostSheetDone { type: 'sheet-done' }

/** Where a panel page (nativePanelPage) left room for its subject's card, for
 *  the app to put its native card frame there (null: no room any more). In
 *  the page's own coordinates, kept up to date as it scrolls. */
export interface HostCardSlot {
  type: 'card-slot';
  slot: { kind: HostFloatCard['kind']; id: string; x: number; y: number; w: number; h: number } | null;
}

/** Where the focused card of a list is on screen, for the app to put its
 *  native buttons (maximize) on it; null when no card is focused. */
export interface HostFocusCard {
  type: 'focus-card';
  card: { kind: HostFloatCard['kind']; id: string; x: number; y: number; w: number; h: number } | null;
}

/** Something done on a card page (nativeCardPage) that belongs to the board:
 *  the app hands it to the board's page as "float:<act>:<kind>:<id>". */
export interface HostCardAct { type: 'card-act'; act: string; kind: HostFloatCard['kind']; id: string }

/** A scrolling box moved by the app (hostScroll): `id` the page's name for
 *  it; `x, y, w, h` where it is in the window and `sw, sh` how much it
 *  scrolls, which is how the app finds its scroll view. */
interface HostScrollBox { id: string; x: number; y: number; w: number; h: number; sw: number; sh: number }
export type HostScrollMove =
  | ({ type: 'scroll'; op: 'spring'; tx: number; ty: number; omega: number; zeta: number; at?: number } & HostScrollBox)
  | ({ type: 'scroll'; op: 'journey'; tx: number; ty: number; ms: number; at?: number } & HostScrollBox)
  | { type: 'scroll'; op: 'stop'; id: string };

/** Hand a message to the app. Nothing happens without one. */
export function postToHost(message: HostMessage | HostChoice | HostSheetDone | HostMapRect | HostCardAct | HostCardSlot | HostFocusCard | HostControls | { type: 'haptic'; kind: 'lift' | 'drop' | 'land' | 'choose' | 'show' }
  | { type: 'panel-focus'; on: boolean }
  /** A question put to me (a want's suggestion) holds the keys, or no longer
   *  does: the app gives this page the pad over the panel's, and back
   *  (focusOwner's holdQuestion / releaseQuestion). */
  | { type: 'question-focus'; on: boolean }
  | { type: 'rumble'; ms: number }
  | { type: 'low-power' }
  | HostScrollMove
  | { type: 'drag-shape'; shape: 'circle'; x: number; y: number; w: number; h: number }
  | { type: 'card-buttons'; list: { id: string; label: string; icon: string }[] }
  | { type: 'notice'; id: string; wantId: string; title: string; body: string; character?: string; avatar?: string; color?: string; labels?: Record<string, string>; slot?: string; ask?: string; choices?: string[]; quiet?: boolean }
  | { type: 'notice_read'; ids: string[]; slots?: string[] }
  | { type: 'open-guide'; url: string; title: string; steps: unknown[]; elements: unknown[]; then: unknown[] }
  | { type: 'typing'; on: boolean; composing: boolean }
  | { type: 'speak'; text: string; voice?: string; variant?: string; toggle?: boolean }
  | { type: 'hush' }
  | { type: 'meter'; line: Record<string, unknown> }): void {
  window.webkit?.messageHandlers?.mywantHost?.postMessage(message);
}

/** What runs when the app presses one of the buttons it was told about. */
export function onHostPress(handler: (id: string) => void): void {
  if (window.__mywantHost) window.__mywantHost.press = handler;
}

/** A Lucide component's name, for the app to map to a glyph of its own. */
/**
 * A line for the app's device log, framed by an app (its PageErrorLog hears
 * it beside the page's errors); nothing in a browser. For finding out on the
 * phone how far a gesture got, where there is no console to read.
 */
export function hostTrace(text: string): void {
  if (!nativeHost) return;
  try {
    (window as any).webkit?.messageHandlers?.mywantPageError?.postMessage({ kind: 'trace', text, path: location.pathname });
  } catch { /* no app listening */ }
}

/**
 * Whether an element is a field written in: text typed into it, an input
 * method's words composed in it — not a box ticked, a button, a slider.
 */
export function isTextEntry(el: Element | null): boolean {
  const h = el as HTMLElement | null;
  if (!h) return false;
  if (h.isContentEditable) return true;
  if (h.tagName === 'TEXTAREA') return !(h as HTMLTextAreaElement).readOnly && !(h as HTMLTextAreaElement).disabled;
  if (h.tagName !== 'INPUT') return false;
  const input = h as HTMLInputElement;
  return !input.readOnly && !input.disabled
    && !['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'range', 'color', 'file'].includes(input.type);
}

/**
 * Framed by an app: telling it when a field of this page is being written in
 * (focus in a text field, or a word being composed in one), and when no
 * longer. In a browser the GUI keeps its own keys off a field
 * (useInputActions); the app has keys of its own on top — the keyboard it
 * reads and plays into the page, the page it hands the keys to — and keeps
 * them off while this says so (the app's ControllerFeed.typing). Said only as
 * it changes.
 */
if (nativeHost && typeof document !== 'undefined') {
  let composing = false;
  let said: { on: boolean; composing: boolean } | null = null;
  const say = () => {
    const now = { on: composing || isTextEntry(document.activeElement), composing };
    if (said && said.on === now.on && said.composing === now.composing) return;
    said = now;
    postToHost({ type: 'typing', ...now });
  };
  document.addEventListener('focusin', say, true);
  // Focus leaving a field lands somewhere (or on <body>) a moment later.
  document.addEventListener('focusout', () => setTimeout(say, 0), true);
  document.addEventListener('compositionstart', () => { composing = true; say(); }, true);
  document.addEventListener('compositionend', () => { composing = false; say(); }, true);
}

export function iconName(icon: { displayName?: string } | undefined, fallback: string): string {
  return icon?.displayName ?? fallback;
}

// ── What can be done with the card in hand ─────────────────────────────────
//
// A card can have actions of its own that the page draws inside it — a web
// want's page opens in a new tab from a button over the page. Framed by an
// app those are hard to reach (a frame drawn at half size, a tap that only
// selects), so the card in hand hands them over as well, and the app draws
// them beside the header's buttons. One card at a time: the one selected or
// expanded, the last to register.

export interface HostCardAction {
  id: string;
  label: string;
  icon: string;
  run: () => void;
}

interface HostCardState {
  owner: string | null;
  actions: HostCardAction[];
  set: (owner: string, actions: HostCardAction[]) => void;
  clear: (owner: string) => void;
}

export const useHostCardStore = create<HostCardState>((set, get) => ({
  owner: null,
  actions: [],
  set: (owner, actions) => set({ owner, actions }),
  clear: owner => { if (get().owner === owner) set({ owner: null, actions: [] }); },
}));

/**
 * Hand the app this card's actions while `actions` is non-null (the card is
 * the one in hand); take them back when it stops being, or goes. Nothing at
 * all outside an app.
 */
export function useHostCardActions(owner: string, actions: HostCardAction[] | null): void {
  // The latest closures, without re-registering on every render.
  const latest = useRef(actions);
  latest.current = actions;
  const shape = actions ? JSON.stringify(actions.map(a => [a.id, a.label, a.icon])) : '';
  useEffect(() => {
    if (!nativeHost || !shape) return;
    const now = latest.current ?? [];
    useHostCardStore.getState().set(owner, now.map(a => ({
      ...a,
      run: () => latest.current?.find(x => x.id === a.id)?.run(),
    })));
    return () => useHostCardStore.getState().clear(owner);
  }, [owner, shape]);
}

// ── The open panel's frame, drawn by the app ────────────────────────────────
//
// A panel (RightSidebar as a phone sheet) keeps its content here and gives up
// its frame — the grabber, the title and its icon, the close button — to an
// app framing the page, which draws them natively at the sheet's top edge.
// The sheet leaves that strip empty for it (HOST_PANEL_BAR) and says where
// its top is once it has arrived; a press on the app's close comes back as
// "panel:close". One panel at a time: the last to open.

/** The height of the strip a framed sheet leaves for the app's bar, in px. */
export const HOST_PANEL_BAR = 20;
/**
 * True inside a sheet whose frame the app draws: a panel's own close
 * (PanelCloseButton) is not drawn there — the app's bar has the close, for
 * every panel, including the ones that head themselves.
 */
export const HostFramedPanel = createContext(false);

/** A card whose maximized self the framing app shows (a Mac's drawer: the
 *  card comes to the front of the whole window, which the drawer's page is
 *  not): maximizing only asks (onMaximizeChange), and nothing grows here. */
export const HostMaximizesCard = createContext(false);

export interface HostPanel {
  title: string;
  /** A Lucide icon name, or "" for none. */
  icon: string;
  /** The sheet's top edge, in page px, where the app draws its bar. */
  top: number;
  /** Unused now (every framed panel gets the app's full bar); kept false. */
  bare: boolean;
}

interface HostPanelState {
  owner: string | null;
  panel: HostPanel | null;
  close: (() => void) | null;
  set: (owner: string, panel: HostPanel, close: () => void) => void;
  clear: (owner: string) => void;
}

export const useHostPanelStore = create<HostPanelState>((set, get) => ({
  owner: null,
  panel: null,
  close: null,
  set: (owner, panel, close) => set({ owner, panel, close }),
  clear: owner => { if (get().owner === owner) set({ owner: null, panel: null, close: null }); },
}));

// ── Panels as the app's own sheets ──────────────────────────────────────────
//
// A panel that can stand on a page of its own (a want's details, Global) is
// not drawn here at all when an app frames the page: the app opens a real
// sheet — its slide, its drag, its heights, the board still usable behind it
// — with a second web view in it showing just that panel, from a route of
// this app's (/panel/want/<id>, /panel/global). The panel's content is the
// same components; only where it is drawn changes.

/** This page IS such a panel, inside an app's sheet: draw the panel, full. */
export const nativePanelPage: boolean =
  nativeHost && typeof location !== 'undefined' && new URLSearchParams(location.search).has('__panel');

/** What this panel page was asked to show (`?__panel=<id>`), or null. */
export function hostPanelId(): string | null {
  return nativePanelPage ? new URLSearchParams(location.search).get('__panel') : null;
}

/**
 * The address of a panel page: `path` (a page of this app) asked to be its
 * panel for `id`, with anything else the panel needs to know (e.g. where the
 * character stands) as further parameters. The one form every sheet's route
 * takes.
 */
export function hostPanelRoute(path: string, id: string, extra?: Record<string, string | number>): string {
  const q = new URLSearchParams({ __panel: id });
  for (const [k, v] of Object.entries(extra ?? {})) q.set(k, String(v));
  return `${path}?${q}`;
}

export interface HostSheet {
  /** The route of this app the sheet shows, e.g. /panel/want/<id>. */
  route: string;
  title: string;
  /** A Lucide icon name, or "". */
  icon: string;
  /** Where it comes from: the bottom (a panel, the default) or the right edge
   *  (a map — pulled out from the right and put back there). */
  edge?: 'bottom' | 'right';
}

interface HostSheetState {
  sheet: HostSheet | null;
  close: (() => void) | null;
  owner: string | null;
  set: (owner: string, sheet: HostSheet, close: () => void) => void;
  /** Only the one who asked for the sheet can take it back. */
  clear: (owner: string) => void;
}

export const useHostSheetStore = create<HostSheetState>((set, get) => ({
  sheet: null,
  close: null,
  owner: null,
  set: (owner, sheet, close) => set({ owner, sheet, close }),
  clear: (owner) => { if (get().owner === owner) set({ owner: null, sheet: null, close: null }); },
}));

/**
 * Ask a framing app to show a panel as a sheet of its own, from its route
 * (null: no sheet), and be told when the person closes it there. Whoever
 * calls this draws nothing for the panel itself while it is the app's.
 */
/** How long the keys rest before a Mac's open drawer follows them to the next card (ms). */
const SIDE_SHEET_SETTLE_MS = 220;

export function useHostSheet(route: string | null, title: string, icon: string, close: () => void,
  edge: 'bottom' | 'right' = 'bottom'): void {
  const owner = useRef(`sheet-${Math.random().toString(36).slice(2)}`).current;
  const closeRef = useRef(close);
  closeRef.current = close;
  // From the side wherever the app draws its panels that way (a Mac's window).
  const from = useHostSideSheets() ? 'right' : edge;
  useEffect(() => {
    if (!route) { useHostSheetStore.getState().clear(owner); return; }
    const put = () => useHostSheetStore.getState().set(owner, { route, title, icon, edge: from }, () => closeRef.current());
    // A Mac's drawer already out, moved on to the next card's panel: once
    // the keys have stopped a moment, not at every step. Moved at every card,
    // walking a list waited for the drawer at each one (2026-12-25, in the
    // Mac app); now four quick steps land at once and the drawer follows.
    // The first open and a close are at once.
    const st = useHostSheetStore.getState();
    if (from === 'right' && st.owner === owner && st.sheet && st.sheet.route !== route) {
      const t = setTimeout(put, SIDE_SHEET_SETTLE_MS);
      return () => clearTimeout(t);
    }
    put();
  }, [owner, route, title, icon, from]);
  useEffect(() => () => useHostSheetStore.getState().clear(owner), [owner]);
}

/**
 * The app draws panels as drawers from the side (a Mac's window) rather than
 * as sheets from below (a phone's). Said at load, and again whenever it
 * changes — a Mac's window narrowed to a phone's width draws them as a phone
 * does, and widened, as a Mac does (HostBridge.layout).
 */
let sideSheetsNow: boolean = nativeHost && !!window.__mywantHost?.sideSheets;
const sideSheetsHeard = new Set<() => void>();
export function hostSideSheetsNow(): boolean { return sideSheetsNow; }
/** hostSideSheetsNow, for a component drawn by it. */
export function useHostSideSheets(): boolean {
  return useSyncExternalStore(
    (f) => { sideSheetsHeard.add(f); return () => { sideSheetsHeard.delete(f); }; },
    hostSideSheetsNow, hostSideSheetsNow);
}
function applySideSheets(on: boolean): void {
  if (on === sideSheetsNow) return;
  sideSheetsNow = on;
  // For the stylesheet: no page keeps the panels' column (styles/index.css).
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('host-side-sheets', on);
  // The drawer's cover goes with it (none as sheets from below).
  drawerHold = null;
  drawerWanted = on ? coverFor(useHostSheetStore.getState().sheet) : 0;
  sideSheetsHeard.forEach((f) => f());
}
if (sideSheetsNow && typeof document !== 'undefined') document.documentElement.classList.add('host-side-sheets');
if (nativeHost && typeof window !== 'undefined' && window.__mywantHost) {
  window.__mywantHost.layout = (l) => applySideSheets(!!l?.sideSheets);
}

// ── How much of the board a side drawer covers, eased ───────────────────────
//
// A Mac's drawer lies over the board's right edge (the board keeps its whole
// width under it). While one is out, the camera centres the character in what
// is left of the window; as it comes and goes, that centre slides — slowly,
// more slowly than the drawer, so the view is seen to make room and give it
// back. Read every frame by the board's camera (useBoardRefs).
//
// Only once the walking has stopped: the drawer comes and goes as the
// character crosses wants, and a view sliding over at every one of them on
// the way somewhere was only in the way. The slide waits until the keys and
// the stick have been still a moment (noteBoardMove) — at once when the
// drawer came from anything else.

const DRAWER_SETTLE_MS = 700;
/**
 * How stiff the cover's spring is (rad/s): critically damped, it settles in
 * about 4.7 / this — some 600ms, more slowly than the drawer itself.
 */
const DRAWER_OMEGA = 8;
const drawerWidth: number = Number(window.__mywantHost?.sideSheetWidth) || 420;
if (nativeHost && typeof document !== 'undefined') document.documentElement.style.setProperty('--host-drawer-w', `${drawerWidth}px`);
/** Where the cover is going, and where it is: a spring, with its speed. A
 *  drawer turned back mid-way turns the slide round from the speed it had,
 *  rather than stopping dead and setting off again. */
let drawerTo = 0, drawerPos = 0, drawerVel = 0, drawerT = -1;
/** Where the drawer's cover is going, once the walking stops. */
let drawerWanted = 0;
/**
 * A journey's cover, said as it sets off (expectDrawer): what it will be on
 * arrival, held while the character is on the way — the drawer closing as
 * they leave one want and opening as they land on the next is not seen by
 * the camera. Held until the journey has ended and the drawer is as said, or
 * `until` at the latest (it did not come: the cover then goes as it is).
 */
let drawerHold: { to: number; endAt: number; until: number } | null = null;
/** How long after a journey's end the drawer is waited for (ms). */
const DRAWER_HOLD_GRACE_MS = 900;
let lastMoveAt = -Infinity;

/** The cover's spring, advanced to `now` (read any number of times a frame). */
function drawerAt(now: number): number {
  if (drawerT < 0) drawerT = now;
  const dt = Math.max(0, (now - drawerT) / 1000);
  drawerT = now;
  if (dt > 0) {
    const s = springStep(drawerPos - drawerTo, drawerVel, DRAWER_OMEGA, dt);
    drawerPos = drawerTo + s.x;
    drawerVel = s.v;
    if (Math.abs(drawerPos - drawerTo) < 0.25 && Math.abs(drawerVel) < 2) { drawerPos = drawerTo; drawerVel = 0; }
  }
  return drawerPos;
}

/**
 * One step of a critically damped spring, exactly (not integrated, so any
 * frame length is stable): `x` how far from its rest, `v` its speed (per s).
 */
export function springStep(x: number, v: number, omega: number, dt: number, zeta = 1): { x: number; v: number } {
  if (zeta > 1) return dampedSpring(x, v, omega, zeta, dt);
  const e = Math.exp(-omega * dt);
  const c = v + omega * x;
  return { x: (x + c * dt) * e, v: (v - omega * c * dt) * e };
}

/**
 * A spring damped past critical (`zeta` > 1), exactly, `dt` seconds on — and
 * never past its rest: one that would cross it (a quick start toward it can
 * still carry it over) stops on it there, so it is never seen to come back.
 */
export function dampedSpring(x: number, v: number, omega: number, zeta: number, dt: number): { x: number; v: number } {
  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega * (zeta - s), r2 = -omega * (zeta + s);
  const a = (v - r2 * x) / (r1 - r2), b = x - a;
  const nx = a * Math.exp(r1 * dt) + b * Math.exp(r2 * dt);
  const nv = r1 * a * Math.exp(r1 * dt) + r2 * b * Math.exp(r2 * dt);
  if (x !== 0 && Math.sign(nx) !== Math.sign(x)) return { x: 0, v: 0 };
  return { x: nx, v: nv };
}

/** The character was walked — by a key or the stick — just now. */
export function noteBoardMove(): void {
  lastMoveAt = performance.now();
}

/** The px of the board's right edge a side drawer covers now (0 without one). */
export function hostDrawerInset(): number {
  const now = performance.now();
  if (drawerHold) {
    if (now < drawerHold.until && !(now >= drawerHold.endAt && drawerWanted === drawerHold.to)) return drawerAt(now);
    drawerHold = null;
  }
  drawerAt(now);
  if (drawerWanted !== drawerTo && now - lastMoveAt >= DRAWER_SETTLE_MS) drawerTo = drawerWanted;
  return drawerAt(now);
}

/** How much a sheet covers as a drawer: the map is no drawer — a small one in the corner, over the board. */
function coverFor(sheet: HostSheet | null): number {
  return sheet && !sheet.route.includes('__panel=__minimap') ? drawerWidth : 0;
}
if (nativeHost) {
  useHostSheetStore.subscribe(({ sheet }) => { drawerWanted = sideSheetsNow ? coverFor(sheet) : 0; });
}

/**
 * A journey (a Z or Cmd hop, a tap's warp) sets off, ending in `ms`, onto a
 * tile (whose panel the drawer will be — `open`) or the ground. The cover is
 * put where it will be at once, before the camera sets off, so the journey's
 * one move goes to where the camera will rest with the drawer as it will be —
 * not to the middle as the drawer closes on leaving, and then over again,
 * late, as the next one opens.
 */
export function expectDrawer(open: boolean, ms: number): void {
  if (!sideSheetsNow) return;
  const to = open ? drawerWidth : 0;
  const now = performance.now();
  drawerHold = { to, endAt: now + ms, until: now + ms + DRAWER_HOLD_GRACE_MS };
  drawerTo = to; drawerPos = to; drawerVel = 0; drawerT = now;
}

// ── Where a card page is shown ──────────────────────────────────────────────
let cardModeNow: 'corner' | 'embed' | 'max' =
  (typeof window !== 'undefined' && (window as unknown as { __mywantCardMode?: 'corner' | 'embed' | 'max' }).__mywantCardMode) || 'corner';
const cardModeHeard = new Set<() => void>();
if (nativeHost && typeof window !== 'undefined' && window.__mywantHost) {
  window.__mywantHost.cardMode = (mode) => {
    if (mode === cardModeNow) return;
    cardModeNow = mode;
    cardModeHeard.forEach((f) => f());
  };
}
/** Where the app shows this card page now (HostBridge.cardMode). */
export function useHostCardMode(): 'corner' | 'embed' | 'max' {
  return useSyncExternalStore(
    (f) => { cardModeHeard.add(f); return () => { cardModeHeard.delete(f); }; },
    () => cardModeNow, () => cardModeNow);
}

/** Framed by an app on a phone, where panels are the app's sheets — or by the
 *  app on a Mac, where they are its drawers from the side. */
export function hostSheetsOn(): boolean {
  return nativeHost && !nativePanelPage && typeof window !== 'undefined'
    && (sideSheetsNow || window.innerWidth < 640);
}

// ── The corner card, drawn by the app ───────────────────────────────────────
//
// On a phone the board shows a card for what is underfoot in its corner
// (CanvasFocusFloatCard). Framed by an app, the board does not draw it: it
// hands over which cards they are (front first), and the app draws the frame
// — its corner, its stack, its arrival — natively, with a small web view in
// it showing the card itself from a route of this app (/panel/card/<kind>/<id>,
// nativeCardPage). Being native, the card is what the details sheet grows out
// of and shrinks back into. What is done on the card that belongs to the board
// (opening its details, bringing a card forward, editing...) comes back to
// the board as "float:<act>:<kind>:<id>" presses.

export interface HostFloatCard { kind: 'want' | 'thing'; id: string }

/** This page IS a corner card, inside the app's frame: draw the card, full. */
export const nativeCardPage: boolean =
  nativeHost && typeof location !== 'undefined' && location.pathname.startsWith('/panel/card/');

/**
 * On a card page, the card's own actions (useHostCardActions — a web want's
 * 開く) go to the app, which draws them on the card's native frame beside its
 * maximize; a press on one comes back here. A card page has no header to carry
 * them, as the board's page does. Renders nothing.
 */
export function HostCardPageButtons(): null {
  const actions = useHostCardStore(s => s.actions);
  const shape = JSON.stringify(actions.map(a => [a.id, a.label, a.icon]));
  useEffect(() => {
    if (!nativeCardPage) return;
    postToHost({ type: 'card-buttons', list: actions.map(a => ({ id: a.id, label: a.label, icon: a.icon })) });
    onHostPress(id => useHostCardStore.getState().actions.find(a => a.id === id)?.run());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);
  return null;
}

interface HostFloatState {
  cards: HostFloatCard[];
  set: (cards: HostFloatCard[]) => void;
}

/** The corner cards, for the app; what is done on them comes back through useHostActs. */
export const useHostFloatStore = create<HostFloatState>((set) => ({
  cards: [],
  set: (cards) => set({ cards }),
}));

/**
 * Leave room for a subject's card on a panel page inside an app's sheet: the
 * app draws the card there natively — the same card frame the corner card is
 * (useHostFloatStore) — and is told where the room is, and again whenever the
 * panel scrolls or the room changes size.
 */
export function useHostCardSlot(kind: HostFloatCard['kind'], id: string): RefCallback<HTMLElement> {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!el) return;
    let frame = 0;
    const send = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        postToHost({ type: 'card-slot', slot: { kind, id, x: r.left, y: r.top, w: r.width, h: r.height } });
      });
    };
    send();
    const resize = new ResizeObserver(send);
    resize.observe(el);
    window.addEventListener('scroll', send, { capture: true, passive: true });
    window.addEventListener('resize', send);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', send, { capture: true });
      window.removeEventListener('resize', send);
      postToHost({ type: 'card-slot', slot: null });
    };
  }, [el, kind, id]);
  return setEl;
}

/**
 * Tell a framing app where a card the page draws itself is — a Mac's drawer
 * draws its subject's card as a browser does — so it wears the app's native
 * maximize button there, as a phone's native card frame does (sent as the
 * list's focused card is, focus-card). Read once a frame, sent on a change.
 */
export function useHostCardButtons(kind: HostFloatCard['kind'], id: string): RefCallback<HTMLElement> {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!el || !nativeHost || !id) return;
    let last = '';
    let raf = 0;
    const look = () => {
      const r = el.getBoundingClientRect();
      const card = r.width > 0 && r.height > 0
        ? { kind, id, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }
        : null;
      const key = JSON.stringify(card);
      if (key !== last) { last = key; postToHost({ type: 'focus-card', card }); }
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => { cancelAnimationFrame(raf); postToHost({ type: 'focus-card', card: null }); };
  }, [el, kind, id]);
  return setEl;
}

// ── The software pad, drawn by the app ──────────────────────────────────────
//
// Framed by an app, the board's software pad (CanvasDPad) is not drawn: the
// app draws a gamepad natively, laid out as one is — a native control of kind
// 'pad' (useHostControl), its presses coming back held and let go as the
// page's own pad's are. What the page still says is the legend.

/**
 * Tell a framing app where a list's focused want card is, as it moves (the
 * list scrolls, the focus walks): the app puts its native buttons on it — the
 * corner card's maximize — and, pressed, grows its native card frame out of
 * it. Read once a frame and sent only when it changes.
 */
export function useHostFocusedCard(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !nativeHost) return;
    // Looked at only while something may have moved it — a key, a scroll, a
    // resize, the selection changing — until it has stood still a few frames,
    // not every frame for ever (it was: a rect read 60 times a second on an
    // idle list). While it keeps moving (the list scrolling it into view) the
    // app is told it is in no one place (null: its buttons go), and where it
    // came to rest once it has; a jump (a step along a row) is told at once.
    // Told every frame of a scroll, the app drew its buttons and the drawer
    // over again at every one — a step up or down, which scrolls, cost the
    // app's main thread that much more than one along (2026-12-25).
    let last = '';
    let prev = '';
    let still = 0;
    let moving = false;
    let raf = 0;
    const read = () => {
      const el = document.querySelector<HTMLElement>('[data-keyboard-nav-selected="true"][data-want-id]');
      const r = el?.getBoundingClientRect();
      return el && r && r.width > 0
        ? { kind: 'want' as const, id: el.dataset.wantId ?? '', x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }
        : null;
    };
    const send = (card: ReturnType<typeof read>) => {
      const key = JSON.stringify(card);
      if (key !== last) { last = key; postToHost({ type: 'focus-card', card }); }
    };
    const look = () => {
      raf = 0;
      const card = read();
      const key = JSON.stringify(card);
      if (key !== prev) {
        // Moved since the frame before: once is a jump, twice running is a scroll.
        if (still > 0 && !moving) send(card);
        else { moving = true; send(null); }
        prev = key; still = 0;
      } else if (++still >= 3) {
        moving = false;
        send(card);
        return;
      }
      raf = requestAnimationFrame(look);
    };
    const wake = () => { if (!raf) { still = Math.min(still, 1); raf = requestAnimationFrame(look); } };
    // The first look: whatever it is now, told as it is.
    prev = JSON.stringify(read()); still = 1; send(read());
    const selected = new MutationObserver(wake);
    selected.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-keyboard-nav-selected'] });
    window.addEventListener('keydown', wake, true);
    window.addEventListener('scroll', wake, { capture: true, passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(raf);
      selected.disconnect();
      window.removeEventListener('keydown', wake, true);
      window.removeEventListener('scroll', wake, { capture: true });
      window.removeEventListener('resize', wake);
      postToHost({ type: 'focus-card', card: null });
    };
  }, [enabled]);
}

type HostAct = (act: string, kind: HostFloatCard['kind'], id: string) => void;
const hostActs = new Set<HostAct>();

/**
 * What something the app draws for this page did that the page carries out —
 * a corner card pressed, a card pressed in a map sheet, Edit on a card — sent
 * by the app as a press "float:<act>:<kind>:<id>". Any part of the page that
 * carries such acts out registers here while it is mounted; each is handed
 * every act and takes the ones it knows.
 */
export function useHostActs(handler: HostAct, enabled = true): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return;
    const h: HostAct = (a, k, id) => ref.current(a, k, id);
    hostActs.add(h);
    return () => { hostActs.delete(h); };
  }, [enabled]);
}

/** Hand an act to whoever carries it out (see useHostActs). */
export function dispatchHostAct(act: string, kind: HostFloatCard['kind'], id: string): void {
  for (const h of hostActs) h(act, kind, id);
}

/**
 * One page's detail panel as a framing app's sheet — the same for every page
 * with one (characters, agents, worlds, want types, recipes, things, kata).
 *
 * The sheet shows the page itself, at its own address, asked to be its panel
 * (`?__panel=<what is selected>`): AppSidebarHost draws the panel as the whole
 * page there (nativePanelPage), and this hook selects what the address names
 * once it is loaded. On the page underneath it gives the panel's route, which
 * goes in the page's useAppSidebar as hostRoute.
 *
 * `select` returns false while what it names is not there yet; it is tried
 * again whenever `ready` changes (e.g. the list's length).
 */
export function useHostPanel(
  selected: string | null | undefined,
  select: (id: string) => boolean | void,
  ready: unknown = 0,
  /** The page the panel opens on, if not this one; and what else it is told. */
  at?: { path?: string; extra?: Record<string, string | number> },
): string | undefined {
  const wanted = hostPanelId();
  // What was last selected: an app keeps its panel page and moves it to the
  // next panel in place (a want walked onto from another), so the address
  // can name something else later and that is selected too.
  const done = useRef<string | null>(null);
  const selectRef = useRef(select);
  selectRef.current = select;
  useEffect(() => {
    if (!wanted || done.current === wanted) return;
    if (selectRef.current(wanted) !== false) done.current = wanted;
  }, [wanted, ready]);
  return selected ? hostPanelRoute(at?.path ?? location.pathname, selected, at?.extra) : undefined;
}

// ── Overlay bubbles' frames, drawn by the app ───────────────────────────────
//
// A bubble on the board (OverlayBubble — the character's actions, a Y
// connection's choices, a name prompt, a want's line…) keeps its contents,
// its fill and its shadow here; framed by an app, its tail and its arrival
// are the app's: a native control of kind 'frame' at the box the bubble
// occupies, followed every frame, with the fill the box took (its computed
// background) for the tail to continue — whatever the design and the light.
// No outline on either side. The app's frame takes no touches, so the buttons
// inside are pressed as ever.

// Looked at on the one frame loop (frameLoop, kind 'follow'): every frame
// while the board moves — a zoom, a scroll, a walk, a moment after an input —
// or while a bubble is found moving (an arrival, a tile it follows); otherwise
// a look now and then. Read every frame for as long as a bubble was up (any
// character's line), the box and its fill forced a style pass sixty times a
// second on a board standing still (2026-12-27).

interface HostBubble { el: HTMLElement; tail: boolean; last: string }
const hostBubbles = new Map<string, HostBubble>();
let bubblesOff: (() => void) | null = null;

/** Each bubble's box, sent when it changed; true when one moved (frames go on). */
function lookAtBubbles(): boolean {
  let moved = false;
  for (const [id, b] of hostBubbles) {
    const r = b.el.getBoundingClientRect();
    if (r.width <= 0) {
      if (b.last !== 'gone') { removeHostControl(id); b.last = 'gone'; }
      continue;
    }
    const at = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    const color = getComputedStyle(b.el).backgroundColor;
    const key = `${at.x},${at.y},${at.w},${at.h},${color}`;
    if (key === b.last) continue;
    b.last = key;
    moved = true;
    setHostControl(id, { id, kind: 'frame', items: [], tail: b.tail, color, at });
  }
  return moved;
}

/** A bubble's box, for the app to frame while it is on screen (OverlayBubble). */
export function useHostBubble(el: HTMLElement | null, tail: boolean): void {
  const id = useRef(`bubble-${Math.random().toString(36).slice(2)}`).current;
  useEffect(() => {
    if (!nativeHost || !el) return;
    hostBubbles.set(id, { el, tail, last: '' });
    if (!bubblesOff) bubblesOff = onFrame('host-bubbles', lookAtBubbles, 'follow');
    // Its size changing (words coming in) is looked at at once.
    const sized = new ResizeObserver(() => wakeFrames(undefined, 'bubble-size'));
    sized.observe(el);
    return () => {
      sized.disconnect();
      hostBubbles.delete(id);
      removeHostControl(id);
      if (!hostBubbles.size && bubblesOff) { bubblesOff(); bubblesOff = null; }
    };
  }, [id, el, tail]);
}

// ── Buttons a page adds to the app's pill ───────────────────────────────────
//
// What a page draws in the GUI's own control pill (an extension's pillCells —
// the board's mode lamp) is not drawn in an app, which hides the page's
// header and its pill. Such a page hands its button over here instead, and it
// goes out with the header's buttons — on the app's pill, pressed like them.

export interface HostExtraButton extends HostButton { run: () => void }

export const useHostExtraButtonsStore = create<{
  buttons: Record<string, HostExtraButton>;
  set: (b: HostExtraButton) => void;
  remove: (id: string) => void;
}>((set) => ({
  buttons: {},
  set: (b) => set(s => ({ buttons: { ...s.buttons, [b.id]: b } })),
  remove: (id) => set(s => { const next = { ...s.buttons }; delete next[id]; return { buttons: next }; }),
}));

/**
 * A tap felt in the hand, framed by an app: a card picked up (lift) or put
 * down (drop), the character landing on a want or a thing (land), an action
 * chosen on a card's overlay (choose), the overlay coming up (show). A web view
 * has no vibration of its own on iOS, so the app plays it. Nothing outside an
 * app.
 */
export function hostHaptic(kind: 'lift' | 'drop' | 'land' | 'choose' | 'show'): void {
  if (nativeHost) postToHost({ type: 'haptic', kind });
}

/**
 * A line said aloud — what the character just landed on (what its bubble
 * says, else a want's type and name, a thing's value). Said by the app
 * framing the page (its setting decides), or, in a browser, by the page itself
 * (speechSynthesis, pageSpeak): the line before is cut off either way.
 * `voice` picks the voice — the same key, the same voice, every time (a
 * want's type) — and `variant` shades it a little (a want's own id), so two
 * wants of one type are still told apart. `toggle`: if something is still
 * being said, that is stopped and this is not said (X pressed again — stop);
 * otherwise this is said (X — read, or read again). `queue`: said after what
 * is being said, a breath apart (SPEAK_GAP_MS), not over it — several at one
 * place answering in turn; a line not queued cuts off all still to be said.
 * `lang`: the language the line is in, and so the voices it is said in —
 * Japanese unless it says English (a character who speaks English).
 */
export function hostSpeak(text: string, who?: { voice?: string; variant?: string; toggle?: boolean; queue?: boolean; lang?: SpeakLang }): void {
  if (!text) return;
  // A clock time read as Japanese says it (6時1分) — an English line keeps its own.
  const said = who?.lang === 'en' ? text : spokenText(text);
  if (nativeHost) { postToHost({ type: 'speak', text: said, ...who }); return; }
  pageSpeak(said, who);
}

/** Whatever hostSpeak is saying, stopped — by the app framing the page, or
 *  the browser's own voice (Escape: the panel closed, and its words with it). */
export function hostHush(): void {
  if (nativeHost) { postToHost({ type: 'hush' }); return; }
  pageQueue = [];
  if (pageGap) { clearTimeout(pageGap); pageGap = null; }
  if (pageSpeechReady()) window.speechSynthesis.cancel();
}

/** Whether the app framing the page reads aloud (its setting): false outside an app. */
export function hostSpeaks(): boolean {
  return nativeHost && window.__mywantHost?.speaks === true;
}

/** Whether a line given to hostSpeak is said: by the app framing the page
 *  (which also asks its setting), or by the browser's own voice. */
export function canSpeak(): boolean {
  return nativeHost || pageSpeechReady();
}

function pageSpeechReady(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/** The language a line is read in: its voices, and how the browser is told. */
export type SpeakLang = 'ja' | 'en';

/**
 * The browser's voices in a language that read plainly: a Mac also lists its
 * novelty voices (Grandma, Bubbles, Zarvox …), and one of them read a route's
 * times as a cartoon would (2026-12-04). The ordinary ones when there are any
 * — Kyoko, Otoya, Hattori, O-ren; Samantha, Alex, Daniel, Karen, Moira;
 * Google's, Microsoft's, Siri — else every voice in that language.
 */
const PLAIN_VOICE = /Kyoko|Otoya|Hattori|O-ren|Samantha|Alex|Daniel|Karen|Moira|Tessa|Google|Microsoft|Siri/i;
function readingVoices(all: SpeechSynthesisVoice[], lang: SpeakLang = 'ja'): SpeechSynthesisVoice[] {
  const inLang = all.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
  const plain = inLang.filter(v => PLAIN_VOICE.test(v.name));
  return plain.length ? plain : inLang;
}

/** A string's hash, 0–1: the same key, the same place every time. */
function keyed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/**
 * Said by the browser (speechSynthesis), as the app says it: a Japanese voice
 * chosen by `voice` among the ones the browser has, a pitch a little its own
 * by `variant`, a little quicker than plain. Chrome says nothing until the
 * page has had a click or a key (as with its sounds).
 */
/** The breath between one queued line and the next (the app keeps the same). */
export const SPEAK_GAP_MS = 500;

/** Lines waiting their turn in the browser's voice, and the gap's timer. */
let pageQueue: { text: string; who?: { voice?: string; variant?: string; lang?: SpeakLang } }[] = [];
let pageGap: ReturnType<typeof setTimeout> | null = null;

function pageSpeak(text: string, who?: { voice?: string; variant?: string; toggle?: boolean; queue?: boolean; lang?: SpeakLang }): void {
  if (!pageSpeechReady()) return;
  const synth = window.speechSynthesis;
  if (who?.queue && (synth.speaking || synth.pending || pageGap || pageQueue.length)) {
    pageQueue.push({ text, who });
    return;
  }
  pageQueue = [];
  if (pageGap) { clearTimeout(pageGap); pageGap = null; }
  if (who?.toggle && (synth.speaking || synth.pending)) { synth.cancel(); return; }
  synth.cancel();
  pageUtter(text, who);
}

function pageUtter(text: string, who?: { voice?: string; variant?: string; lang?: SpeakLang }): void {
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(text);
  // Done: the next in line, after a breath.
  u.onend = () => {
    if (!pageQueue.length) return;
    pageGap = setTimeout(() => {
      pageGap = null;
      const next = pageQueue.shift();
      if (next) pageUtter(next.text, next.who);
    }, SPEAK_GAP_MS);
  };
  const lang = who?.lang ?? 'ja';
  u.lang = lang === 'en' ? 'en-US' : 'ja-JP';
  const voices = readingVoices(synth.getVoices(), lang);
  if (voices.length) u.voice = voices[Math.floor(keyed(who?.voice ?? '') * voices.length)];
  u.pitch = 0.9 + keyed(`${who?.voice ?? ''}|${who?.variant ?? ''}`) * 0.3;
  u.rate = 1.15;
  synth.speak(u);
}

/**
 * The words as they are to be read, not as they are written: a clock time
 * 06:01 as 6時1分 (06:00 as 6時) — read as it stands, a voice says the digits
 * and the colon, or zero-six. Done here, once, for every voice that reads it.
 */
export function spokenText(text: string): string {
  return text.replace(/(^|[^\d:])(\d{1,2}):(\d{2})(?![\d:])/g, (all, before: string, h: string, m: string) => {
    const hh = Number(h), mm = Number(m);
    if (hh > 47 || mm > 59) return all;
    return `${before}${hh}時${mm ? `${mm}分` : ''}`; // i18n-ok: how the Japanese voice reads a time
  });
}

/**
 * What is being picked up is round (a thing's ball): framed by an app, the
 * app draws the lifted picture — a web view on a phone takes no drag image
 * from the page (setDragImage) and would carry the ball's square box. `rect`
 * is where it is on screen. Nothing outside an app.
 */
export function hostDragShape(rect: DOMRect, shape: 'circle'): void {
  if (nativeHost) postToHost({ type: 'drag-shape', shape, x: rect.left, y: rect.top, w: rect.width, h: rect.height });
}

// ── Native controls ──────────────────────────────────────────────────────────
//
// One way for everything the app draws natively for this page and hands back
// presses from: the page says which controls there are — what kind each is,
// its items, and where it stands on screen if that matters — and the app
// draws each kind its own way (a pill of buttons, the software pad, a ring
// of chips around the character) and sends every press back to the control
// that drew it, by id. The same for the board's tab and the app's browser.
//
//   page → app   { type: 'controls', list: HostControl[] }  (the whole list, on change)
//   app  → page  window.__mywantHost.input(control, item, phase)
//
// phase: 'press' for a button pressed once; 'down' and 'up' for what is held
// (the pad's arrows and face buttons).

export type HostControlKind = 'pill' | 'pad' | 'ring' | 'frame' | 'tabs' | 'chat' | 'pick' | 'actions' | 'choices';
export type HostInputPhase = 'press' | 'down' | 'up';

export interface HostControlItem {
  id: string;
  label?: string;
  /** Shown but not pressable now. */
  disabled?: boolean;
  /** A Lucide icon name; the app picks its own glyph for it. */
  icon?: string;
  /** A second, smaller line. */
  detail?: string;
  /** What it is, for its colour: want, thing, aim… */
  tone?: string;
  /** On: its mode, its latch, the one being pointed at. */
  active?: boolean;
  /** A pill button that is a page: where it goes. */
  href?: string;
  /** A pill button kept in the "…" menu rather than on the pill. */
  more?: boolean;
  /** A picture (a data: URL) the app draws in place of the label's emoji. */
  image?: string;
  /** A ring's chip standing on what it names, in the page's px, rather than in
   *  the ring round the centre (攻撃's targets); a press is its id. */
  at?: { x: number; y: number };
  /** Which way such a chip's arrow points. */
  dir?: 'up' | 'down' | 'left' | 'right';
  /** A tab with something in it (the dot on its icon). */
  badge?: boolean;
  /** A tab with nothing in it yet, drawn faint (still pressable). */
  dim?: boolean;
  /** Its own colour (a CSS colour): a pick's want tile, its parameter card;
   *  a question's answer to take (look go): the speaker's, white reading on it. */
  color?: string;
  /** A question's answer as AskPicker draws it (choices): go filled in its
   *  colour, quiet words only, stop red-lined, plain, on (taken), chosen
   *  (answered, kept ticked), faded (not answered). `tone` says the old way. */
  look?: 'go' | 'quiet' | 'stop' | 'plain' | 'on' | 'chosen' | 'faded';
  /** Its mark when it has no icon: its number. */
  mark?: string;
  /** A tag on its shoulder (おすすめ). */
  tag?: string;
  /** A card's colours, as the page computed them (rgb()): a pick's parameter
   *  card, drawn by the app as the page draws it. */
  colors?: { fill: string; badge: string; ink: string; icon: string; value: string };
}

export interface HostControl {
  id: string;
  kind: HostControlKind;
  items: HostControlItem[];
  /** Where it stands, in the page's px, for a control tied to a place on
   *  screen (a ring's centre, a frame's box). */
  at?: { x: number; y: number; w?: number; h?: number };
  /** A colour the control takes (the driven character's, for the pad; a
   *  frame's fill, as CSS computed it, for its tail). */
  color?: string;
  /** A frame with a tail, pointing down at what it is about. */
  tail?: boolean;
  /** What of `at` is on screen — the box it scrolls in, in the page's px:
   *  the app draws it cut to this (a chat's room, half scrolled away). */
  clip?: { x: number; y: number; w: number; h: number };
  /** A grid's columns (choices). */
  columns?: number;
}

export interface HostControls { type: 'controls'; list: HostControl[] }

type HostControlInput = (item: string, phase: HostInputPhase) => void;
const hostControls = new Map<string, { control: HostControl; input: HostControlInput }>();
let lastControls = '';
let controlsQueued = false;

function sendControls() {
  controlsQueued = false;
  const list = [...hostControls.values()].map(c => c.control);
  const key = JSON.stringify(list);
  if (key === lastControls) return;
  lastControls = key;
  postToHost({ type: 'controls', list });
}

/** The list goes out once per turn, however many controls changed in it. */
function queueControls() {
  if (controlsQueued) return;
  controlsQueued = true;
  queueMicrotask(sendControls);
}

if (nativeHost && window.__mywantHost) {
  window.__mywantHost.input = (control, item, phase) => hostControls.get(control)?.input(item, phase);
}

/** A control for the app to draw, or to draw as it now is; presses on it come to `input`. */
export function setHostControl(id: string, control: HostControl, input: HostControlInput = () => {}): void {
  if (!nativeHost) return;
  hostControls.set(id, { control, input });
  queueControls();
}

/** The control is gone. */
export function removeHostControl(id: string): void {
  if (hostControls.delete(id)) queueControls();
}

/**
 * A control the app draws natively while `control` is non-null, whose presses
 * come back to `input`. Changing what it says (an item lit, a ring moving
 * with the character) sends the list again; nothing at all outside an app.
 */
export function useHostControl(control: HostControl | null, input: HostControlInput): void {
  const latest = useRef(input);
  latest.current = input;
  const id = control?.id;
  const shape = control ? JSON.stringify(control) : '';
  useEffect(() => {
    if (!nativeHost || !control || !id) return;
    hostControls.set(id, { control, input: (item, phase) => latest.current(item, phase) });
    queueControls();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, shape]);
  useEffect(() => {
    if (!nativeHost || !id) return;
    return () => { hostControls.delete(id); queueControls(); };
  }, [id]);
}

/**
 * A panel's tab strip, drawn by the app (kind 'tabs'): in a panel page framed
 * by an app (nativePanelPage — the phone's sheet, the Mac's drawer), a tab bar
 * hands its tabs over and keeps their room, an empty box of its own height,
 * whose place on the page goes with them; the app draws its own strip there,
 * and a tab pressed comes back as onChange. Anywhere else, the page's own bar.
 *
 * Returns the ref for that box, or null where the page draws the bar itself.
 */
export function useHostTabs(
  tabs: { id: string; label: string; icon: string; active: boolean; badge?: boolean; dim?: boolean;
    /** A count (or ★, required and not yet filled) on the tab's icon. */
    count?: string; alert?: boolean }[],
  onChange: (id: string) => void,
): RefObject<HTMLDivElement> | null {
  const box = useRef<HTMLDivElement>(null);
  const uid = useId();
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const native = nativeHost && nativePanelPage;
  useEffect(() => {
    if (!native) return;
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setAt(prev => {
        const next = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        return prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next;
      });
    };
    // Every frame, not on resize alone: a panel's pages slide in sideways (a
    // transform, which no observer reports), and a strip measured as its page
    // began to slide was drawn a panel's width off to the side.
    let raf = 0;
    const tick = () => { measure(); raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [native]);
  useHostControl(native && at ? {
    id: `tabs-${uid}`,
    kind: 'tabs',
    at,
    items: tabs.map(t => ({ id: t.id, label: t.label, icon: t.icon, active: t.active, badge: t.badge, dim: t.dim,
      detail: t.count, tone: t.alert ? 'alert' : undefined })),
  } : null, (item, phase) => { if (phase === 'press') onChange(item); });
  return native ? box : null;
}

// ── A panel's own buttons, drawn by the app ─────────────────────────────────
//
// A panel's primary action — Add Want's add, Add Thing's add or save — is
// drawn by the app as its tab strip is (kind 'actions'), where an app says it
// can (actionBars): the page keeps the button's room, an empty box the
// button's size, follows where it is every frame, and runs the same action on
// a press there. Anywhere else, the page's own button.

/** The app draws a panel's buttons in the room the page keeps for them. */
export const hostDrawsActions: boolean = nativeHost && !!window.__mywantHost?.actionBars;

export interface HostActionItem {
  id: string;
  label: string;
  /** A Lucide icon name. */
  icon: string;
  disabled?: boolean;
  /** Its colour: add, save, deploy (the page's button's). */
  tone?: string;
}

/** Room for a panel's buttons, for the app to draw them in — the ref goes on
 *  the room; null where the page draws its own. */
export function useHostActions(items: HostActionItem[], onPress: (id: string) => void): RefCallback<HTMLDivElement> | null {
  // The room as it comes and goes: a panel's footer may be drawn after the
  // panel itself (a form's, once its type is known), so it is followed from
  // when it is there, not looked for once.
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const uid = useId();
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const native = hostDrawsActions && nativePanelPage;
  useEffect(() => {
    if (!native || !el) { setAt(null); return; }
    // Every frame, as a tab strip's room: a panel slides in sideways.
    let raf = 0;
    const tick = () => {
      const r = el.getBoundingClientRect();
      setAt(prev => {
        const next = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        return prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next;
      });
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [native, el]);
  useHostControl(native && at && at.w > 0 ? {
    id: `actions-${uid}`,
    kind: 'actions',
    at,
    items: items.map(i => ({ id: i.id, label: i.label, icon: i.icon, disabled: i.disabled, tone: i.tone })),
  } : null, (item, phase) => { if (phase === 'press') onPress(item); });
  return native ? setEl : null;
}

/** A panel's primary button handed to the app's dock — the row along the top
 *  of a phone's sheet, beside its pill, at its right end (no room kept on the
 *  page: the control has no `at`). True where the app draws it there; the
 *  page then draws nothing of it. A Mac's drawer has no such row. */
export const hostDocksActions: boolean = hostDrawsActions && nativePanelPage && !window.__mywantHost?.sideSheets;

export function useHostDockAction(item: HostActionItem | null, onPress: () => void): boolean {
  const uid = useId();
  useHostControl(hostDocksActions && item ? {
    id: `dock-${uid}`,
    kind: 'actions',
    items: [{ id: item.id, label: item.label, icon: item.icon, disabled: item.disabled, tone: item.tone }],
  } : null, (_id, phase) => { if (phase === 'press') onPress(); });
  return hostDocksActions && !!item;
}

// ── A chat want's conversation, drawn by the app ────────────────────────────
//
// An app that says so (chatThreads) draws a chat want's talk — the robot's, a
// character's, a coding agent's — in its own chat window's lines, as it does
// the want's corner card. A card on the page then leaves the room where its
// thread would be and tells the app where it is, as a native control of kind
// 'chat' (its one item the want's id), followed every frame as the list
// scrolls; and where it is cut by the box it scrolls in (clip).

/** The app draws chat wants' conversations (see above). */
export const hostDrawsChats: boolean = nativeHost && !!window.__mywantHost?.chatThreads;

function scrollBoxOf(el: HTMLElement): DOMRect | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (/(auto|scroll|hidden)/.test(s.overflowY + s.overflowX)) return p.getBoundingClientRect();
  }
  return null;
}

/** Room for a chat want's conversation, for the app to draw it in: the ref goes on the room. */
export function useHostChatThread(wantId: string | undefined): RefCallback<HTMLElement> {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const id = useRef(`chat-${Math.random().toString(36).slice(2)}`).current;
  useEffect(() => {
    if (!hostDrawsChats || !el || !wantId) return;
    let last = '';
    let raf = 0;
    const look = () => {
      const r = el.getBoundingClientRect();
      let left = 0, top = 0, right = window.innerWidth, bottom = window.innerHeight;
      const box = scrollBoxOf(el);
      if (box) {
        left = Math.max(left, box.left); top = Math.max(top, box.top);
        right = Math.min(right, box.right); bottom = Math.min(bottom, box.bottom);
      }
      const seen = r.width > 0 && r.height > 0 && r.right > left && r.left < right && r.bottom > top && r.top < bottom;
      const control: HostControl | null = seen ? {
        id, kind: 'chat', items: [{ id: wantId }],
        at: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
        clip: { x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) },
      } : null;
      const key = JSON.stringify(control);
      if (key !== last) {
        last = key;
        if (control) setHostControl(id, control); else removeHostControl(id);
      }
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => { cancelAnimationFrame(raf); removeHostControl(id); };
  }, [el, wantId, id]);
  return setEl;
}

// ── A question's choices, drawn by the app ──────────────────────────────────
//
// An app that says so (choices) draws the answers to a want's question — the
// robot's bubble, its chat — as its own buttons, in the room the page keeps
// for them (AskPicker): a native control of kind 'choices', its items the
// answers (tone: yes, no, leave, done, choice, reply; active: recommended or
// taken), laid out in `columns`, followed every frame as the board pans and
// the chat scrolls, and cut by the box it scrolls in (clip).

/** The app draws questions' choices (see above). */
export const hostDrawsChoices: boolean = nativeHost && !!window.__mywantHost?.choices;

/** Room for a question's choices, for the app to draw them in: the ref goes on the room. */
export function useHostChoices(items: HostControlItem[], columns: number, onPress: (id: string) => void): RefCallback<HTMLElement> {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const id = useRef(`choices-${Math.random().toString(36).slice(2)}`).current;
  const press = useRef(onPress);
  press.current = onPress;
  const itemsKey = JSON.stringify(items);
  useEffect(() => {
    if (!hostDrawsChoices || !el || items.length === 0) return;
    let last = '';
    let raf = 0;
    const look = () => {
      const r = el.getBoundingClientRect();
      let left = 0, top = 0, right = window.innerWidth, bottom = window.innerHeight;
      const box = scrollBoxOf(el);
      if (box) {
        left = Math.max(left, box.left); top = Math.max(top, box.top);
        right = Math.min(right, box.right); bottom = Math.min(bottom, box.bottom);
      }
      const seen = r.width > 0 && r.height > 0 && r.right > left && r.left < right && r.bottom > top && r.top < bottom;
      const control: HostControl | null = seen ? {
        id, kind: 'choices', items, columns,
        at: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
        clip: { x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) },
      } : null;
      const key = JSON.stringify(control);
      if (key !== last) {
        last = key;
        if (control) setHostControl(id, control, (item, phase) => { if (phase === 'press') press.current(item); });
        else removeHostControl(id);
      }
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => { cancelAnimationFrame(raf); removeHostControl(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el, itemsKey, columns, id]);
  return setEl;
}

// Low Power Mode, as the app says it is (__mywantHost.lowPower, then
// lowPowerMode on a change). Asked for again once loaded: the value the app
// announces at a page's start is the one of the web view's making, and a page
// loaded later would otherwise keep a stale one. A browser says nothing: false.
let lowPowerNow = false;
const lowPowerListeners = new Set<(on: boolean) => void>();
if (nativeHost && typeof window !== 'undefined' && window.__mywantHost) {
  const told = (on: boolean) => {
    if (on === lowPowerNow) return;
    lowPowerNow = on;
    lowPowerListeners.forEach(fn => fn(on));
  };
  window.__mywantHost.lowPowerMode = told;
  told(!!window.__mywantHost.lowPower);
  postToHost({ type: 'low-power' });
}

/** Whether the device is in Low Power Mode now (only the app knows; false in a browser). */
export function hostLowPower(): boolean { return lowPowerNow; }

/** Told when Low Power Mode goes on or off. */
export function onHostLowPower(fn: (on: boolean) => void): () => void {
  lowPowerListeners.add(fn);
  return () => { lowPowerListeners.delete(fn); };
}
