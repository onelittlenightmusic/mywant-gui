import { useWords } from '@/lib/i18n';
import { cardWords } from '../cards.i18n';
import React, { useEffect, useState } from 'react';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';
import { apiClient } from '@/api/client';
import { myDeviceId } from '@/hooks/useDeviceSession';
import { openPage } from '@/lib/openPage';
import { AlertCircle, Check, KeyRound } from 'lucide-react';

/**
 * Gmail (the engine's gmail type: its API, the server's one Google token) —
 * as a scoreboard is read: the unread count large, so how the inbox stands is
 * seen at a glance; the newest mail's sender and subject beside it, the other
 * senders below. Piled up (20 or more), the count turns; nothing unread, it
 * is quiet. Expanded: one row a mail — 開く (Gmail in the browser, through
 * the extension, as a web want opens), 既読, メモ — and 全部既読にする, each
 * the type's own capability (POST /wants/{id}/capabilities/{name}/run).
 *
 * Its tile is not this card: a post box, the type's form-style (mailbox,
 * drawn by guiex's forms/surfaces/mailbox) — so the card is not put on it.
 */

interface Mail {
  no: number;
  id: string;
  sender: string;
  subject: string;
  date: string;
  url: string;
}

const PILED_UP = 20;
const AVATAR = ['#1a73e8', '#e37400', '#188038', '#c5221f', '#9334e6', '#00796b'];

function hue(s: string): string {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR[h % AVATAR.length];
}

const Avatar: React.FC<{ name: string; size?: number }> = ({ name, size = 26 }) => (
  <span
    aria-hidden="true"
    style={{
      width: size, height: size, flex: 'none', borderRadius: '50%', background: hue(name), color: '#fff',
      display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size * 0.46, border: '2px solid rgba(255,255,255,0.6)',
    }}
  >
    {[...(name || '?').trim()][0]}
  </span>
);

/** The post box on the tile: flag, letters and count by how many are unread. */
export const MailboxFace: React.FC<{ count: number }> = ({ count }) => {
  const up = count > 0;
  const piled = count >= PILED_UP;
  return (
    <svg viewBox="0 0 104 104" style={{ width: '100%', height: '100%' }} role="img" aria-label={`${count}`}>
      <rect x="44" y="70" width="14" height="30" rx="3" fill="#7a5a3a" />
      {piled && <rect x="30" y="22" width="30" height="20" rx="2" fill="#fbfaf6" stroke="#c9c2b2" transform="rotate(-16 45 32)" />}
      {piled && <rect x="44" y="20" width="30" height="20" rx="2" fill="#fbfaf6" stroke="#c9c2b2" transform="rotate(12 59 30)" />}
      {up && <rect x="36" y={piled ? 28 : 30} width="30" height="20" rx="2" fill="#fbfaf6" stroke="#c9c2b2" transform={`rotate(${piled ? -3 : -8} 51 40)`} />}
      <path d="M18 40 a24 24 0 0 1 24-24 h28 a24 24 0 0 1 24 24 v34 h-76z" fill="#2f6fd1" />
      <path d="M18 40 a24 24 0 0 1 24-24 h6 a24 24 0 0 0-22 24 v34 h-8z" fill="#1f4f9c" />
      <rect x="34" y="44" width="40" height="5" rx="2.5" fill="#1f4f9c" />
      {up && <rect x="38" y="40" width="26" height="8" rx="1" fill="#fbfaf6" />}
      {up ? (
        <>
          <rect x="88" y="8" width="4" height="40" fill="#9aa3ad" />
          <path d="M92 8 h14 l-4 6 l4 6 h-14z" fill="#e8453c" />
        </>
      ) : (
        <>
          <rect x="88" y="34" width="4" height="30" fill="#9aa3ad" />
          <rect x="88" y="58" width="16" height="9" rx="2" fill="#9aa3ad" />
        </>
      )}
      {up && (
        <>
          <circle cx="24" cy="20" r={piled ? 13 : 11} fill={piled ? '#f2a83b' : '#d93025'} />
          <text x="24" y="24.5" textAnchor="middle" fill={piled ? '#3b2300' : '#fff'} style={{ font: '800 12px system-ui, sans-serif' }}>
            {count > 999 ? '999+' : count}
          </text>
        </>
      )}
    </svg>
  );
};

/** Gmail in this browser, through the extension (as a web want opens). */
async function openInBrowser(url: string): Promise<void> {
  await fetch('/api/v1/web-wants/open', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, device: myDeviceId }),
  }).catch(() => undefined);
}

const GmailContentSection: React.FC<WantCardPluginProps> = ({ want, isExpanded }) => {
  const tr = useWords(cardWords);
  const [busy, setBusy] = useState('');
  const cur = (want.state?.current ?? {}) as Record<string, unknown>;
  const id = want.metadata?.id || want.id || '';
  const count = typeof cur.count === 'number' ? cur.count : 0;
  const mails = (Array.isArray(cur.emails) ? cur.emails : []) as Mail[];
  const checkedAt = typeof cur.checked_at === 'string' ? cur.checked_at : '';
  const status = typeof cur.gmail_status === 'string' ? cur.gmail_status : '';
  const authUrl = typeof cur.auth_url === 'string' ? cur.auth_url : '';
  const piled = count >= PILED_UP;


  // What a press did (「…を既読にしました」) or why it was not done (Google's
  // consent wanted, which mail it was), laid over the mail it was pressed on
  // (key: its id; 'all' for 全部既読, shown by that button) — a press that
  // seemed to do nothing was the trouble. The mail itself goes when the want
  // looks again, a few seconds on, its word with it.
  const [note, setNote] = useState<{ key: string; text: string; bad: boolean } | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), note.bad ? 12000 : 6000);
    return () => window.clearTimeout(t);
  }, [note]);
  const run = async (name: string, question = '', key = 'all') => {
    if (busy) return;
    setBusy(name + question);
    try {
      const said = await apiClient.runWantCapability(id, name, question);
      setNote(said ? { key, text: said, bad: false } : null);
    } catch (e) {
      const data = (e as { response?: { data?: { details?: string; message?: string } } }).response?.data;
      setNote({ key, text: data?.details || data?.message || String((e as Error)?.message ?? e), bad: true });
    }
    setBusy('');
  };
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); e.preventDefault(); fn(); };
  const checked = checkedAt ? new Date(checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  if (status === 'waiting_auth') {
    // Google's consent screen, opened from the press — sent back to this
    // board (its own origin), and the want told so, for the code to be
    // exchanged with the same redirect (as the backup card does). The scopes
    // are the server's (its auth_url): every Google type at once.
    const authorize = () => {
      if (!authUrl || !id) return;
      const u = new URL(authUrl);
      u.searchParams.set('prompt', 'consent');
      u.searchParams.set('include_granted_scopes', 'true');
      openPage(u.toString(), id);
    };
    return (
      <WantCardLayout centerContent content={
        <div style={{ padding: '0.6em 0.9em', display: 'flex', gap: '0.9em', alignItems: 'center', justifyContent: 'center', fontSize: '0.85em' }}>
          <div style={{ width: '4.2em', height: '4.2em', flex: 'none' }}><MailboxFace count={0} /></div>
          <div style={{ display: 'grid', gap: '0.5em', justifyItems: 'start' }}>
          <span>{tr.gmailWaitingAuth}</span>
          <button
            type="button"
            data-inner-focus
            data-inner-focus-default
            disabled={!authUrl}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => { e.stopPropagation(); authorize(); }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4em', font: 'inherit', fontWeight: 700, color: '#fff', background: authUrl ? '#0284c7' : '#9ca3af', border: 'none', borderRadius: 10, padding: '0.5em 1.1em', cursor: authUrl ? 'pointer' : 'not-allowed' }}
          >
            <KeyRound style={{ width: '1em', height: '1em' }} />
            {tr.allowGmail}
          </button>
          </div>
        </div>
      } />
    );
  }

  const first = mails[0];
  const others = [...new Set(mails.slice(1).map(m => m.sender))];
  const big = (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3em', flex: 'none' }}>
      <b style={{ fontSize: '3.2em', fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: count === 0 ? '#6b7682' : piled ? '#8a2a12' : undefined }}>{count}</b>
      <span style={{ fontSize: '0.8em', opacity: 0.7 }}>{tr.unread}</span>
    </div>
  );

  const glance = (
    <div style={{ position: 'relative', padding: '0.5em 0.9em', display: 'flex', alignItems: 'center', gap: '0.9em', minHeight: '5.5em' }}>
      {checked && <span style={{ position: 'absolute', top: '0.3em', right: '0.8em', fontSize: '0.75em', fontWeight: 700, opacity: 0.55 }}>{checked}</span>}
      {big}
      <div style={{ minWidth: 0, display: 'grid', gap: '0.25em' }}>
        {first ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4em', minWidth: 0 }}>
              <Avatar name={first.sender} />
              <span style={{ fontWeight: 800, fontSize: '0.92em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{first.sender}</span>
            </div>
            <div style={{ fontSize: '0.8em', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{first.subject}</div>
            {others.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {others.slice(0, 3).map((s, i) => <span key={s} style={{ marginLeft: i ? -6 : 0 }}><Avatar name={s} size={20} /></span>)}
                {others.length > 3 && <span style={{ fontSize: '0.72em', opacity: 0.7, marginLeft: '0.4em' }}>{tr.othersCount(others.length - 3)}</span>}
              </div>
            )}
          </>
        ) : (
          <span style={{ fontSize: '0.85em', opacity: 0.7 }}>{tr.inboxEmpty}</span>
        )}
      </div>
    </div>
  );

  if (!isExpanded) return <WantCardLayout content={glance} />;

  const btn: React.CSSProperties = { font: 'inherit', fontSize: '0.75em', fontWeight: 600, border: 'none', borderRadius: 999, padding: '0.25em 0.7em', cursor: 'pointer', background: '#fff', color: '#1f2a33' };
  return (
    <WantCardLayout content={
      <div style={{ height: '100%', boxSizing: 'border-box', display: 'grid', alignContent: 'start', gap: '0.4em', padding: '0.5em 0.7em', overflowY: 'auto', overscrollBehavior: 'contain' }} onMouseDown={e => e.stopPropagation()}>
        {glance}
        {mails.map(m => (
          <div key={m.id} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '26px minmax(0,1fr) auto', gap: '0.6em', alignItems: 'center', background: 'rgba(255,255,255,0.55)', borderRadius: 10, padding: '0.45em 0.6em', color: '#1f2a33' }}>
            <Avatar name={m.sender} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.8em' }}>{m.sender} <span style={{ fontWeight: 400, opacity: 0.6, fontVariantNumeric: 'tabular-nums' }}>{m.date}</span></div>
              <div style={{ fontSize: '0.8em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.subject}</div>
            </div>
            <div style={{ display: 'flex', gap: '0.3em' }}>
              <button type="button" style={btn} onClick={stop(() => void openInBrowser(m.url))}>{tr.openMail}</button>
              <button type="button" style={{ ...btn, opacity: busy && busy !== 'mark_read' + m.no ? 0.5 : 1 }} disabled={!!busy} onClick={stop(() => void run('mark_read', String(m.no), m.id))}>{busy === 'mark_read' + m.no ? '…' : tr.markRead}</button>
              <button type="button" style={btn} disabled={!!busy} onClick={stop(() => void run('memo', String(m.no), m.id))}>{tr.memo}</button>
            </div>
            {note?.key === m.id && noteOver(note)}
          </div>
        ))}
        {count > 0 && (
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end', minHeight: '2em' }}>
            {note?.key === 'all' && noteOver(note)}
            <button type="button" style={{ ...btn, background: '#1f2a33', color: '#fff' }} disabled={!!busy} onClick={stop(() => void run('mark_all_read'))}>{tr.markAllRead}</button>
          </div>
        )}
      </div>
    } />
  );
};

/** A press's word, over the row it was pressed on. */
function noteOver(note: { text: string; bad: boolean }) {
  return (
    <div role="status" style={{ position: 'absolute', inset: 0, zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
      gap: '0.4em', borderRadius: 10, padding: '0.3em 0.8em', fontSize: '0.8em', fontWeight: 700, textAlign: 'center', lineHeight: 1.35,
      background: note.bad ? 'rgba(253,226,221,0.96)' : 'rgba(220,243,227,0.96)', color: note.bad ? '#8a2a12' : '#14532d' }}>
      {note.bad ? <AlertCircle style={{ width: '1.1em', height: '1.1em', flex: 'none' }} /> : <Check style={{ width: '1.1em', height: '1.1em', flex: 'none' }} />}
      <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{note.text}</span>
    </div>
  );
}

registerWantCardPlugin({
  types: ['gmail'],
  ContentSection: GmailContentSection,
  hideFinalResult: true,
  tileFace: false,
});
