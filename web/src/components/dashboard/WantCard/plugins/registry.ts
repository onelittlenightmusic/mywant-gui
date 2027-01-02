import React from 'react';
import { Want } from '@/types/want';
import { typeLabelsOf } from '@/utils/wantLabels';

/**
 * The card is the one embedded in a panel (the details sidebar, or an app's
 * sheet), not one in a list or floating over the board. A tap on a card in a
 * list or floating is a request for its panel; only the embedded card's
 * content does its own thing on a tap — a web want's page opening its site.
 */
export const CardEmbeddedContext = React.createContext(false);

/**
 * The content is being drawn on the want's tile, as its face up close (the
 * canvas's WantTileFace) — a picture of the card, with no input and many on
 * the board at once. A card that is live in itself (a framed page) draws a
 * still of itself here instead.
 */
export const TileFaceContext = React.createContext(false);

// Props passed to every want card plugin's ContentSection.
// Keep this minimal — derive extra values inside each plugin from `want`.
export interface WantCardPluginProps {
  want: Want;
  isChild: boolean;
  isControl: boolean;
  isFocused: boolean;
  isSelectMode: boolean;
  onView: (want: Want) => void;
  onViewResults?: (want: Want) => void;
  onSliderActiveChange?: (active: boolean) => void;
  /** True when keyboard/gamepad has drilled into this control's inner focus */
  isInnerFocused?: boolean;
  /** Called by the plugin to enter inner focus via mouse/touch (e.g. clicking a control that has no keyboard/gamepad available) */
  onEnterInnerFocus?: () => void;
  /** Called by the plugin to exit inner focus back to the card */
  onExitInnerFocus?: () => void;
  /** True when the card is shown in the expanded portal overlay */
  isExpanded?: boolean;
}

export interface WantCardPlugin {
  /** One or more want type names this plugin handles */
  types: string[];
  /**
   * Labels a want must carry for this plugin to handle it when no plugin is
   * registered for its type — for families of generated types (every captured
   * web want is its own type, www_google_com_web and so on) that share a card.
   */
  labels?: Record<string, string>;
  /** Type-specific content rendered in the card body */
  ContentSection: React.ComponentType<WantCardPluginProps>;
  /** When true, suppresses the default final result JSON display */
  hideFinalResult?: boolean;
  /**
   * Whether the card is drawn on the want's tile up close (on unless false): display only; live content draws a still
   * under TileFaceContext (StaticMap, EmbeddedPage); with no still, no face — false or a function of the want.
   */
  tileFace?: boolean | ((want: Want) => boolean);
}

const pluginRegistry = new Map<string, WantCardPlugin>();
const labelPlugins: WantCardPlugin[] = [];
const registryListeners = new Set<() => void>();

export function registerWantCardPlugin(plugin: WantCardPlugin): void {
  for (const type of plugin.types) {
    pluginRegistry.set(type, plugin);
  }
  if (plugin.labels) labelPlugins.push(plugin);
  registryListeners.forEach(fn => fn());
}

export function getWantCardPlugin(type: string, labels?: Record<string, string>): WantCardPlugin | undefined {
  const byType = pluginRegistry.get(type);
  if (byType) return byType;
  // Its type's labels count too (form-type: web is the type's).
  const all = { ...typeLabelsOf(type), ...(labels ?? {}) };
  return labelPlugins.find(p =>
    Object.entries(p.labels!).every(([k, v]) => all[k] === v));
}

export function onPluginRegistered(cb: () => void): () => void {
  registryListeners.add(cb);
  return () => registryListeners.delete(cb);
}
