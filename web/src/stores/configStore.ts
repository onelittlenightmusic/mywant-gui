import { create } from 'zustand';
import { ServerConfig } from '@/types/config';
import { apiClient } from '@/api/client';
import { send } from '@/api/outbox';
import { combinePatches, mergePatch } from '@/utils/ext';

// Dark mode, the canvas ground colour and the sound flag are pushed from
// hooks/useDisplaySettings, driven by my character.

interface ConfigStore {
  config: ServerConfig | null;
  loading: boolean;
  error: string | null;
  fetchConfig: () => Promise<void>;
  updateConfig: (updates: Partial<ServerConfig>) => Promise<void>;
  applyColorMode: (mode: 'light' | 'dark' | 'system') => void;
}

/**
 * Config changes still owed to the server, keyed so a newer value for the same
 * setting replaces an older one rather than queueing behind it.
 *
 * The retrying is api/outbox's; this keeps only that several settings
 * changed close together go in one PATCH.
 */
const pendingUpdates = new Map<string, unknown>();

/** Push whatever is owed. The outbox is what makes sure it lands. */
function deliverPending(): void {
  send('server-config', 'config change', async () => {
    const batch = Object.fromEntries(pendingUpdates) as Parameters<typeof apiClient.patchServerConfig>[0];
    if (Object.keys(batch).length === 0) return;
    const updated = await apiClient.patchServerConfig(batch);
    // Only clear what this attempt actually carried: anything set while it was
    // in flight is newer and still owed.
    for (const [k, v] of Object.entries(batch)) {
      if (pendingUpdates.get(k) === v) pendingUpdates.delete(k);
    }
    useConfigStore.setState({ config: updated, error: null });
    if (pendingUpdates.size > 0) deliverPending();
  });
}

export const useConfigStore = create<ConfigStore>((set, get) => ({
  config: null,
  loading: false,
  error: null,

  fetchConfig: async () => {
    set({ loading: true, error: null });
    try {
      const config = await apiClient.getServerConfig();
      set({ config, loading: false });
    } catch (err) {
      console.error('Failed to fetch config:', err);
      const fallback: ServerConfig = {
        port: 8080,
        host: 'localhost',
        debug: false,
        header_position: 'top',
        color_mode: 'system',
        card_height: 'sm',
      };
      set({ 
        error: err instanceof Error ? err.message : 'Failed to fetch config', 
        loading: false,
        config: fallback
      });
    }
  },

  updateConfig: async (updates) => {
    const current = get().config;
    if (!current) return;

    // Applied before the request and not rolled back (the pad and header answer at once); the response replaces it.
    // `ext` is a patch, merged as the server does (utils/ext).
    const merged: Partial<ServerConfig> = updates.ext
      ? { ...updates, ext: mergePatch(current.ext, updates.ext) as ServerConfig['ext'] }
      : updates;
    set({ config: { ...current, ...merged } });

    // A failed request keeps trying rather than undoing; setting the same key again supersedes a pending retry.
    for (const key of Object.keys(updates)) {
      const value = updates[key as keyof typeof updates];
      // Two ext patches before a delivery are one patch, not the later one.
      pendingUpdates.set(key, key === 'ext' ? combinePatches(pendingUpdates.get('ext'), value) : value);
    }
    deliverPending();
  },

  applyColorMode: (mode) => {
    const root = window.document.documentElement;
    const isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  },
}));
