import { useWords } from '@/lib/i18n';
import { cardWords } from '../cards.i18n';
import React from 'react';
import { CalendarCheck, CalendarX, ExternalLink } from 'lucide-react';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';
import { CardFrame, CardFrameBadge, CardFrameTitle, CardFrameLine, CardFrameNote } from '../../CardFrame';

/**
 * Whether there is a booking, and if so where and when — the two questions this
 * want exists to answer, and nothing else.
 *
 * The eyecatch carries the answer at a glance from across the room; the store
 * and time are read, not skimmed, so they take the frame's title scale.
 */

/**
 * "北新宿店/両打席予約(Room02)" → "Room2".
 *
 * The bay is the part of next_room worth seeing beside the store — the rest
 * repeats the store name and the booking type, which the card already implies.
 * The leading zero goes: it is how the site writes it, not how anyone says it.
 */
function roomLabel(raw: string): string {
  const m = /Room\s*0*(\d+)/i.exec(raw);
  return m ? `Room${m[1]}` : '';
}

/**
 * Where the store name leads: `next_url` (the site's "<店名> 打席予約ページ" link, read by main.py), else the type's
 * `reservation-urls` label (store → URL), read from metadata so every page of the deck has it.
 */
const RESERVATION_URLS_LABEL = 'reservation-urls';

function reservationUrl(
  storeUrl: unknown,
  store: string,
  labels: Record<string, string> | undefined,
): string | undefined {
  if (typeof storeUrl === 'string' && storeUrl) return storeUrl;
  const raw = labels?.[RESERVATION_URLS_LABEL];
  if (!raw || !store) return undefined;
  try {
    const map = JSON.parse(raw) as Record<string, string>;
    const hit = map[store];
    return typeof hit === 'string' && hit ? hit : undefined;
  } catch {
    // A malformed map is a want type's typo, not something a card should
    // break on: the name simply is not a link.
    return undefined;
  }
}

/** "2026-08-08 12:00" → "8/8 12:00". The year is noise on a card this size. */
function shortWhen(raw: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(raw.trim());
  if (!m) return raw;
  return `${Number(m[2])}/${Number(m[3])} ${m[4]}`;
}

const SmartgolfCheckReservedContent: React.FC<WantCardPluginProps> = ({ want }) => {
  const tr = useWords(cardWords);
  const cur = want.state?.current ?? {};
  // The answer itself — the reservation. A past page read from the
  // reservations list (the engine's history-from) has only this: none of a
  // check's fields, so it is drawn from the reservation rather than as 予約なし.
  const answer = (want.state?.final_result ?? {}) as Record<string, unknown>;
  const fromAnswer = cur.is_reserved == null && typeof answer.datetime === 'string' && answer.datetime !== '';

  const reserved = cur.is_reserved === true || fromAnswer;
  const store = String(cur.next_store ?? (fromAnswer ? answer.store ?? '' : ''));
  const when = String(cur.next_datetime ?? (fromAnswer ? answer.datetime ?? '' : ''));
  const room = roomLabel(String(cur.next_room ?? (fromAnswer ? answer.room ?? '' : '')));
  const url = reservationUrl(cur.next_url, store, want.metadata?.labels);

  /**
   * The store name opens the booking in a new tab, and the click stops there (the card would open the panel).
   */
  const openReservation = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  const storeName = url ? (
    <button
      type="button"
      onClick={openReservation}
      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
      title={tr.openReservations}
      className="group inline-flex items-baseline gap-1 min-w-0 text-left
                 underline decoration-dotted decoration-current/40 underline-offset-[3px]
                 hover:decoration-solid hover:decoration-current"
    >
      <CardFrameTitle>{store || '—'}</CardFrameTitle>
      <ExternalLink className="w-[0.7em] h-[0.7em] shrink-0 self-center opacity-40 group-hover:opacity-80" />
    </button>
  ) : (
    <CardFrameTitle>{store || '—'}</CardFrameTitle>
  );

  const content = (
    <CardFrame
      eyecatch={
        <CardFrameBadge
          color={reserved ? '#10b981' : '#9ca3af'}
          filled={reserved}
          icon={reserved
            ? <CalendarCheck className="w-[1.8em] h-[1.8em]" strokeWidth={2.5} />
            : <CalendarX className="w-[1.8em] h-[1.8em]" strokeWidth={2.5} />}
          caption={reserved ? tr.reserved : tr.notReserved}
        />
      }
    >
      {reserved ? (
        <>
          <span className="flex items-baseline gap-1.5 min-w-0">
            {storeName}
            {room && (
              <span className="shrink-0 px-1.5 py-0.5 rounded text-[0.7em] font-bold
                               bg-emerald-100 text-emerald-700
                               dark:bg-emerald-900/50 dark:text-emerald-300">
                {room}
              </span>
            )}
          </span>
          <CardFrameLine>{when ? shortWhen(when) : '—'}</CardFrameLine>
        </>
      ) : (
        <CardFrameNote>{tr.noUpcoming}</CardFrameNote>
      )}
    </CardFrame>
  );

  return <WantCardLayout content={content} />;
};

registerWantCardPlugin({
  types: ['smartgolf_check_reserved'],
  ContentSection: SmartgolfCheckReservedContent,
  hideFinalResult: true,
});
