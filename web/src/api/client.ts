/** A notice told as a device's own notification (notices.go), with its rating now. */
export interface ToldNotice {
  id: string;
  at: string;
  wantId: string;
  want: string;
  wantType?: string;
  /** From a character (engine character_timings.go), not a want: who. */
  character?: string;
  text: string;
  moment?: string;
  timings?: string[];
  rating?: 'up' | 'down';
  ratedBy?: string;
  ratedAt?: string;
  /** Read — on a device, the board, or in the notices tab — and how it was
   *  first read. */
  read?: boolean;
  readBy?: NoticeReadBy;
}

/** How a notice was read: its notification pressed (opened) or swept away
 *  (dismissed), rated, its words said near the person on the board (near),
 *  or pressed in the notices tab (list). */
export type NoticeReadBy = 'opened' | 'dismissed' | 'rated' | 'near' | 'list' | 'seen' | string;

/** One thing a character remembers hearing (character_memory.go). */
export interface CharacterMemoryItem {
  wantId: string;
  wantName?: string;
  wantType?: string;
  say: string;
  mood: string;
  /** How much it moved them, 0..1. */
  impact: number;
  at: string;
  x: number;
  y: number;
}

/** A character's mood and what they remember, newest first. */
export interface CharacterMemory {
  character: string;
  mood: string;
  /** How strongly, 0..1, faded to now. */
  intensity: number;
  moodAt?: string;
  memories: CharacterMemoryItem[];
}

/** A tile a character saw (character_seen.go): rotation and length lie as on
 *  the board (cells past its anchor: 0 right, 90 down, 180 left, 270 up). */
export interface CharacterSeenTile {
  id: string; name: string; type?: string; kind: string; x: number; y: number;
  color?: string; rotation?: number; length?: number;
  at: string; now?: boolean; mood?: string; say?: string;
}

/** The board as one character has seen it today (character_seen.go). */
export interface CharacterSeen {
  id: string;
  since: string;
  /** How far they see, in cells. */
  radius: number;
  /** Where they stand now. */
  now?: { x: number; y: number };
  place?: string;
  near?: boolean;
  mood: string;
  /** Each cell seen, with when it was seen last. */
  seen: { x: number; y: number; at: string }[];
  /** Where they stood, in the order they stood there — the way they went
   *  today, the last where they stand now. */
  path?: { x: number; y: number; at: string }[];
  /** What is on a seen cell: now — seen from where they stand now; mood and
   *  say — what they remember hearing from it. */
  tiles: CharacterSeenTile[];
  /** The characters they see now. */
  others: { id: string; name: string; avatar?: string; color?: string; x: number; y: number }[];
  tilesSeen: number;
  tilesAll: number;
}

/** A character's story in figures (story_stats.go). */
export interface CharacterStoryStats {
  character: string;
  days: number;
  events: number;
  /** The part of the day it is now (朝・昼・夕方・夜). */
  now: string;
  kinds: Record<string, number>;
  parts: { part: string; events: number; home?: string; kind?: string; asks?: number; of?: number }[];
  wants: { id: string; name: string; type: string; opens: number; arrives: number; score: number }[];
}

import axios, { AxiosInstance, AxiosError, AxiosHeaders } from 'axios';

/** One murmur as the engine keeps it (want-spec Murmur), the parts read here. */
export interface WantMurmur {
  metadata?: { id?: string; at?: string; labels?: Record<string, string> };
  spec?: {
    from?: { kind?: string; id?: string; name?: string; type?: string };
    to?: { kind?: string; id?: string; name?: string };
    timings?: string[];
    text?: string;
    replyTo?: string;
  };
}

/** A line of a want's conversation (GET /wants/{id}/conversation). */
export type ConversationKind = 'chat-message' | 'chat-response' | 'murmur' | 'heard' | 'outside' | 'inquiry' | 'answer';
export interface ConversationLine {
  kind: ConversationKind;
  /** Said by this want. */
  mine: boolean;
  murmur: WantMurmur;
  /** A chat line as the chat shows it. */
  chat?: Record<string, any>;
}
import { wantsFromWire } from './wantWire';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { WantPatch,
  Want,
  WantDetails,
  WantResults,
  CreateWantRequest,
  UpdateWantRequest,
  SuspendResumeResponse,
  WantStatusResponse,
  RiffProposal,
  ResultHistoryEntry
} from '@/types/want';
import { HealthCheck, ApiError, ErrorHistoryEntry, ErrorHistoryResponse, LogsResponse } from '@/types/api';
import { Constellation, ConstellationKind } from '@/types/constellation';
import {
  AgentResponse,
  CreateAgentRequest,
  CapabilityResponse,
  CreateCapabilityRequest,
  AgentsListResponse,
  CapabilitiesListResponse,
  FindAgentsByCapabilityResponse
} from '@/types/agent';
import {
  GenericRecipe,
  RecipeListResponse,
  RecipeCreateResponse,
  RecipeUpdateResponse,
  RecipeMetadata,
  StateDef,
  WantRecipeAnalysis,
} from '@/types/recipe';
import {
  WantTypeListResponse,
  WantTypeDetailResponse,
  WantTypeExamplesResponse,
  LabelsResponse,
} from '@/types/wantType';
import { WorldSummary, OpenWorldResponse } from '@/types/world';
import {
  InteractSession,
  InteractMessageRequest,
  InteractMessageResponse,
  InteractDeployRequest,
  InteractDeployResponse,
} from '@/types/interact';
import {
  CreateDraftWantData,
  UpdateDraftWantData,
  DRAFT_WANT_LABEL,
} from '@/types/draft';
import { ServerConfig } from '@/types/config';
import { ThingEvent, ThingStats, ThingFull } from '@/types/thing';
import {
  Achievement, AchievementListResponse, CreateAchievementRequest,
  AchievementRule, AchievementRuleListResponse, CreateRuleRequest,
} from '@/types/achievement';
import { Character, CharacterContext, CharacterDisplay, RemoteCursor } from '@/types/character';
import { characterOf, charactersOf } from '@/shared/characterDocument';
import { KataListResponse, KataRecord, LiveKataResponse } from '@/types/kata';
import { CANVAS_LABEL_X, CANVAS_LABEL_Y, isSystemWant } from '@/utils/wantPlacement';
import { Cell, knownCursorManCell } from '@/utils/cursorManCell';
import { useReflectingStore, boardPartsWritten, boardPartRead } from '@/stores/reflectingStore';

/** This page is a panel or a card inside an app's frame (lib/nativeHost), or
 *  a page opened only to watch (?watch: the board as a character, for a
 *  picture of it — mywant-guiex dev-scripts/boardshot): it shows this
 *  person's GUI, and writes back none of its screen state. Opened as the
 *  phone's character, a reload of the watching page wrote that character's
 *  place as (0, 0) — its own default — and moved the person (2026-12-18). */
const hostViewOnly = typeof window !== 'undefined' && (
  new URLSearchParams(location.search).has('watch') ||
  (!!window.__mywantHost && (
    new URLSearchParams(location.search).has('__panel') || location.pathname.startsWith('/panel/card/'))));

/** One pill the robot offers in its chat (GET /api/v1/robot/suggestions). */
export interface RobotSuggestion {
  id: string; pill: string; ask: string; p?: number;
  /** The want it is about (none when it makes one), and its type: drawn with that type's icon. */
  wantId?: string; type?: string;
}

/** A capture into a whole want, read and proposed one of its answers. */
export interface CaptureProposal {
  thing: string;
  thingLabel: string;
  want: string;
  wantName: string;
  /** The answer: `<want id>/result/<key>`, and what it is for a person. */
  answer: string;
  answerLabel: string;
  /** The constellation proposed — the answer's own, when it has one. */
  constellation: string;
  existing: boolean;
  by?: string;
  /** Until when whatever captured it asks about it itself (RFC3339). */
  askedUntil?: string;
}

/** How a want's line feels (engine core/want_voice.go, moodOf). */
export type WantVoiceMood = 'joy' | 'eager' | 'calm' | 'waiting' | 'sad' | 'worried';

/** What a want says when someone stands on it, and how it feels about it. */
export interface WantVoiceLine {
  say: string;
  mood: WantVoiceMood;
  /** The want's unread alert, said in place of its greeting (server getWantVoice). */
  news?: boolean;
}

export interface WantHashEntry {
  id: string;
  hash: string;
  updated_at: number;
}

export interface WantHashesResponse {
  collection_hash: string;
  wants: WantHashEntry[];
}

/** A single robot cursor command recorded by the backend */
export interface RobotLogEntry {
  id: string;
  timestamp: string;
  message: string;
  target_type: string;
  target_id: string;
  action: string;
  action_payload: string;
  nav_route: string;
  nonce: number;
  sidebar_open: boolean;
  sidebar_want_id: string;
  sidebar_tab: string;
  settings_subtab: string;
}

/** One notice the GUI spoke through the robot's bubble — see robotStore.notify.
 *  Unlike RobotLogEntry (a command issued from the CLI), a notice is raised by
 *  the browser about its own state, then posted to the server so the Logs page
 *  shows what users on any device were told. */
export interface NotificationEntry {
  id: string;
  at: string;
  message: string;
  targetType?: string;
  targetId?: string;
  route?: string;
  characterId?: string;
}

/** A value the server suggests for one parameter of a not-yet-created want. */
export interface ParamRecommendation {
  paramName: string;
  value: unknown;
  score: number;
  /** "thing" for a remembered value, otherwise the want holding it now. */
  sourceName: string;
  /** Set when the value comes from a deployed want. Applying it wires the two
   *  together (expose + import) instead of copying the value, so the new want
   *  follows the old one when it moves. */
  sourceId?: string;
  /** The provider's want type — draws its icon, since several wants can offer
   *  the same field name. */
  sourceType?: string;
  /** The field to connect from. Naming it is what asks the server to wire the
   *  two rather than copy a value; how they get wired is the server's call. */
  sourceField?: string;
}

interface RawFieldMatchRec {
  score?: number;
  source?: { want_name?: string; want_id?: string; want_type?: string; field_name?: string; current_value?: unknown };
  param_change: { param_name: string; value: unknown };
}


/** How long a type's definition read is kept (getWantType). */
const WANT_TYPE_TTL_MS = 5 * 60_000;

/** How recent a want's copy in the app's store may be for a first read of it
 *  (a panel opening on it); a poll for changes always asks the server. */
const STORE_FIRST_READ_MS = 30_000;
/**
 * In an app, every read this client makes of the server goes through the
 * app's store (storeAdapter): the app runs several pages of the GUI at once —
 * the board, its minimap, a panel and a card kept warm — and each read the
 * same things for itself, four times over for every change (2026-12-05).
 * Through the store, a read another page is making or has just made is that
 * read's answer:
 *
 * - what every page reads again as the board changes (the labels, the wants'
 *   hashes, what needs a person, the GUI's state) is kept until the server's
 *   events say it changed (iOS NativeStore.boardWide) — this long at most,
 *   should an event have been missed;
 * - anything else, for a moment: the pages answering one event together.
 *
 * A write from any page (anything but a GET) tells the store, and nothing it
 * kept is given again unasked.
 */
const STORE_BOARD_WIDE_MS = 60_000;
const STORE_TOGETHER_MS = 1_500;
const BOARD_WIDE = new Set(['/api/v1/labels', '/api/v1/wants/hashes', '/api/v1/attention', '/api/v1/gui/state']);
/** Read again by the store when the server's events say so (a want, and what
 *  every page reads as the board changes): until then, its one answer. */
const keptUntilTold = (path: string) => BOARD_WIDE.has(path) || path.startsWith('/api/v1/wants/');
/** Headers a read through the store may carry: the store reads with its own. */
const STORE_HEADERS = new Set(['accept', 'content-type', 'if-none-match', 'cache-control']);

/** The network, as axios would use it (the store's way round it, storeAdapter). */
const networkAdapter = axios.getAdapter(axios.defaults.adapter);

function storeAdapter(): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    const store = appStore();
    const method = (config.method ?? 'get').toLowerCase();
    if (!store) return networkAdapter(config);
    if (method !== 'get') {
      const res = await networkAdapter(config);
      // Written: what the store kept of it is not given again unasked.
      let written = '';
      try { written = new URL(axios.getUri(config), location.origin).pathname; } catch { /* as it is */ }
      await store.postMessage({ op: 'touched', path: written }).catch(() => undefined);
      return res;
    }
    const headers = AxiosHeaders.from(config.headers as never);
    const plain = (!config.responseType || config.responseType === 'json')
      && Object.keys(headers.toJSON()).every(h => STORE_HEADERS.has(h.toLowerCase()));
    let path = '';
    try {
      const u = new URL(axios.getUri(config), location.origin);
      if (u.origin === location.origin) path = u.pathname + u.search;
    } catch { /* not a URL here */ }
    if (!plain || !path.startsWith('/api/')) return networkAdapter(config);
    let r: StoreReply | undefined;
    try {
      r = await store.postMessage({ op: 'get', path, maxAge: keptUntilTold(path) ? STORE_BOARD_WIDE_MS : STORE_TOGETHER_MS });
    } catch {
      r = undefined;
    }
    if (r?.status !== 200 || typeof r.body !== 'string') return networkAdapter(config);
    // Asked as a poll (If-None-Match): the same ETag is a 304, as the server's.
    const bare = (s: unknown) => String(s ?? '').replace(/^W\//, '').replace(/^"|"$/g, '');
    const asked = headers.get('If-None-Match');
    const same = !!asked && !!r.etag && bare(asked) === bare(r.etag);
    const status = same ? 304 : 200;
    const response: AxiosResponse = {
      data: same ? '' : r.body,
      status,
      statusText: same ? 'Not Modified' : 'OK',
      headers: new AxiosHeaders(r.etag ? { etag: r.etag } : {}),
      config,
      request: {},
    };
    const ok = config.validateStatus ? config.validateStatus(status) : status >= 200 && status < 300;
    if (!ok) throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_RESPONSE, config, {}, response);
    return response;
  };
}

/**
 * The app's store (an app framing this page — iOS NativeStore): the wants and
 * types every page of the app shows, read once and kept by the app, not by
 * each page. A read through it returns what another page (or the character
 * landing on the want) already read, when recent enough; else the app asks
 * the server and keeps the answer for the others. Absent in a browser.
 */
interface StoreReply { status: number; body?: string; etag?: string }
type AppStore = { postMessage: (ask: unknown) => Promise<StoreReply> };
const appStore = (): AppStore | undefined =>
  (typeof window !== 'undefined' ? window.webkit?.messageHandlers?.mywantStore as unknown as AppStore | undefined : undefined);

/** The character landing on a want, in an app: its store reads ahead what the
 *  want's panel and card will show. False in a browser (the page reads ahead
 *  itself — wantStore.prefetchWant). */
export function appStorePrefetch(wantId: string, wantType?: string): boolean {
  const store = appStore();
  if (!store) return false;
  store.postMessage({ op: 'prefetch', wantId, ...(wantType ? { wantType } : {}) }).catch(() => {});
  return true;
}

/** A constellation as the engine sends it: what its members are is
 *  `memberKind` (want-spec), `kind` saying what the document is
 *  ("Constellation") — once, what its members were. */
type ConstellationWire = Omit<Constellation, 'kind'> & { kind?: string; memberKind?: ConstellationKind; apiVersion?: string };

/** The constellation the board reads: `kind` is what its members are. */
function constellationFromWire(c: ConstellationWire): Constellation {
  const { memberKind, apiVersion: _apiVersion, kind, ...rest } = c;
  return { ...rest, kind: (memberKind ?? kind) as ConstellationKind } as Constellation;
}

class MyWantApiClient {
  private client: AxiosInstance;
  /**
   * The person's own character (the character store sets it): said with a
   * want they change (?by=), so the want remembers who changed it — what
   * they set it to, the name they gave it (the server's want_context.go).
   */
  private actor: string | null = null;

  setActor(id: string | null) {
    this.actor = id;
  }

  private byParam(): string {
    return this.actor ? `?by=${encodeURIComponent(this.actor)}` : '';
  }
  private pendingRequests: Map<string, Promise<any>> = new Map();

  constructor(baseURL: string = '') {
    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      // In an app, through its store (storeAdapter); the network otherwise.
      adapter: storeAdapter(),
    });

    const isPollingUrl = (url?: string) =>
      url?.includes('/api/v1/gui/state') || url?.includes('/api/v1/wants/hashes');

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        if (!isPollingUrl(config.url))
          console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        // When a read began, for whether it can have seen a write (reflectingStore).
        (config as { startedAt?: number }).startedAt = Date.now();
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        if (!isPollingUrl(response.config.url))
          console.log(`API Response: ${response.status} ${response.config.url}`);
        // The server has it; the board does not yet — or a read that brings it
        // back. See reflectingStore.
        const { method, url } = response.config;
        useReflectingStore.getState().sent(boardPartsWritten(method, url));
        const read = boardPartRead(method, url);
        const startedAt = (response.config as { startedAt?: number }).startedAt;
        if (read && startedAt) queueMicrotask(() => useReflectingStore.getState().synced(read, startedAt));
        // A want's status comes as want-spec's object; the board reads its phase.
        wantsFromWire(response.data);
        return response;
      },
      (error: AxiosError) => {
        const apiError: ApiError = {
          message: error.message || 'An error occurred',
          status: error.response?.status || 500,
          code: error.code,
        };

        // Handle specific Axios error codes
        if (error.code === 'ECONNABORTED') {
          apiError.message = 'Request timed out or was aborted. The server might be slow or restarting.';
        } else if (error.code === 'ERR_NETWORK') {
          apiError.message = 'Network error. Please check if the server is running.';
        }

        // Handle string error responses (from our Go server)
        if (error.response?.data && typeof error.response.data === 'string') {
          apiError.message = error.response.data;
        }
        // Handle object error responses
        else if (error.response?.data && typeof error.response.data === 'object') {
          const data = error.response.data as any;
          apiError.message = data.message || data.error || error.message;
        }

        // Specifically handle validation errors from want type validation
        if (error.response?.status === 400 && apiError.message.includes('Invalid want types:')) {
          // Extract the detailed error message for better formatting
          apiError.type = 'validation';
          apiError.details = apiError.message.replace('Invalid want types: ', '');
        }

        // 削除直後の want に対する GET（ポーリングやサイドバーの再取得が
        // DELETE と競合したとき）は必ず 404 になる。想定内のレースなので
        // コンソールにエラーを出さず、呼び出し側の 404 ハンドリングに任せる。
        const isDeletedWantRace =
          apiError.status === 404 &&
          error.config?.method?.toLowerCase() === 'get' &&
          /\/api\/v1\/wants\/[^/]+(\/(status|results))?$/.test(error.config?.url ?? '');

        if (!isDeletedWantRace) console.error('API Error:', apiError);
        return Promise.reject(apiError);
      }
    );
  }

  // Helper method for deduplicating GET requests
  /**
   * ETag-conditional GET helper used by all *Conditional methods.
   *
   * - By default (rawETag = false): wraps ifNoneMatch in quotes when sending and
   *   strips quotes from the response ETag — used for content-hash ETags.
   * - rawETag = true: passes ifNoneMatch verbatim and returns the raw ETag string —
   *   used for sequence-number ETags (gui/state).
   */
  private async conditionalGet<T>(
    url: string,
    ifNoneMatch?: string,
    opts: { rawETag?: boolean; extraHeaders?: Record<string, string> } = {},
  ): Promise<{ data: T | null; etag: string | undefined }> {
    const headers: Record<string, string> = { ...(opts.extraHeaders ?? {}) };
    if (ifNoneMatch) {
      headers['If-None-Match'] = opts.rawETag ? ifNoneMatch : `"${ifNoneMatch}"`;
    }
    const response = await this.client.get<T>(url, {
      headers,
      validateStatus: (s) => s === 200 || s === 304,
    });
    const rawEtag = response.headers['etag'] as string | undefined;
    const etag = opts.rawETag ? rawEtag : rawEtag?.replace(/^"|"$/g, '');
    if (response.status === 304) return { data: null, etag };
    return { data: response.data ?? null, etag };
  }

  /** A read through the app's store (appStore): undefined in a browser, or
   *  when the app could not answer (the page then asks the server itself). */
  private async storeGet<T>(path: string, maxAgeMs: number): Promise<{ data: T; etag: string | undefined } | undefined> {
    const store = appStore();
    if (!store) return undefined;
    let r: StoreReply;
    try {
      r = await store.postMessage({ op: 'get', path, maxAge: maxAgeMs });
    } catch {
      return undefined;
    }
    if (r?.status === 200 && typeof r.body === 'string') {
      // Read past axios, so past its interceptor: made the shape the board
      // reads here too (wantsFromWire) — taken as it came, an app's panel
      // gave its cards a want with no state: no results, "検索中…"
      // (2026-12-07; a browser never reads through the store).
      return { data: wantsFromWire(JSON.parse(r.body) as T), etag: r.etag?.replace(/^"|"$/g, '') };
    }
    // The server's answer was an error: the same as asking it directly.
    if (r?.status && r.status >= 400) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
    return undefined;
  }

  private async deduplicatedGet<T>(url: string): Promise<T> {
    const key = `GET:${url}`;

    // If request is already pending, return the existing promise
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key) as Promise<T>;
    }

    // Create new request and store it
    const promise = (async () => {
      try {
        const response = await this.client.get<T>(url);
        return response.data;
      } finally {
        // Clean up pending request after completion (success or error)
        this.pendingRequests.delete(key);
      }
    })();

    this.pendingRequests.set(key, promise);
    return promise;
  }

  // Health check
  async healthCheck(): Promise<HealthCheck> {
    return this.deduplicatedGet<HealthCheck>('/health');
  }

  // Config management
  async getServerConfig(): Promise<ServerConfig> {
    return this.deduplicatedGet<ServerConfig>('/api/v1/config');
  }

  /**
   * Partial update — only the keys you pass change; everything else keeps its
   * current server-side value.
   *
   * There is deliberately no PUT wrapper here. The endpoint still supports it,
   * but a full replace means any field the caller omits gets reset, which for
   * settings edits is never what you want.
   */
  async patchServerConfig(updates: Partial<ServerConfig>): Promise<ServerConfig> {
    const response = await this.client.patch<ServerConfig>('/api/v1/config', updates);
    return response.data;
  }

  async uploadCanvasBg(file: File): Promise<ServerConfig> {
    const form = new FormData();
    form.append('image', file);
    const response = await this.client.post<ServerConfig>('/api/v1/config/canvas-bg', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async deleteCanvasBg(): Promise<ServerConfig> {
    const response = await this.client.delete<ServerConfig>('/api/v1/config/canvas-bg');
    return response.data;
  }

  async stopServer(): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>('/api/v1/system/stop');
    return response.data;
  }

  async restartServer(): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>('/api/v1/system/restart');
    return response.data;
  }

  // What the robot would offer now, as pills for its chat just opened
  // (engine robot_suggest.go); a pill pressed is said in the chat as typed.
  /** A character's chat pills (GET /api/v1/characters/{id}/suggestions): the
   *  robot's kind, worded by that character's mind; none when it has no mind. */
  async characterSuggestions(id: string, fresh = false): Promise<{ suggestions: RobotSuggestion[]; by?: string }> {
    const response = await this.client.get<{ suggestions: RobotSuggestion[]; by?: string }>(
      `/api/v1/characters/${encodeURIComponent(id)}/suggestions`, fresh ? { params: { fresh: 1 } } : undefined);
    return response.data;
  }

  /** A character's pill pressed, noted (POST /api/v1/characters/{id}/suggestions/{sid}). */
  async takeCharacterSuggestion(id: string, sid: string): Promise<{ pill: string }> {
    const response = await this.client.post<{ pill: string }>(
      `/api/v1/characters/${encodeURIComponent(id)}/suggestions/${encodeURIComponent(sid)}`);
    return response.data;
  }

  async robotSuggestions(fresh = false): Promise<{ suggestions: RobotSuggestion[]; by?: string }> {
    const response = await this.client.get<{ suggestions: RobotSuggestion[]; by?: string }>(
      '/api/v1/robot/suggestions', fresh ? { params: { fresh: 1 } } : undefined);
    return response.data;
  }

  // A pill pressed, noted (what the robot learns from); its words are then
  // said in the chat as any question.
  async takeRobotSuggestion(id: string): Promise<{ pill: string }> {
    const response = await this.client.post<{ pill: string }>(`/api/v1/robot/suggestions/${encodeURIComponent(id)}`);
    return response.data;
  }

  // Want management
  async createWant(request: CreateWantRequest): Promise<Want> {
    // Stamp the owning character (the viewer's selected character) so the canvas
    // can render this want's tile with that character's chosen design. Read from
    // localStorage (not the character store) to avoid an import cycle; the key
    // matches characterStore's MY_CHAR_KEY. Labels round-trip & persist via the
    // backend, so no server change is needed to carry ownership.
    const ownerCharacterId = (typeof localStorage !== 'undefined' && localStorage.getItem('mywant_my_character_id')) || '';
    const labels: Record<string, string> = { ...request.metadata.labels };
    if (ownerCharacterId) labels['mywant.io/owner-character'] = ownerCharacterId;
    // Where it lands: on my character, whichever path added it (see
    // cursorManCell.ts). A want that names its own cell (a drop on the board)
    // keeps it; a child sits inside its parent and a system want is not placed.
    const annotations: Record<string, string> = { ...request.metadata.annotations };
    const placed = annotations[CANVAS_LABEL_X] !== undefined || annotations[CANVAS_LABEL_Y] !== undefined;
    if (!placed && !request.metadata.ownerReferences?.length && !isSystemWant(request)) {
      const cell = knownCursorManCell() ?? await this.savedCursorManCell(ownerCharacterId);
      if (cell) {
        annotations[CANVAS_LABEL_X] = String(cell.x);
        annotations[CANVAS_LABEL_Y] = String(cell.y);
      }
    }
    const stamped = { ...request, metadata: { ...request.metadata, labels, annotations } };
    const response = await this.client.post<Want>('/api/v1/wants', stamped);
    return response.data;
  }

  /** The CursorMan cell the dashboard last saved to gui_state (useGuiStateSync's
   *  canvas_cursor_x_<id>) — for a want added before the dashboard was opened
   *  in this tab. Null if there is none, and never an error. */
  private async savedCursorManCell(characterId: string): Promise<Cell | null> {
    try {
      const { state } = await this.getGUIState();
      const suffix = characterId ? `_${characterId}` : '';
      const x = state[`canvas_cursor_x${suffix}`];
      const y = state[`canvas_cursor_y${suffix}`];
      return typeof x === 'number' && typeof y === 'number' ? { x: Math.round(x), y: Math.round(y) } : null;
    } catch {
      return null;
    }
  }

  async listWants(options?: { includeCancelled?: boolean; series?: string }): Promise<Want[]> {
    const q = new URLSearchParams();
    if (options?.includeCancelled) q.set('includeCancelled', 'true');
    // Only the versions of one want — see handlers_wants.go's listWants.
    if (options?.series) q.set('series', options.series);
    const url = q.toString() ? `/api/v1/wants?${q}` : '/api/v1/wants';
    const data = await this.deduplicatedGet<{wants: Want[], execution_id: string, timestamp: string}>(url);
    return data.wants;
  }

  /** Fetch generated riff proposals — absurd wirings between named things and
   *  effect toys. n caps how many; omit seed to get fresh ones each call. */
  async getRiffs(n = 5): Promise<RiffProposal[]> {
    const data = await this.client.get<{ proposals: RiffProposal[] }>(`/api/v1/riff?n=${n}`);
    return data.data.proposals ?? [];
  }

  /** Deploy a riff proposal's reaction want straight from its structure — no
   *  prose, no LLM round-trip. Returns the created want's id and name. */
  async deployRiff(p: RiffProposal): Promise<{ wantId: string; name: string; text: string }> {
    const data = await this.client.post<{ wantId: string; name: string; text: string }>('/api/v1/riff/deploy', p);
    return data.data;
  }

  /**
   * Fetch only ID+hash for each want. Returns null when If-None-Match matches (304 Not Modified).
   */
  async listWantHashes(ifNoneMatch?: string): Promise<WantHashesResponse | null> {
    const headers: Record<string, string> = {};
    if (ifNoneMatch) headers['If-None-Match'] = `"${ifNoneMatch}"`;

    const response = await this.client.get<WantHashesResponse>('/api/v1/wants/hashes', {
      headers,
      validateStatus: (s) => s === 200 || s === 304,
    });

    if (response.status === 304) return null;
    return response.data;
  }

  /** Fetch a single want with ETag-based conditional GET. Returns null data on 304. */
  // answersOnly asks for the want's answers without its other histories
  // (?history=results) — what the board reads; the details panel asks whole.
  async getWantConditional(id: string, ifNoneMatch?: string, answersOnly = false): Promise<{ data: Want | null; etag: string | undefined }> {
    // A panel's first read of the want: with its answers and its type, in one ask.
    if (!ifNoneMatch && !answersOnly) return this.readWantBundle(id);
    const path = `/api/v1/wants/${id}${answersOnly ? '?history=results' : ''}`;
    // The app's copy, a poll as much as a first read: the store reads a want
    // again when the server's events say it changed (iOS NativeStore.heard) —
    // polled through it at 0, every page read every want it was told of again.
    const kept = await this.storeGet<Want>(path, STORE_BOARD_WIDE_MS);
    if (kept) return ifNoneMatch && kept.etag === ifNoneMatch ? { data: null, etag: kept.etag } : kept;
    return this.conditionalGet<Want>(path, ifNoneMatch);
  }

  async getWant(id: string): Promise<WantDetails> {
    return this.deduplicatedGet<WantDetails>(`/api/v1/wants/${id}`);
  }

  /** What a want said (as=speaker) or heard (as=hearer), newest first — the
   *  engine's kept murmurs (GET /api/v1/wants/{id}/murmurs). */
  // Everything said to a want and by it — its chat, its murmurs, what it was
  // asked by a capability and answered — oldest first, each line with its
  // kind; one record, kept by the server (GET /wants/{id}/conversation).
  async getWantConversation(id: string, limit = 200): Promise<ConversationLine[]> {
    const res = await this.deduplicatedGet<{ lines?: ConversationLine[] }>(`/api/v1/wants/${encodeURIComponent(id)}/conversation?limit=${limit}`);
    return res?.lines ?? [];
  }

  async getWantMurmurs(id: string, as: 'speaker' | 'hearer', limit = 50): Promise<WantMurmur[]> {
    const res = await this.deduplicatedGet<{ items?: WantMurmur[] }>(`/api/v1/wants/${encodeURIComponent(id)}/murmurs?as=${as}&limit=${limit}`);
    return res?.items ?? [];
  }

  // What a want says when someone stands on its tile (/wants/{id}/voice):
  // its type's voice script, or the default lines — null for nothing — and
  // the line's mood, which the board plays as it comes up.
  /** `lang`: the language the one standing there reads in — the line's
   *  translation when the server has one, else the line as it is.
   *  `character`: who stands there — the want's voice is told their bond
   *  with it (how often they came, how long they were away; the server's
   *  want_context.go), and says its line to them. */
  async getWantVoice(id: string, lang?: string, character?: string | null): Promise<WantVoiceLine | null> {
    const params: Record<string, string> = {};
    if (lang && lang !== 'ja') params.lang = lang;
    if (character) params.character = character;
    const response = await this.client.get<{ say: string | null; mood?: WantVoiceMood; news?: boolean }>(
      `/api/v1/wants/${encodeURIComponent(id)}/voice`, { params: Object.keys(params).length ? params : undefined });
    const { say, mood, news } = response.data;
    return say ? { say, mood: mood ?? 'calm', ...(news ? { news } : {}) } : null;
  }

  /** Each text in `lang`, where the server has translated it; else itself.
   *  Only what is kept: never waits on a model. */
  async lookupTranslations(lang: string, texts: string[]): Promise<string[]> {
    const response = await this.client.post<{ texts: string[] }>('/api/v1/translations/lookup', { lang, texts });
    return response.data.texts;
  }

  // A want's answers — its result history — read and edited by hand
  // (/wants/{id}/results). Each is named by its key, as outputEntryKey names it.
  async listResultHistory(id: string): Promise<ResultHistoryEntry[]> {
    const response = await this.client.get<{ results: ResultHistoryEntry[] }>(`/api/v1/wants/${encodeURIComponent(id)}/results`);
    return response.data.results ?? [];
  }

  async addResultHistory(id: string, entry: { result: unknown; fields?: Record<string, unknown>; about?: string; timestamp?: string }): Promise<ResultHistoryEntry> {
    const response = await this.client.post<ResultHistoryEntry>(`/api/v1/wants/${encodeURIComponent(id)}/results`, entry);
    return response.data;
  }

  async updateResultHistory(id: string, key: string, change: { result?: unknown; fields?: Record<string, unknown>; about?: string; timestamp?: string }): Promise<ResultHistoryEntry> {
    const response = await this.client.put<ResultHistoryEntry>(`/api/v1/wants/${encodeURIComponent(id)}/results/${encodeURIComponent(key)}`, change);
    return response.data;
  }

  /** Let an answer go — not brought back by the want's own run. */
  async deleteResultHistory(id: string, key: string): Promise<void> {
    await this.client.delete(`/api/v1/wants/${encodeURIComponent(id)}/results/${encodeURIComponent(key)}`);
  }

  /**
   * Answer what a want offered me as I stayed on it (want_suggest SSE; the
   * server's want_suggest.go): its first choice has it done for me (its
   * capability run), the other lets it go.
   */
  async takeWantSuggestion(wantId: string, suggestionId: string, character?: string | null, choice?: string): Promise<{ say?: string }> {
    const params = new URLSearchParams();
    if (character) params.set('character', character);
    if (choice) params.set('choice', choice);
    const q = params.toString() ? `?${params}` : '';
    const res = await this.client.post<{ say?: string }>(`/api/v1/wants/${encodeURIComponent(wantId)}/suggestions/${encodeURIComponent(suggestionId)}/take${q}`);
    // Taken, what it says at once (わかった、待ってね).
    return res.data ?? {};
  }

  /** What wants offer my character now, still to be answered (the
   *  server's want_suggest.go) — for a page opened, or back in front, after
   *  one was said. */
  async openWantSuggestions(character: string): Promise<unknown[]> {
    const res = await this.client.get<{ suggestions?: unknown[] }>(`/api/v1/suggestions?character=${encodeURIComponent(character)}`);
    return res.data?.suggestions ?? [];
  }

  /** Do a want's capability (POST /wants/{id}/capabilities/{name}/run) —
   *  Gmail's 既読 or 全部既読 — and what it said it did. */
  async runWantCapability(id: string, name: string, question = ''): Promise<string> {
    const res = await this.client.post<{ said?: string }>(`/api/v1/wants/${encodeURIComponent(id)}/capabilities/${encodeURIComponent(name)}/run`, { question });
    return res.data?.said ?? '';
  }

  async updateWant(id: string, request: UpdateWantRequest): Promise<Want> {
    const response = await this.client.put<Want>(`/api/v1/wants/${id}${this.byParam()}`, request);
    return response.data;
  }

  /**
   * Change the labels, annotations and params a patch names and leave the rest
   * of the want alone — PATCH /api/v1/wants/{id}, a JSON merge patch (null
   * removes a key). What a full PUT built from the store's copy could not
   * promise: that state, status and the other fields the copy was stale on go
   * untouched, and that two patches at once (a cluster drag) do not overwrite
   * each other.
   */
  async patchWant(id: string, patch: WantPatch): Promise<Want> {
    const body: Record<string, unknown> = {};
    if (patch.labels || patch.annotations) {
      body.metadata = {
        ...(patch.labels ? { labels: patch.labels } : {}),
        ...(patch.annotations ? { annotations: patch.annotations } : {}),
      };
    }
    if (patch.params) body.spec = { params: patch.params };
    const response = await this.client.patch<Want>(`/api/v1/wants/${id}${this.byParam()}`, body);
    return response.data;
  }

  async updateWantOrder(
    id: string,
    request: { previousWantId?: string; nextWantId?: string }
  ): Promise<{ success: boolean; orderKey: string; wantId: string }> {
    const response = await this.client.put(`/api/v1/wants/${id}/order`, request);
    return response.data;
  }

  async deleteWant(id: string): Promise<void> {
    await this.client.delete(`/api/v1/wants/${id}`);
  }

  async deleteWants(ids: string[]): Promise<void> {
    await this.client.delete('/api/v1/wants', { data: { ids } });
  }

  async getWantStatus(id: string): Promise<WantStatusResponse> {
    return this.deduplicatedGet<WantStatusResponse>(`/api/v1/wants/${id}/status`);
  }

  /**
   * A want, its answers and its type in one ask (?include=results,type): what
   * its panel opens on, read as one round trip where it was three. The want is
   * returned; its answers are kept for the panel's own read of them that
   * follows (getWantResults, firstRead), its type with the types read
   * (getWantType). The ETag given is the want's own hash — what a poll of the
   * want alone (getWantConditional with it) is answered by.
   */
  private readWantBundle(id: string): Promise<{ data: Want | null; etag: string | undefined }> {
    const path = `/api/v1/wants/${id}?include=results,type`;
    type Bundled = Want & { included?: { results?: WantResults; type?: WantTypeDetailResponse } };
    const read = (async () => {
      const got = (await this.storeGet<Bundled>(path, STORE_FIRST_READ_MS)) ?? await this.conditionalGet<Bundled>(path);
      const want = got.data;
      if (!want) return { data: null, etag: got.etag };
      const { included, ...rest } = want;
      if (included?.results) this.bundledResults.set(id, { at: Date.now(), results: included.results });
      if (included?.type?.metadata?.name) this.wantTypeCache.set(included.type.metadata.name, { at: Date.now(), def: included.type });
      return { data: rest as Want, etag: want.hash ?? got.etag?.replace(/-t[0-9a-f]+$/, '') };
    })();
    this.bundleReads.set(id, read);
    const done = () => { if (this.bundleReads.get(id) === read) this.bundleReads.delete(id); };
    read.then(done, done);
    return read;
  }

  /** Answers that came with a want (readWantBundle), for the read that follows. */
  private bundledResults = new Map<string, { at: number; results: WantResults }>();
  private bundleReads = new Map<string, Promise<unknown>>();

  /** `firstRead`: the page has none of its answers yet — those that came with
   *  the want (readWantBundle), or the app's recent copy, will do; otherwise
   *  they are asked of the server. */
  async getWantResults(id: string, opts: { firstRead?: boolean } = {}): Promise<WantResults> {
    if (opts.firstRead) {
      await this.bundleReads.get(id)?.catch(() => {});
      const came = this.bundledResults.get(id);
      if (came && Date.now() - came.at < STORE_FIRST_READ_MS) return came.results;
    }
    const path = `/api/v1/wants/${id}/results`;
    // Kept by the app until the server's events say the want changed.
    const kept = await this.storeGet<WantResults>(path, STORE_BOARD_WIDE_MS);
    if (kept) return kept.data;
    return this.deduplicatedGet<WantResults>(path);
  }

  // Suspend/Resume/Stop/Start operations
  async suspendWant(id: string): Promise<SuspendResumeResponse> {
    const response = await this.client.post<SuspendResumeResponse>(`/api/v1/wants/${id}/suspend`);
    return response.data;
  }

  /**
   * This want attacks (or, a heal, mends) that one — a battle's connection;
   * "" to stop. `add`: one more connection beside the ones it has, or that one
   * taken off when it is already connected (a heal mends several).
   */
  /**
   * Aim a battle's want (a fighter, a turret, an enemy) at another, by name —
   * its `target` param, and `target_id` so it can look that one up by itself
   * (the battle plugin). '' takes the aim away.
   */
  async aimWant(id: string, targetName: string, targetId = ''): Promise<Want> {
    return this.patchWant(id, { params: { target: targetName || null, target_id: targetId || null } });
  }

  async resumeWant(id: string): Promise<SuspendResumeResponse> {
    const response = await this.client.post<SuspendResumeResponse>(`/api/v1/wants/${id}/resume`);
    return response.data;
  }

  async stopWant(id: string): Promise<SuspendResumeResponse> {
    const response = await this.client.post<SuspendResumeResponse>(`/api/v1/wants/${id}/stop`);
    return response.data;
  }

  async startWant(id: string): Promise<SuspendResumeResponse> {
    const response = await this.client.post<SuspendResumeResponse>(`/api/v1/wants/${id}/start`);
    return response.data;
  }

  async suspendWants(ids: string[]): Promise<void> {
    await this.client.post('/api/v1/wants/suspend', { ids });
  }

  async resumeWants(ids: string[]): Promise<void> {
    await this.client.post('/api/v1/wants/resume', { ids });
  }

  /** What needs a person across everything running, and where it is (the control pill's attention button). */
  async getAttention(): Promise<AttentionItem[]> {
    const response = await this.client.get<{ items: AttentionItem[] }>('/api/v1/attention');
    return response.data.items ?? [];
  }

  /** Whether every want is held by the global pause (the control pill's stop). */
  async getSystemPause(): Promise<{ paused: boolean }> {
    const response = await this.client.get<{ paused: boolean }>('/api/v1/system/pause');
    return response.data;
  }

  async setSystemPause(paused: boolean): Promise<{ paused: boolean }> {
    const response = await this.client.put<{ paused: boolean }>('/api/v1/system/pause', { paused });
    return response.data;
  }

  async stopWants(ids: string[]): Promise<void> {
    await this.client.post('/api/v1/wants/stop', { ids });
  }

  async startWants(ids: string[]): Promise<void> {
    await this.client.post('/api/v1/wants/start', { ids });
  }

  /** Run wants again (POST /wants/restart) — what a microwave's button does to what is in it. */
  async restartWants(ids: string[]): Promise<void> {
    await this.client.post('/api/v1/wants/restart', { ids });
  }

  // Error history operations
  async listErrorHistory(): Promise<ErrorHistoryResponse> {
    return this.deduplicatedGet<ErrorHistoryResponse>('/api/v1/errors');
  }

  async getErrorHistoryEntry(id: string): Promise<ErrorHistoryEntry> {
    return this.deduplicatedGet<ErrorHistoryEntry>(`/api/v1/errors/${id}`);
  }

  async updateErrorHistoryEntry(id: string, updates: { resolved?: boolean; notes?: string }): Promise<ErrorHistoryEntry> {
    const response = await this.client.put<ErrorHistoryEntry>(`/api/v1/errors/${id}`, updates);
    return response.data;
  }

  async deleteErrorHistoryEntry(id: string): Promise<void> {
    await this.client.delete(`/api/v1/errors/${id}`);
  }

  // API logs operations
  async listLogs(): Promise<LogsResponse> {
    return this.deduplicatedGet<LogsResponse>('/api/v1/logs');
  }

  async clearLogs(): Promise<void> {
    await this.client.delete('/api/v1/logs');
  }

  // Agent management
  async createAgent(request: CreateAgentRequest): Promise<AgentResponse> {
    const response = await this.client.post<AgentResponse>('/api/v1/agents', request);
    return response.data;
  }

  async listAgents(): Promise<AgentResponse[]> {
    const data = await this.deduplicatedGet<AgentsListResponse>('/api/v1/agents');
    return data.agents;
  }

  async getAgent(name: string): Promise<AgentResponse> {
    return this.deduplicatedGet<AgentResponse>(`/api/v1/agents/${name}`);
  }

  async deleteAgent(name: string): Promise<void> {
    await this.client.delete(`/api/v1/agents/${name}`);
  }

  // Capability management
  async createCapability(request: CreateCapabilityRequest): Promise<CapabilityResponse> {
    const response = await this.client.post<CapabilityResponse>('/api/v1/capabilities', request);
    return response.data;
  }

  async listCapabilities(): Promise<CapabilityResponse[]> {
    const data = await this.deduplicatedGet<CapabilitiesListResponse>('/api/v1/capabilities');
    return data.capabilities;
  }

  async getCapability(name: string): Promise<CapabilityResponse> {
    return this.deduplicatedGet<CapabilityResponse>(`/api/v1/capabilities/${name}`);
  }

  async deleteCapability(name: string): Promise<void> {
    await this.client.delete(`/api/v1/capabilities/${name}`);
  }

  async findAgentsByCapability(capabilityName: string): Promise<FindAgentsByCapabilityResponse> {
    return this.deduplicatedGet<FindAgentsByCapabilityResponse>(`/api/v1/capabilities/${capabilityName}/agents`);
  }

  // Recipe management
  async createRecipe(recipe: GenericRecipe): Promise<RecipeCreateResponse> {
    const response = await this.client.post<RecipeCreateResponse>('/api/v1/recipes', recipe);
    return response.data;
  }

  async listRecipes(): Promise<RecipeListResponse> {
    return this.deduplicatedGet<RecipeListResponse>('/api/v1/recipes');
  }

  async getRecipe(id: string): Promise<GenericRecipe> {
    return this.deduplicatedGet<GenericRecipe>(`/api/v1/recipes/${id}`);
  }

  async updateRecipe(id: string, recipe: GenericRecipe): Promise<RecipeUpdateResponse> {
    const response = await this.client.put<RecipeUpdateResponse>(`/api/v1/recipes/${id}`, recipe);
    return response.data;
  }

  async deleteRecipe(id: string): Promise<void> {
    await this.client.delete(`/api/v1/recipes/${id}`);
  }

  async analyzeWantForRecipe(wantId: string): Promise<WantRecipeAnalysis> {
    return this.deduplicatedGet<WantRecipeAnalysis>(`/api/v1/wants/${wantId}/recipe-analysis`);
  }

  async saveRecipeFromWant(wantId: string, metadata: RecipeMetadata, state?: StateDef[]): Promise<{id: string, message: string, file: string, wants: number}> {
    const response = await this.client.post('/api/v1/recipes/from-want', { wantId, metadata, state });
    return response.data;
  }

  // World management — named snapshots of the whole want set
  async listWorlds(): Promise<WorldSummary[]> {
    return this.deduplicatedGet<WorldSummary[]>('/api/v1/worlds');
  }

  /**
   * URL of a world's canvas screenshot. `thumbnailAt` (WorldSummary.thumbnail_at)
   * busts the cache when a newer capture is uploaded; pass undefined to get the
   * uncached URL. Returns null when the world has no screenshot yet.
   */
  worldThumbnailUrl(name: string, thumbnailAt?: string): string | null {
    if (!thumbnailAt) return null;
    return `/api/v1/worlds/${encodeURIComponent(name)}/thumbnail?t=${encodeURIComponent(thumbnailAt)}`;
  }

  /** Store a PNG screenshot of the want canvas as the world's thumbnail. */
  async uploadWorldThumbnail(name: string, image: Blob): Promise<{ name: string; thumbnail_at: string }> {
    const form = new FormData();
    form.append('image', image, `${name}.png`);
    const response = await this.client.post<{ name: string; thumbnail_at: string }>(
      `/api/v1/worlds/${encodeURIComponent(name)}/thumbnail`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data;
  }

  async openWorld(name: string): Promise<OpenWorldResponse> {
    const response = await this.client.post<OpenWorldResponse>(`/api/v1/worlds/${encodeURIComponent(name)}/open`);
    return response.data;
  }

  /** Download a world's snapshot YAML. The current world is snapshotted first. */
  async exportWorld(name: string): Promise<{ blob: Blob; filename: string }> {
    const response = await this.client.get(`/api/v1/worlds/${encodeURIComponent(name)}/export`, {
      responseType: 'blob',
    });
    const disposition = response.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^";\n]+)"?/);
    return { blob: response.data as Blob, filename: match?.[1] ?? `${name}.yaml` };
  }

  /**
   * Store an uploaded world as a new one without opening it. Rejects with a 409
   * when a world of that name exists unless `overwrite` is set.
   *
   * Takes either shape the server accepts: a world exported by this version,
   * which carries its things alongside its wants, or a bare list of wants —
   * what older exports and hand-written world files look like. A wants-only
   * upload says nothing about things, and overwriting with one leaves the
   * world's existing things where they are.
   */
  async importWorld(name: string, yaml: string, overwrite = false): Promise<{ name: string; want_count: number; thing_count: number }> {
    const response = await this.client.post<{ name: string; want_count: number; thing_count: number }>(
      `/api/v1/worlds/${encodeURIComponent(name)}/import${overwrite ? '?overwrite=true' : ''}`,
      yaml,
      { headers: { 'Content-Type': 'application/yaml' } },
    );
    return response.data;
  }

  // Want Type management
  async listWantTypes(category?: string, pattern?: string): Promise<WantTypeListResponse> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (pattern) params.append('pattern', pattern);
    const url = `/api/v1/want-types${params.toString() ? `?${params.toString()}` : ''}`;
    return this.deduplicatedGet<WantTypeListResponse>(url);
  }

  /**
   * A type's definition, kept for the session (WANT_TYPE_TTL_MS): the
   * sidebar's tabs (Settings, Results, Wiring) each read it as they mount, so
   * without this every switch between them fetched it again, and landing on a
   * want reads it ahead of the panel (wantStore.prefetchWant). `fresh` reads
   * it from the server all the same — for the type's own page, where it may
   * just have been changed — and keeps what came.
   */
  async getWantType(name: string, opts: { fresh?: boolean } = {}): Promise<WantTypeDetailResponse> {
    if (!opts.fresh && !this.cachedWantType(name)) {
      // A want's panel opening reads its type with it (readWantBundle): its
      // tab asking at the same moment waits for that rather than asking too.
      // A tick first — the tab's effect runs before the panel's own, which
      // starts that read.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (this.bundleReads.size > 0) await Promise.allSettled([...this.bundleReads.values()]);
    }
    const hit = this.wantTypeCache.get(name);
    if (!opts.fresh && hit && Date.now() - hit.at < WANT_TYPE_TTL_MS) return hit.def;
    const path = `/api/v1/want-types/${name}`;
    const def = (await this.storeGet<WantTypeDetailResponse>(path, opts.fresh ? 0 : WANT_TYPE_TTL_MS))?.data
      ?? await this.deduplicatedGet<WantTypeDetailResponse>(path);
    this.wantTypeCache.set(name, { at: Date.now(), def });
    return def;
  }

  /** A type's definition already read, if it is still kept (no fetch). */
  cachedWantType(name: string): WantTypeDetailResponse | undefined {
    const hit = this.wantTypeCache.get(name);
    return hit && Date.now() - hit.at < WANT_TYPE_TTL_MS ? hit.def : undefined;
  }

  private wantTypeCache = new Map<string, { at: number; def: WantTypeDetailResponse }>();

  async getWantTypeExamples(name: string): Promise<WantTypeExamplesResponse> {
    return this.deduplicatedGet<WantTypeExamplesResponse>(`/api/v1/want-types/${name}/examples`);
  }

  async getLabels(): Promise<LabelsResponse> {
    return this.deduplicatedGet<LabelsResponse>('/api/v1/labels');
  }

  // Interactive want creation
  async createInteractSession(): Promise<InteractSession> {
    const response = await this.client.post('/api/v1/interact');
    return response.data;
  }

  async sendInteractMessage(
    sessionId: string,
    request: InteractMessageRequest
  ): Promise<InteractMessageResponse> {
    // Set timeout to 300s for Goose processing
    const response = await this.client.post(
      `/api/v1/interact/${sessionId}`,
      request,
      { timeout: 300000 }  // 5 minutes
    );
    return response.data;
  }

  async deployRecommendation(
    sessionId: string,
    request: InteractDeployRequest
  ): Promise<InteractDeployResponse> {
    const response = await this.client.post(
      `/api/v1/interact/${sessionId}/deploy`,
      request
    );
    return response.data;
  }

  async deleteInteractSession(sessionId: string): Promise<void> {
    await this.client.delete(`/api/v1/interact/${sessionId}`);
  }

  // Draft want management
  // Draft wants are regular wants with special labels, stored in backend for persistence

  async createDraftWant(data: CreateDraftWantData): Promise<{ id: string; execution_id: string }> {
    const draftId = `draft-${Date.now()}`;
    const want = {
      metadata: {
        id: draftId,
        name: `Draft: ${data.message.substring(0, 30)}${data.message.length > 30 ? '...' : ''}`,
        type: 'draft',
        labels: {
          [DRAFT_WANT_LABEL]: 'true',
        },
      },
      spec: {
        params: {},
      },
      state: {
        sessionId: data.sessionId,
        message: data.message,
        recommendations: data.recommendations || [],
        isThinking: data.isThinking ?? true,
        error: data.error,
        createdAt: new Date().toISOString(),
      },
    };

    const response = await this.client.post('/api/v1/wants', want);
    // Return the actual want ID we created, and the backend's execution ID
    return {
      id: draftId,
      execution_id: response.data.id
    };
  }

  async updateDraftWant(id: string, updates: UpdateDraftWantData): Promise<Want> {
    // First get the current want
    const current = await this.getWant(id);

    // Merge updates into state.current
    const updatedWant: UpdateWantRequest = {
      metadata: current.metadata,
      spec: current.spec,
      status: current.status,
      state: {
        ...current.state,
        current: {
          ...(current.state?.current || {}),
          ...updates,
        },
      },
      history: current.history,
    };

    const response = await this.client.put<Want>(`/api/v1/wants/${id}`, updatedWant);
    return response.data;
  }

  async deleteDraftWant(id: string): Promise<void> {
    await this.client.delete(`/api/v1/wants/${id}`);
  }

  // Thing (Global State)
  async getGlobalState(): Promise<{ state: Record<string, unknown>; timestamp: string }> {
    return this.deduplicatedGet<{ state: Record<string, unknown>; timestamp: string }>('/api/v1/global-state');
  }

  async getGlobalStateConditional(ifNoneMatch?: string): Promise<{ data: { state: Record<string, unknown>; timestamp: string } | null; etag: string | undefined }> {
    return this.conditionalGet<{ state: Record<string, unknown>; timestamp: string }>('/api/v1/global-state', ifNoneMatch);
  }

  async deleteGlobalState(): Promise<void> {
    await this.client.delete('/api/v1/global-state');
  }

  // Want State (cross-want state access)
  async clearWantState(id: string): Promise<void> {
    await this.client.delete(`/api/v1/states/${id}`);
  }

  async deleteWantStateKey(id: string, key: string): Promise<void> {
    await this.client.delete(`/api/v1/states/${id}/${encodeURIComponent(key)}`);
  }

  // Webhook messaging
  async sendWebhookMessage(wantName: string, text: string, sender?: string, character?: string | null): Promise<{ status: string }> {
    // `character`: who said it, when known — a turn it opens is theirs (story.go).
    const response = await this.client.post<{ status: string }>(
      `/api/v1/webhooks/${wantName}`,
      character ? { text, sender: sender ?? 'user', character } : { text, sender: sender ?? 'user' }
    );
    return response.data;
  }

  /** Stops the turn the agent is in the middle of.
   *
   *  Not `/stop`, which stops the want itself — this is about the conversation
   *  inside it. The reply says whether anything was actually in flight:
   *  pressing stop on a turn that has just finished is a normal thing to do,
   *  since the screen is always a poll or two behind. */
  async interruptChat(wantId: string): Promise<{ stopped: boolean; message?: string }> {
    const response = await this.client.post<{ stopped: boolean; message?: string }>(
      `/api/v1/wants/${wantId}/chat/interrupt`
    );
    return response.data;
  }

  /** Makes the agent forget the conversation it is holding.
   *
   *  What it forgets is its own transcript — what it can refer back to. The
   *  messages on screen are the want's state and stay: the person asked the
   *  robot to forget, not to erase what they said. Refused with 409 while a
   *  turn is running, because the session is in use — stop it first. */
  async clearChatSession(wantId: string): Promise<{ cleared: boolean }> {
    const response = await this.client.delete<{ cleared: boolean }>(
      `/api/v1/wants/${wantId}/chat/session`
    );
    return response.data;
  }

  // Global Parameters
  async getGlobalParameters(): Promise<{ parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] }> {
    return this.deduplicatedGet<{ parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] }>('/api/v1/global-parameters');
  }

  async getGlobalParametersConditional(ifNoneMatch?: string): Promise<{ data: { parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] } | null; etag: string | undefined }> {
    return this.conditionalGet<{ parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] }>('/api/v1/global-parameters', ifNoneMatch);
  }

  async updateGlobalParameters(parameters: Record<string, unknown>, definitions?: import('@/types/wantType').ParameterDef[]): Promise<{ parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] }> {
    const response = await this.client.put<{ parameters: Record<string, unknown>; count: number; types: Record<string, string[]>; definitions?: import('@/types/wantType').ParameterDef[] }>('/api/v1/global-parameters', { parameters, definitions });
    return response.data;
  }

  // Kata (型) — read-only; progress is derived server-side from live wants + thing.
  async listKata(): Promise<KataListResponse> {
    return this.deduplicatedGet<KataListResponse>('/api/v1/kata');
  }

  /**
   * The kata standing right now, as constellations to draw. Separate from
   * listKata because drawing needs the EDGES: which members join to which.
   */
  async listLiveKata(): Promise<LiveKataResponse> {
    return this.deduplicatedGet<LiveKataResponse>('/api/v1/kata/live');
  }

  async listKataRecords(): Promise<{ records: KataRecord[]; count: number }> {
    const response = await this.client.get<{ records: KataRecord[]; count: number }>('/api/v1/kata/records');
    return response.data;
  }

  // Achievements
  async listAchievements(): Promise<AchievementListResponse> {
    return this.deduplicatedGet<AchievementListResponse>('/api/v1/achievements');
  }

  async getAchievement(id: string): Promise<Achievement> {
    const response = await this.client.get<Achievement>(`/api/v1/achievements/${id}`);
    return response.data;
  }

  async createAchievement(request: CreateAchievementRequest): Promise<Achievement> {
    const response = await this.client.post<Achievement>('/api/v1/achievements', request);
    return response.data;
  }

  async updateAchievement(id: string, request: Partial<Achievement>): Promise<Achievement> {
    const response = await this.client.put<Achievement>(`/api/v1/achievements/${id}`, request);
    return response.data;
  }

  async lockAchievement(id: string): Promise<Achievement> {
    const response = await this.client.patch<Achievement>(`/api/v1/achievements/${id}/lock`);
    return response.data;
  }

  async unlockAchievement(id: string): Promise<Achievement> {
    const response = await this.client.patch<Achievement>(`/api/v1/achievements/${id}/unlock`);
    return response.data;
  }

  async deleteAchievement(id: string): Promise<void> {
    await this.client.delete(`/api/v1/achievements/${id}`);
  }

  // Achievement Rules
  async listAchievementRules(): Promise<AchievementRuleListResponse> {
    return this.deduplicatedGet<AchievementRuleListResponse>('/api/v1/achievements/rules');
  }

  async createAchievementRule(request: CreateRuleRequest): Promise<AchievementRule> {
    const response = await this.client.post<AchievementRule>('/api/v1/achievements/rules', request);
    return response.data;
  }

  async deleteAchievementRule(id: string): Promise<void> {
    await this.client.delete(`/api/v1/achievements/rules/${id}`);
  }

  // GUI state — backed by the gui_state want, surfaced via /api/v1/gui/state
  async getGUIState(): Promise<{ seq: number; state: Record<string, unknown> }> {
    const response = await this.client.get<{ seq: number; state: Record<string, unknown> }>('/api/v1/gui/state');
    return response.data;
  }

  async getGUIStateConditional(ifNoneMatch?: string): Promise<{ data: { seq: number; state: Record<string, unknown> } | null; etag: string | undefined }> {
    return this.conditionalGet<{ seq: number; state: Record<string, unknown> }>('/api/v1/gui/state', ifNoneMatch, {
      rawETag: true,
      extraHeaders: { 'Cache-Control': 'no-cache' },
    });
  }

  async updateGUIState(
    updates: Record<string, unknown>,
    ifMatchSeq?: number,
    /** Not what is on screen but something asked of the whole GUI (a
     *  parameter picking its value — pickStore): written from any page. */
    opts: { request?: boolean } = {},
  ): Promise<{ seq: number; state: Record<string, unknown> }> {
    // A page shown inside an app's sheet or card frame is a view of this
    // person's GUI, not another one of it: it must not write back what is on
    // screen, or it and the page it was opened from correct each other forever.
    if (hostViewOnly && !opts.request) return { seq: ifMatchSeq ?? 0, state: {} };
    const headers: Record<string, string> = {};
    if (ifMatchSeq !== undefined) headers['If-Match'] = `"${ifMatchSeq}"`;
    const response = await this.client.put<{ seq: number; state: Record<string, unknown> }>(
      '/api/v1/gui/state',
      updates,
      { headers, validateStatus: (s) => s === 200 || s === 412 },
    );
    if (response.status === 412) {
      // Concurrent write conflict: another tab wrote first.
      // Return the current server seq from the ETag so the caller can update its baseline.
      const serverETag = response.headers['etag'] as string | undefined;
      const serverSeq = serverETag ? parseInt(serverETag.replace(/"/g, ''), 10) : undefined;
      throw Object.assign(new Error('gui_state write conflict (412)'), { status: 412, serverSeq });
    }
    return response.data;
  }

  /**
   * Append one action to gui_state's pendingDeviceActions queue.
   *
   * Preferred over a read-modify-write through updateGUIState: the server
   * appends under its own lock, so two players calling each other at the same
   * moment can't clobber one another's invite.
   */
  async appendPendingDeviceAction(action: Record<string, unknown>): Promise<void> {
    await this.client.post('/api/v1/gui/pending-action', action);
  }

  /** Answer what a character's mind asks leave for (its mouth's mind_waiting):
   *  an option's id, or 'cancel'. The agent reads it back (engine
   *  types/agent_mind_acp.go). */
  async answerMind(wantId: string, decision: string): Promise<void> {
    await this.client.put(`/api/v1/states/${encodeURIComponent(wantId)}`, { mind_decision: decision });
  }

  // @deprecated — use updateGUIState instead
  async updateGUIWantState(wantId: string, updates: Record<string, unknown>): Promise<void> {
    await this.client.put(`/api/v1/states/${wantId}`, updates);
  }

  // ── Notifications ────────────────────────────────────────────────────────────

  /** Records a notice. Fire-and-forget at the call site: a bubble the user has
   *  already seen must never be blocked, or undone, by its own bookkeeping. */
  async recordNotification(entry: Omit<NotificationEntry, 'id' | 'at'>): Promise<void> {
    await this.client.post('/api/v1/notifications', entry);
  }

  async getNotifications(limit?: number): Promise<{ notifications: NotificationEntry[]; count: number }> {
    const response = await this.client.get<{ notifications: NotificationEntry[]; count: number }>(
      '/api/v1/notifications', { params: limit ? { limit } : undefined },
    );
    return response.data;
  }

  async clearNotifications(): Promise<void> {
    await this.client.delete('/api/v1/notifications');
  }

  // ── Per-want alerts (badge the tile until the want is opened) ────────────────

  /** { counts: { [wantId]: unread }, total } */
  async getUnreadWantCounts(): Promise<{
    counts: Record<string, number>;
    total: number;
    /** Per want, the ids of the outputs its unread alerts announce. */
    outputs?: Record<string, string[]>;
    /** Per want, the words of its newest unread alert. */
    messages?: Record<string, string>;
  }> {
    const response = await this.client.get<{ counts: Record<string, number>; total: number; outputs?: Record<string, string[]>; messages?: Record<string, string> }>(
      '/api/v1/notifications/unread-counts',
    );
    return response.data;
  }

  async getWantNotifications(
    wantId: string,
    limit?: number,
  ): Promise<{ notifications: NotificationEntry[]; unread: number }> {
    const response = await this.client.get<{ notifications: NotificationEntry[]; unread: number }>(
      `/api/v1/wants/${wantId}/notifications`,
      { params: limit ? { limit } : undefined },
    );
    return response.data;
  }

  /** Raise a per-want alert. Fire-and-forget at the call site. */
  async notifyWant(wantId: string, message: string, title?: string): Promise<void> {
    await this.client.post(`/api/v1/wants/${wantId}/notify`, { message, title });
  }

  /** by 'near': its words were said in full near the person on the board —
   *  read, but not opened (not what Laya counts as the notice being news). */
  async markWantNotificationsRead(wantId: string, by?: 'near'): Promise<number> {
    const response = await this.client.post<{ read: number }>(
      `/api/v1/wants/${wantId}/notifications/read`, undefined, by ? { params: { by } } : undefined,
    );
    return response.data.read;
  }

  /** Murmurs shown: on the board (the wants whose mark was in view: their
   *  unread ones) or as this device's notification (by id). Kept once a place,
   *  to tell what is seen and passed by from what is never seen. */
  async noticesShown(where: 'board' | 'device', of: { wants?: string[]; ids?: string[] }): Promise<void> {
    await this.client.post('/api/v1/notices/shown', { where, ...of });
  }

  // ── Web Push ───────────────────────────────────────────────────────────────

  async getVapidPublicKey(): Promise<{ key: string; enabled: boolean }> {
    const response = await this.client.get<{ key: string; enabled: boolean }>(
      '/api/v1/push/vapid-public-key',
    );
    return response.data;
  }

  async pushSubscribe(subscription: PushSubscriptionJSON, wantId?: string): Promise<void> {
    await this.client.post('/api/v1/push/subscribe', { subscription, wantId });
  }

  async pushUnsubscribe(endpoint: string): Promise<void> {
    await this.client.post('/api/v1/push/unsubscribe', { endpoint });
  }

  // ── Robot Logs ───────────────────────────────────────────────────────────────

  async getRobotLogs(): Promise<{ logs: RobotLogEntry[]; count: number }> {
    const response = await this.client.get<{ logs: RobotLogEntry[]; count: number }>('/api/v1/robot/logs');
    return response.data;
  }

  async clearRobotLogs(): Promise<void> {
    await this.client.delete('/api/v1/robot/logs');
  }

  async replayRobotLog(id: string): Promise<{ seq: number; state: Record<string, unknown> }> {
    const response = await this.client.post<{ seq: number; state: Record<string, unknown> }>(`/api/v1/robot/logs/${id}/replay`);
    return response.data;
  }

  /** Values a want of this type could be created with, before it exists.
   *  Sources are every deployed want's state plus the thing; the server ranks
   *  them (a value some want holds now outranks one merely remembered). */
  async getParamRecommendations(targetType: string): Promise<ParamRecommendation[]> {
    const resp = await this.client.get<{ recommendations: RawFieldMatchRec[] }>(
      `/api/v1/wants/field-match-recommendations?target_type=${encodeURIComponent(targetType)}`
    );
    return (resp.data.recommendations ?? [])
      .filter(r => r.param_change?.param_name && r.param_change.value !== undefined && r.param_change.value !== null)
      .filter(r => !r.source?.want_id || (r.source?.current_value !== undefined && r.source?.current_value !== '' && r.source?.current_value !== null))
      .map(r => ({
        paramName: r.param_change.param_name,
        value: r.param_change.value,
        score: r.score ?? 0,
        sourceName: r.source?.want_name ?? '',
        sourceId: r.source?.want_id,
        sourceType: r.source?.want_type,
        sourceField: r.source?.field_name,
      }));
  }

  /** Applies a recommendation to a want that has not been created yet.
   *  The provider publishes its field server-side; the value and the import
   *  entry come back for the form to carry into the want it deploys. */
  async applyParamRecommendationPending(rec: ParamRecommendation): Promise<{
    paramName: string; value: unknown; import?: { globalKey: string; localKey: string };
  }> {
    const resp = await this.client.post<{
      pending_param_change?: { param_name: string; value: unknown };
      pending_import?: { global_key: string; local_key: string };
    }>('/api/v1/wants/field-match-recommendations/apply', {
      source_id: rec.sourceId,
      source_field: rec.sourceField,
      param_change: { param_name: rec.paramName },
    });
    const pc = resp.data.pending_param_change;
    const pi = resp.data.pending_import;
    return {
      paramName: pc?.param_name ?? rec.paramName,
      value: pc?.value ?? rec.value,
      import: pi ? { globalKey: pi.global_key, localKey: pi.local_key } : undefined,
    };
  }

  /**
   * How words in a datetime parameter (明日の朝, 土曜 9時) will be read — by the
   * same dictionary the server reads them with when the want is made. null
   * when they name no time it knows.
   */
  async readDatetimeWords(q: string): Promise<string | null> {
    const resp = await this.client.get<{ ok: boolean; datetime?: string }>(
      `/api/v1/datatypes/datetime/read?q=${encodeURIComponent(q)}`
    );
    return resp.data.ok ? resp.data.datetime ?? null : null;
  }

  // ── Thing (user input history) ───────────────────────────────────────────────

  async getThingSuggestions(subtype: string, limit = 20): Promise<string[]> {
    const resp = await this.client.get<{ subtype: string; suggestions: string[] }>(
      `/api/v1/things/suggestions/${encodeURIComponent(subtype)}?limit=${limit}`
    );
    return resp.data.suggestions ?? [];
  }

  async getSubtypeDefinitions(): Promise<Record<string, { key: string; icon: string; color?: string }>> {
    const resp = await this.client.get<{ subtypes: Record<string, { key: string; icon: string; color?: string }> }>(
      '/api/v1/things/subtypes'
    );
    return resp.data.subtypes ?? {};
  }

  /**
   * Every remembered value, whole — name, type, icon, colour, who named it,
   * usage stats, the wants naming it now, and its canvas labels.
   *
   * One call. This used to be four (things, datatypes, usage, labels/stats)
   * with the catalog→type reverse lookup reimplemented at each call site; the
   * server assembles it now.
   */
  async getThings(): Promise<ThingFull[]> {
    const resp = await this.client.get<{ things: ThingFull[] }>('/api/v1/things');
    return resp.data.things ?? [];
  }

  /** Remember one value. Returns the thing, identity included. */
  async createThing(catalog: string, value: string): Promise<{ id: string; catalog: string; value: string }> {
    const res = await this.client.post<{ id: string; catalog: string; value: string }>(
      '/api/v1/things', { catalog, value },
    );
    return res.data;
  }

  /**
   * Change what a thing is filed under, or what it is called, without changing
   * which thing it is. Everything pointing at it — its place on the board, the
   * groups it is in — is keyed by the id and keeps pointing.
   */
  async patchThing(id: string, changes: { catalog?: string; value?: string }): Promise<{ id: string; catalog: string; value: string }> {
    const res = await this.client.patch<{ id: string; catalog: string; value: string }>(
      `/api/v1/things/${encodeURIComponent(id)}`, changes,
    );
    return res.data;
  }

  async deleteThing(id: string): Promise<void> {
    await this.client.delete(`/api/v1/things/${encodeURIComponent(id)}`);
  }

  /** The catalog→values shape putThings takes, folded back from the above. */
  async getThingsByCatalog(): Promise<Record<string, string[]>> {
    const things = await this.getThings();
    const out: Record<string, string[]> = {};
    for (const t of things) (out[t.catalog] ??= []).push(t.value);
    return out;
  }

  /** Replaces the entire thing (catalog key → values). Used to remove a value. */
  async putThings(things: Record<string, string[]>): Promise<void> {
    await this.client.put('/api/v1/things', things);
  }

  /** Per-value usage stats (count + lastUsed), keyed by catalog then value. */
  async getThingStats(): Promise<ThingStats> {
    const resp = await this.client.get<{ stats: ThingStats }>('/api/v1/things/stats');
    return resp.data.stats ?? {};
  }

  /** Thing provenance events, newest first. Pass catalog+value to scope to one
   *  named value's history; omit both for the full log. */
  async getThingEvents(opts: { catalog?: string; value?: string; limit?: number } = {}): Promise<ThingEvent[]> {
    const params = new URLSearchParams();
    if (opts.catalog) params.set('catalog', opts.catalog);
    if (opts.value) params.set('value', opts.value);
    params.set('limit', String(opts.limit ?? 200));
    const resp = await this.client.get<{ events: ThingEvent[] }>(`/api/v1/things/events?${params.toString()}`);
    return resp.data.events ?? [];
  }

  // ── Characters ──────────────────────────────────────────────────────────────

  async listCharacters(): Promise<Character[]> {
    return charactersOf(await this.deduplicatedGet<unknown>('/api/v1/characters'));
  }

  async getCharacter(id: string): Promise<Character> {
    return characterOf(await this.deduplicatedGet<unknown>(`/api/v1/characters/${id}`));
  }

  /** The notices told (GET /api/v1/notices), newest first, each with its
   *  rating now. */
  async getNotices(limit = 100): Promise<ToldNotice[]> {
    const response = await this.client.get<{ notices: ToldNotice[] }>('/api/v1/notices', { params: { limit } });
    return response.data.notices ?? [];
  }

  /** Rate a notice told — or take its rating back ('none'): the last rating
   *  stands, and Laya learns from it with the rest. */
  async rateNotice(id: string, rating: 'up' | 'down' | 'none', character?: string): Promise<void> {
    await this.client.post(`/api/v1/notices/${encodeURIComponent(id)}/rate`, { rating, character });
  }

  /** A notice read in the notices tab: read everywhere — the board's "♪",
   *  the devices' notifications. */
  async readNotice(id: string, how: 'list' | 'seen' = 'list'): Promise<void> {
    await this.client.post(`/api/v1/notices/${encodeURIComponent(id)}/read`, { how });
  }

  /** A character's story in figures (GET /api/v1/characters/{id}/story/stats):
   *  each kind of event, the parts of the day with where it goes then, and the
   *  wants it looked at most. */
  async getCharacterStoryStats(id: string, days = 30): Promise<CharacterStoryStats> {
    const response = await this.client.get<CharacterStoryStats>(
      `/api/v1/characters/${encodeURIComponent(id)}/story/stats`, { params: { days } });
    return response.data;
  }

  /** What a character remembers hearing, and their mood
   *  (GET /api/v1/characters/{id}/memory). */
  async getCharacterMemory(id: string): Promise<CharacterMemory> {
    const response = await this.client.get<CharacterMemory>(`/api/v1/characters/${encodeURIComponent(id)}/memory`);
    return response.data;
  }

  /** The board as a character has seen it today
   *  (GET /api/v1/characters/{id}/seen). */
  async getCharacterSeen(id: string): Promise<CharacterSeen> {
    const response = await this.client.get<CharacterSeen>(`/api/v1/characters/${encodeURIComponent(id)}/seen`);
    return response.data;
  }

  /** Sets one of a character's labels (POST /api/v1/characters/{id}/labels). */
  async setCharacterLabel(id: string, key: string, value: string): Promise<Character> {
    const response = await this.client.post<unknown>(`/api/v1/characters/${encodeURIComponent(id)}/labels`, { key, value });
    return characterOf(response.data);
  }

  /** Removes one of a character's labels. */
  async deleteCharacterLabel(id: string, key: string): Promise<Character> {
    const response = await this.client.delete<unknown>(`/api/v1/characters/${encodeURIComponent(id)}/labels/${encodeURIComponent(key)}`);
    return characterOf(response.data);
  }

  /** What a character's mind can be: the capabilities labelled mind. */
  async listMinds(): Promise<CapabilityResponse[]> {
    return (await this.listCapabilities()).filter(c => !!c.labels?.mind);
  }

  /** Made from a document (want-spec's Character). */
  async createCharacter({ name, labels, ...spec }: Pick<Character, 'name' | 'avatar' | 'color'> & Pick<Partial<Character>, 'mind' | 'labels'>): Promise<Character> {
    const response = await this.client.post<unknown>('/api/v1/characters', {
      apiVersion: 'mywant.io/v1', kind: 'Character', metadata: { name, labels }, spec,
    });
    return characterOf(response.data);
  }

  /** Identity: what this person looks like to everyone — laid on their document
   *  (POST /characters/apply), the rest of it left as it is. No `shape` is the
   *  circle: omitting it here clears the shape. */
  async updateCharacter(id: string, req: Pick<Character, 'name' | 'avatar' | 'color'> & Partial<Pick<Character, 'shape'>>): Promise<Character> {
    const response = await this.client.post<unknown>('/api/v1/characters/apply', {
      apiVersion: 'mywant.io/v1', kind: 'Character', metadata: { id, name: req.name },
      spec: { avatar: req.avatar, color: req.color, shape: req.shape || null },
    });
    return characterOf(response.data);
  }

  /** The character's picture (a data: URL, see shared/avatarImage), or '' to
   *  go back to the emoji. Its own endpoint: identity updates leave it be. */
  /** Who a character says they are ("": none) — PUT /characters/{id}/about. */
  /** The mind that answers for a character now — the robot's default too —
   *  and whether it is that default. */
  async getCharacterMind(id: string): Promise<{ agent: string; default: boolean; params?: Record<string, unknown> }> {
    const response = await this.client.get<{ agent: string; default: boolean; params?: Record<string, unknown> }>(`/api/v1/characters/${encodeURIComponent(id)}/mind`);
    return response.data;
  }

  /** Changes the model that answers for a character; its contexts go on. */
  async setCharacterMind(id: string, agent: string, params?: Record<string, unknown>): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${encodeURIComponent(id)}/mind`, { agent, params });
    return characterOf(response.data);
  }

  /** Changes the vehicle a person rides with a character in (piggyback: on its shoulders). */
  async setCharacterRide(id: string, vehicle: string): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${encodeURIComponent(id)}/ride`, { vehicle });
    return characterOf(response.data);
  }

  /** A character's contexts (its memories), and the one in use. */
  async listCharacterContexts(id: string): Promise<{ current: string; contexts: CharacterContext[] }> {
    const response = await this.client.get<{ current: string; contexts: CharacterContext[] }>(`/api/v1/characters/${encodeURIComponent(id)}/contexts`);
    return response.data;
  }

  /** Makes a context for a character. */
  async createCharacterContext(id: string, name: string): Promise<void> {
    await this.client.post(`/api/v1/characters/${encodeURIComponent(id)}/contexts`, { name });
  }

  /** Deletes one of a character's contexts (its memories): the one in use goes back to default. */
  async deleteCharacterContext(id: string, name: string): Promise<void> {
    await this.client.delete(`/api/v1/characters/${encodeURIComponent(id)}/contexts/${encodeURIComponent(name)}`);
  }

  /** Puts one of a character's contexts in use: it goes on from it. */
  async useCharacterContext(id: string, name: string): Promise<void> {
    await this.client.post(`/api/v1/characters/${encodeURIComponent(id)}/contexts/${encodeURIComponent(name)}/use`, {});
  }

  async setCharacterAbout(id: string, about: string): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${id}/about`, { about });
    return characterOf(response.data);
  }

  async setCharacterAvatarImage(id: string, image: string): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${id}/avatar-image`, { image });
    return characterOf(response.data);
  }

  async deleteCharacter(id: string): Promise<void> {
    await this.client.delete(`/api/v1/characters/${id}`);
  }

  async assignDevicesToCharacter(characterId: string, deviceIds: string[]): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/devices`, { deviceIds });
    return characterOf(response.data);
  }

  /** Which devices take browser work (any of them the next errand; [] any
   *  device) and which sends its location (devices.yaml) — PUT
   *  /devices/settings; "" unsets. */
  async putDeviceSettings(settings: { browserDevices?: string[]; activeLocationDevice?: string; locationWantId?: string; noticesOff?: string[] }): Promise<{ browserDevices?: string[]; activeLocationDevice?: string; locationWantId?: string; noticesOff?: string[] }> {
    const response = await this.client.put('/api/v1/devices/settings', settings);
    return response.data;
  }

  async pruneCharacterDevices(deviceIds: string[]): Promise<void> {
    await this.client.post('/api/v1/characters/prune-devices', { deviceIds });
  }

  /** Marks (or, with an empty value, clears) an aura-default selection. wantId
   *  names the want being marked; the server stores the mark against that
   *  want's *type* so it stays valid across redeploys and in other installs. */
  async setCharacterAuraDefault(characterId: string, wantId: string, section: string, key: string, value: string, mode?: 'set' | 'endorse'): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/aura-defaults`, { wantId, section, key, value, mode });
    return characterOf(response.data);
  }

  /** Defines a catalog entry (kind, name) = value, signed by this character. An
   *  empty name clears it. value may be a scalar or an object (a definition). */
  async setCharacterAuraDefinition(
    characterId: string, kind: string, name: string, value: unknown, wantId?: string,
  ): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/aura-defaults`, {
      target: { kind, name, path: '' },
      value: name ? value : '',
      // Which want's value this name was given to. The server records it on the
      // thing event, and without it the thing has no way back to the want that
      // produced the value — the gap that used to be papered over by scanning
      // every want's state at read time.
      wantId: wantId ?? '',
    });
    return characterOf(response.data);
  }

  /** Sets (or, with an empty wantId, clears) the want a character has bookmarked as their aura card. */
  async setCharacterAuraCard(characterId: string, wantId: string): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/aura-card`, { wantId });
    return characterOf(response.data);
  }

  /** Names a want's final-result value into its catalog (X on a card). The
   *  server resolves the field and its catalog kind, and records the name in the
   *  thing. Same idea as naming a field, but for the whole card's result. */
  async cardAuraName(characterId: string, wantId: string, name: string): Promise<{ kind: string; name: string }> {
    const response = await this.client.put<{ kind: string; name: string }>(`/api/v1/characters/${characterId}/card-aura-name`, { wantId, name });
    return response.data;
  }

  /** The catalog names a want's final-result value carries (matched value, by
   *  proximity for coordinates), so a card can show them without knowing the
   *  field or kind. */
  async getCardAuraMark(characterId: string, wantId: string): Promise<{ names: { name: string; color: string }[] }> {
    const response = await this.client.get<{ names: { name: string; color: string }[] }>(`/api/v1/characters/${characterId}/card-aura-mark?wantId=${encodeURIComponent(wantId)}`);
    return response.data;
  }

  /** Sets the canvas preferences a character owns: tile/aura design-plugin ids
   *  (empty string = inherit the canvas design) and how fast their movement is
   *  animated (1 = normal). */
  async setCharacterDesign(
    characterId: string, tileDesign: string, auraDesign: string, moveSpeed = 1, speed = 0,
  ): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/design`, {
      tile_design: tileDesign, aura_design: auraDesign, move_speed: moveSpeed, speed,
    });
    return characterOf(response.data);
  }

  /** Replaces a character's look-and-feel choices. The whole set is sent: an
   *  omitted field means "the built-in default", not "leave what was there". */
  async setCharacterDisplay(characterId: string, display: CharacterDisplay): Promise<Character> {
    const response = await this.client.put<unknown>(`/api/v1/characters/${characterId}/display`, display);
    return characterOf(response.data);
  }

  // ── Multi-cursor ─────────────────────────────────────────────────────────────

  /**
   * The sequence number each character's next cursor PUT will carry.
   *
   * Ordering used to be the caller's job, and only the caller that sends the
   * moves remembered to do it. Every other cursor PUT — the keepalive timer,
   * a speech bubble, a button's effects — carries a position it read from
   * somewhere rather than chose, races the moves exactly as the moves race
   * each other, and applied unconditionally for want of a seq. A keepalive sent
   * a moment before a step and delivered a moment after it wrote the pre-step
   * cell back, and the next step wrote the new one again: over a phone's
   * network, where that reordering is ordinary, the character paced between two
   * cells on its own. Numbering here means a new call site cannot forget.
   *
   * Seeded from the clock rather than from 0, because the server's high-water
   * mark for a character outlives this page (a remount, a second tab, HMR) and
   * a counter starting over would have every PUT rejected as stale.
   */
  private cursorSeq = new Map<string, number>();

  private nextCursorSeq(characterId: string): number {
    // Kept up with the clock, not only counted on from it: counted, a page
    // open for an hour stayed an hour's worth of milliseconds behind one
    // opened now, and every PUT it made after the newer page's was refused.
    const next = Math.max((this.cursorSeq.get(characterId) ?? 0) + 1, Date.now());
    this.cursorSeq.set(characterId, next);
    return next;
  }

  /**
   * The highest seq this tab has sent for a character, or 0 for none.
   *
   * Read by the own-cursor sync to tell a broadcast it caused from one it did
   * not: anything at or below this number is a position this tab published,
   * and is therefore either what it already shows or somewhere it has since
   * left. See cursorEntry.Seq on the server for why the comparison holds
   * across tabs and devices as well.
   */
  highestCursorSeqSent(characterId: string): number {
    return this.cursorSeq.get(characterId) ?? 0;
  }

  /** Update this character's cursor position on the shared canvas. Fire-and-forget. */
  async updateCursor(
    characterId: string,
    x: number,
    y: number,
    deviceId?: string,
    avatar?: string,
    color?: string,
    name?: string,
    effectType?: string,
    effectNonce?: number,
    /** Speech bubble carried alongside the position — see Dashboard's say state.
     *  robotAnswered: this browser answers an @robot in it itself (its own
     *  model), so the server records the words but does not hand them on. */
    say?: { message?: string; messageAt?: number; robotAnswered?: boolean },
    /**
     * Orders this browser's PUTs for this character. Assigned here when the
     * caller does not supply one, which is what every caller should do — see
     * cursorSeq above. Pass an explicit value only to reproduce a particular
     * ordering, as the tests do.
     *
     * Losing the race costs the position and nothing else: the server keeps
     * the newer cell and still applies the message and effects this PUT
     * carries, since those are events rather than state.
     */
    seq?: number,
  ): Promise<void> {
    if (hostViewOnly) return; // see updateGUIState
    await this.client.put(`/api/v1/cursors/${encodeURIComponent(characterId)}`, {
      x, y, deviceId, avatar, color, name, effectType, effectNonce,
      message: say?.message, messageAt: say?.messageAt, robotAnswered: say?.robotAnswered || undefined,
      seq: seq ?? this.nextCursorSeq(characterId),
    });
  }

  /** Remove this character's cursor (called when leaving canvas mode). */
  async deleteCursor(characterId: string): Promise<void> {
    if (hostViewOnly) return; // see updateGUIState
    await this.client.delete(`/api/v1/cursors/${encodeURIComponent(characterId)}`);
  }

  /** Fetch all active remote cursors. */
  /**
   * Move a character to a cell, optionally asking them first.
   *
   * The GUI and the CLI both come through here (see the engine's
   * handlers_character_summon.go), so what a summons does to the board is
   * decided in one place rather than reimplemented per client.
   */
  async summonCharacter(
    characterId: string,
    opts: { x: number; y: number; invite?: boolean; from?: string; url?: string },
  ): Promise<{ outcome: 'invited' | 'moved'; x: number; y: number }> {
    const res = await this.client.post<{ outcome: 'invited' | 'moved'; x: number; y: number }>(
      `/api/v1/characters/${encodeURIComponent(characterId)}/summon`, opts,
    );
    return res.data;
  }

  /**
   * Answer an invitation to come somewhere.
   *
   * The server decides what answering means — accepting takes the same path a
   * direct summons takes, so arriving because you agreed and arriving because
   * you were pulled leave the board in the same state. A page invitation comes
   * back as an address for this client to open, since that is the one part only
   * a browser can do.
   */
  async respondToSummon(
    characterId: string, inviteId: string, accept: boolean,
  ): Promise<{ outcome: 'moved' | 'declined' | 'open-url'; x?: number; y?: number; url?: string }> {
    const res = await this.client.post<{ outcome: 'moved' | 'declined' | 'open-url'; x?: number; y?: number; url?: string }>(
      `/api/v1/characters/${encodeURIComponent(characterId)}/summon/respond`,
      { inviteId, accept },
    );
    return res.data;
  }

  async listCursors(): Promise<RemoteCursor[]> {
    const res = await this.client.get<RemoteCursor[]>('/api/v1/cursors');
    return res.data ?? [];
  }

  /** ETag-conditional fetch of remote cursors. Returns null data on 304 (no change). */
  async listCursorsConditional(ifNoneMatch?: string): Promise<{ data: RemoteCursor[] | null; etag: string | undefined }> {
    return this.conditionalGet<RemoteCursor[]>('/api/v1/cursors', ifNoneMatch);
  }

  // ── Relation (expose) management ────────────────────────────────────────────

  /**
   * Add an expose entry to a want.
   * @param wantId - the provider want
   * @param as     - the key to expose as (ExposeEntry.As)
   * @param currentState - state field to expose (optional)
   * @param param  - param field to expose (optional)
   */
  async addRelation(wantId: string, as: string, currentState?: string, param?: string): Promise<void> {
    await this.client.post(`/api/v1/wants/${wantId}/relations`, { as, currentState, param });
  }

  /**
   * Remove an expose entry from a want.
   * @param wantId - the provider want
   * @param label  - the expose label, e.g. "expose/temperature"
   */
  async removeRelation(wantId: string, label: string): Promise<void> {
    await this.client.delete(`/api/v1/wants/${wantId}/relations`, { data: { label } });
  }

  // Groups — user-defined named collections of things / wants.
  /**
   * Every constellation, or only the ones made of one kind.
   *
   * Omitting the kind is the whole sky — one constellation per name, holding
   * whatever carries its label. That is the honest listing now that a
   * constellation can have a want and a thing in it; the filtered forms remain
   * for the lists that are genuinely about one kind (the Thing page's).
   */
  async getConstellations(kind?: ConstellationKind): Promise<Constellation[]> {
    const response = await this.client.get<{ groups: ConstellationWire[] }>(
      `/api/v1/constellations`, kind ? { params: { memberKind: kind, kind } } : undefined);
    return (response.data.groups ?? []).map(constellationFromWire);
  }

  async createConstellation(data: { name: string; kind: ConstellationKind; members: string[]; color?: string; capture?: string }): Promise<Constellation> {
    const { kind, ...rest } = data;
    const response = await this.client.post<ConstellationWire>(`/api/v1/constellations`, { ...rest, memberKind: kind });
    return constellationFromWire(response.data);
  }

  /**
   * The capture target: the tile whose constellation /things/share's `capture`
   * adds to (engine capture_target.go). Null when the net is down.
   */
  async getCaptureTarget(): Promise<{ id: string; kind: 'want' | 'thing'; constellation: string; label: string } | null> {
    const response = await this.client.get<{ target: { id: string; kind: 'want' | 'thing'; constellation: string; label: string } | null }>('/api/v1/capture-target');
    return response.data.target ?? null;
  }

  async putCaptureTarget(target: { id: string; kind: 'want' | 'thing'; constellation: string; label: string } | null): Promise<void> {
    await this.client.put('/api/v1/capture-target', { target });
  }

  /**
   * What captures into a whole want are proposed to join — one of its answers,
   * in a constellation — waiting for a person to say yes or no.
   */
  async getCaptureProposals(): Promise<CaptureProposal[]> {
    const response = await this.client.get<{ proposals: CaptureProposal[] }>('/api/v1/capture/proposals');
    return response.data.proposals ?? [];
  }

  /** Yes (optionally under another name) joins the two; no leaves the capture on its own. */
  async answerCaptureProposal(thing: string, accept: boolean, constellation?: string): Promise<{ accepted: boolean; constellation?: string; message?: string }> {
    const response = await this.client.post(`/api/v1/capture/proposals/${encodeURIComponent(thing)}`, { accept, constellation });
    return response.data;
  }

  /**
   * A thing on the board already, caught into the capture target as one just
   * shared would be: `proposal` when one is asked at once, `waiting` while it
   * is read to be proposed, `constellation` when it went straight in.
   */
  async captureExistingThing(thing: string): Promise<{ proposal?: CaptureProposal; waiting?: boolean; constellation?: string }> {
    const response = await this.client.post(`/api/v1/capture/things/${encodeURIComponent(thing)}`, {});
    return response.data;
  }

  // Constellation id == its name; kind must accompany update/delete to pick the thing or
  // want label namespace. The name may be non-ASCII, so encode the path segment.
  async updateConstellation(name: string, updates: { name?: string; members?: string[]; color?: string; capture?: string; captureAt?: string; kind: ConstellationKind }): Promise<{ name: string }> {
    const response = await this.client.put<{ name: string }>(`/api/v1/constellations/${encodeURIComponent(name)}`, updates);
    return response.data;
  }

  async deleteConstellation(name: string, kind: ConstellationKind): Promise<void> {
    await this.client.delete(`/api/v1/constellations/${encodeURIComponent(name)}`, { params: { kind } });
  }

  // Raw per-thing-value labels (general facility; groups ride on group/* keys).
  /** Which live wants are naming which remembered values. */
  async listThingUsage(): Promise<{ usage: import('@/types/thing').ThingUsage[]; count: number }> {
    return this.deduplicatedGet<{ usage: import('@/types/thing').ThingUsage[]; count: number }>(
      '/api/v1/things/usage',
    );
  }


  // A thing's own labels, as a want's are (POST /things/{id}/labels, DELETE
  // /things/{id}/labels/{key}, PATCH for several).
  async setThingLabel(valueId: string, key: string, value: string): Promise<void> {
    await this.client.post(`/api/v1/things/${encodeURIComponent(valueId)}/labels`, { key, value });
  }

  async removeThingLabel(valueId: string, key: string): Promise<void> {
    await this.client.delete(`/api/v1/things/${encodeURIComponent(valueId)}/labels/${encodeURIComponent(key)}`);
  }

  /** Several of a thing's labels at once — set and removed — told to the board
   *  once (PATCH /things/{id}/labels). */
  async patchThingLabels(id: string, set: Record<string, string>, remove: string[] = []): Promise<void> {
    await this.client.patch(`/api/v1/things/${encodeURIComponent(id)}/labels`, { set, remove });
  }

  /**
   * A thing's, a want's or a constellation's art (the engine's art.go): a PNG
   * made here (drawn, or a file), kept there; or a picture already somewhere,
   * kept as its URL. The kept URL.
   */
  async putArt(kind: import('@/lib/art').ArtKind, id: string, art: { png: Blob } | { url: string }): Promise<string> {
    const at = `/api/v1/art/${kind}/${encodeURIComponent(id)}`;
    if ('url' in art) return (await this.client.post<{ url: string }>(at, { url: art.url })).data.url;
    const form = new FormData();
    form.append('image', art.png, 'art.png');
    return (await this.client.post<{ url: string }>(at, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url;
  }

  /** How large its art lies on the floor (lib/art's ART_SCALES); the kept URL. */
  async setArtScale(kind: import('@/lib/art').ArtKind, id: string, scale: number): Promise<string> {
    return (await this.client.post<{ url: string }>(`/api/v1/art/${kind}/${encodeURIComponent(id)}/scale`, { scale })).data.url;
  }

  /** The words a picture is drawn from (the engine's art_words.go): already
   *  written when the server has a model of its own, else the request to put
   *  to one here (lib/art's describeArt). */
  async describeArt(body: { value: string; subtype: string; instead?: string; context?: string; language?: string }): Promise<import('@/lib/art').ArtWordsRecipe> {
    return (await this.client.post<import('@/lib/art').ArtWordsRecipe>('/api/v1/art/describe', body, { timeout: 150_000 })).data;
  }

  async deleteArt(kind: import('@/lib/art').ArtKind, id: string): Promise<void> {
    await this.client.delete(`/api/v1/art/${kind}/${encodeURIComponent(id)}`);
  }

  /**
   * A thing's neighbours — constellation co-members and the wants naming it —
   * in the same shape as a want's metadata.correlation. Feeds the Y jump
   * overlay when the character is standing on a thing rather than a want.
   */
  async listThingRelations(id: string): Promise<import('@/types/want').CorrelationEntry[]> {
    const resp = await this.client.get<{ relations: import('@/types/want').CorrelationEntry[] }>(
      `/api/v1/things/${encodeURIComponent(id)}/relations`,
    );
    return resp.data.relations ?? [];
  }
}

// Export singleton instance
export const apiClient = new MyWantApiClient('');

export default MyWantApiClient;
/** One thing needing a person — see GET /api/v1/attention (handlers_attention.go). */
export interface AttentionItem {
  id: string;
  kind: 'approval' | 'want_error' | 'web_failed' | 'needs_human';
  title: string;
  detail?: string;
  want_id?: string;
  /** The page whose tab to bring forward; absent means the GUI itself. */
  url?: string;
  at: number;
}
