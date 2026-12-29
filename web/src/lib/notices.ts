/*
 * What the devices show (engine notice_slots.go's "notice" event): one
 * notification a slot — what a character last said, the robot's question,
 * what this page's character heard on the wants it stood on or carries —
 * shown under the slot's name, so a new one replaces the last instead of
 * piling up. In the app (its iOS / Mac notification, handed over), or in a
 * browser (the Notification API). Nothing to sign up to: a device asks
 * nothing but the permission.
 */
import { apiClient } from '@/api/client';
import { subscribeSSE } from '@/api/sseClient';
import { nativeHost, postToHost } from '@/lib/nativeHost';
import { myDeviceId } from '@/hooks/useDeviceSession';
import { useNotificationStore } from '@/stores/notificationStore';

export interface WantNotice {
  /** The same for the same answer: shown once however many pages are open. */
  id: string;
  /** Devices that do not show notices (Devices' bell, off). */
  off?: string[];
  wantId: string;
  title: string;
  body: string;
  /** A character's notice (engine character_timings.go): who it is from,
   *  and how they look — what its picture is drawn as. */
  character?: string;
  avatar?: string;
  color?: string;
  /** Why it was said and what about — an offer to whoever stays on a want
   *  (reason visitor-offer: offer, offer_kind, character), which the app
   *  answers with はい / いいえ. */
  labels?: Record<string, string>;
  /** The notification it is shown as: the same slot replaces the last. */
  slot?: string;
  /** Whose heard slot it is — only that character's devices show it. */
  for?: string;
  /** What the slot holds, newest first (body, joined). */
  lines?: string[];
  /** A question's id and the choices the notification can answer with
   *  (POST /api/v1/asks/answer). */
  ask?: string;
  choices?: string[];
  /** Shown without a sound: what was done, a slot's words only rewritten. */
  quiet?: boolean;
}

/** This page's character: whose heard notices it shows. */
function myCharacterId(): string {
  try { return localStorage.getItem('mywant_my_character_id') || ''; } catch { return ''; }
}

let started = false;

/** Listen for notices, once per page. */
export function startNotices(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  subscribeSSE<WantNotice>('notice', notice => {
    if (!notice?.id) return;
    // This device's notices are turned off (the Devices page).
    if (notice.off?.includes(myDeviceId)) return;
    // What another character heard: theirs to show.
    if (notice.for && notice.for !== myCharacterId()) return;
    if (nativeHost) {
      // The app shows it — once, though each of its tabs hands it over.
      postToHost({ type: 'notice', ...notice });
      return;
    }
    // The browser extension shows it itself (its own notification, even with
    // no page open): not a second time here.
    if (extensionShowsNotices()) return;
    showInBrowser(notice);
  });
  // Read somewhere — the board, a device's notification — gone everywhere:
  // the board's "♪" (the unread counts again), the app's notification.
  subscribeSSE<{ wantId?: string; ids?: string[]; slots?: string[] }>('notice_read', read => {
    if (!read?.ids?.length && !read?.slots?.length) return;
    void useNotificationStore.getState().fetch();
    if (nativeHost) postToHost({ type: 'notice_read', ids: read.ids ?? [], slots: read.slots });
    // This browser's own, shown with no extension: closed too.
    for (const key of [...(read.ids ?? []), ...(read.slots ?? [])]) { shownHere.get(key)?.close(); shownHere.delete(key); }
  });
  if (!nativeHost && !extensionShowsNotices()) askOnFirstTouch();
}

/** The MyWant browser extension is here (it marks the page). */
function extensionShowsNotices(): boolean {
  return document.documentElement.dataset.mywantExtension === 'true';
}

/** The notifications this page showed itself, by slot (else notice id) — closed when read anywhere. */
const shownHere = new Map<string, Notification>();

function showInBrowser(notice: WantNotice): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  // The tag is the slot: a second tab's is the same notification, and the
  // slot's next words replace it — with a sound again unless quiet.
  const key = notice.slot || notice.id;
  const icon = notice.character ? characterIcon(notice.avatar, notice.color) : undefined;
  const n = new Notification(notice.title, {
    body: notice.body, tag: key, silent: !!notice.quiet,
    ...({ renotify: !notice.quiet } as NotificationOptions), ...(icon ? { icon } : {}),
  });
  shownHere.set(key, n); // the one before it under the tag is replaced, not closed here
  n.onshow = () => void apiClient.noticesShown('device', { ids: [notice.id] }).catch(() => undefined);
  n.onclose = () => { if (shownHere.get(key) === n) shownHere.delete(key); };
  n.onclick = () => {
    window.focus();
    window.location.assign(`/w/${encodeURIComponent(notice.wantId)}`);
    n.close();
  };
}

/** A browser asks for the permission only from a press: the first one. */
function askOnFirstTouch(): void {
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  const ask = () => {
    window.removeEventListener('pointerdown', ask, true);
    void Notification.requestPermission().catch(() => undefined);
  };
  window.addEventListener('pointerdown', ask, true);
}

/** A character's emoji on a disc of their colour, as a data: URL — a
 *  character's notice's picture. Undefined where a canvas cannot be had. */
function characterIcon(avatar?: string, color?: string): string | undefined {
  if (!avatar) return undefined;
  try {
    const size = 192;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d');
    if (!g) return undefined;
    g.fillStyle = color || '#8b5cf6';
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - size * 0.07, 0, Math.PI * 2);
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.round(size * 0.6)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    g.fillText(avatar, size / 2, size / 2 + size * 0.04);
    return canvas.toDataURL('image/png');
  } catch {
    return undefined;
  }
}
