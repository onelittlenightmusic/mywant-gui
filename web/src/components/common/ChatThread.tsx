import { useWords } from '@/lib/i18n';
import { commonWords } from './common.i18n';
/**
 * The conversation with the agent behind a want, wherever it is shown.
 *
 * There were two of these. The Chat tab rendered the whole thread as bubbles;
 * the want card rendered the last reply alone, in a grey box, with what you
 * said reduced to a "You:" caption above it. Same conversation, same fields,
 * two different things to read — and the card's version quietly lost the shape
 * of the exchange, which on a board of cards is most of what you are looking
 * for.
 *
 * So the thread lives here and both show it. `compact` is the only difference:
 * a card is small, so it tightens the spacing and drops the timestamps. What a
 * message looks like, how a reply is parsed, where the working log sits — all
 * of that is decided once.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, Copy, Check, Sparkles, Wrench, Activity, ThumbsUp, X, RotateCcw } from 'lucide-react';
import { useWantStore } from '@/stores/wantStore';
import { Want } from '@/types/want';
import { formatRelativeTime, classNames } from '@/utils/helpers';
import { MarkdownContent, looksLikeMarkdown } from '@/components/common/MarkdownContent';
import { ChatWantCard, type ChatCardRef } from '@/components/common/ChatWantCard';
import { ChatEmbeddedWantCard } from '@/components/common/ChatEmbeddedWantCard';
import { ChoiceTiles } from '@/components/common/ChoiceTiles';
import { AskPicker, askFromChoices, type AskQuestion } from '@/components/common/AskPicker';
import { SpeechFrame } from '@/components/common/SpeechFrame';
import { MindAsk } from '@/components/common/MindAsk';
import { CharacterFace } from '@/components/characters/CharacterFace';
import { useCharacterStore } from '@/stores/characterStore';

export interface CCMessage {
  sender: string;
  text: string;
  /** The character who typed it, when the GUI said so. */
  character?: string;
  timestamp?: string;
  /** Where the line falls in the conversation the two lists make (the
   *  engine's chat_seq.go) — see conversationOf. */
  seq?: number;
}

export interface CCResponse {
  text: string;
  timestamp?: string;
  /** As CCMessage.seq. */
  seq?: number;
  subtype?: string;
  /**
   * Set when the reply is an answer about a picture: the picture want it read,
   * and which of that picture's remembered answers this is — see
   * recordFMAnswerAbout in agent_fm.go.
   */
  picture_id?: string;
  picture_name?: string;
  answer_id?: string;
  /** The wants the reply is about (the robot's tools went to them), shown
   *  under it as small cards — see ChatWantCard and the engine's fmTurnCards. */
  cards?: ChatCardRef[];
  /** The reply asks something, answered with these (はい / いいえ) — offered
   *  beside the input until something is said (replyChoices, ReplyChoices). */
  choices?: string[];
  /** The reply puts a want's question to the person (the engine's asks.go):
   *  drawn as its picker (AskPicker), the same as the robot's bubble. */
  question?: AskQuestion;
}

/** Which picture answer a reply is, so it can be marked right or wrong. */
interface AnswerRef { pictureId: string; answerId: string }

/** One line of the agent's working log — see cc_activity in coding.yaml. */
export interface CCActivity {
  kind: 'note' | 'tool' | 'phase' | 'error';
  text: string;
  timestamp: string;
  /** The full call behind the summary — the command a Bash line actually ran. */
  detail?: string;
}

/** A message bubble or a working-log line, in the order they are shown. */
export type ChatItem =
  | { kind: 'message'; role: 'user' | 'assistant' | 'trace'; text: string; by?: string; timestamp?: string; about?: AnswerRef; cards?: ChatCardRef[]; question?: AskQuestion; choices?: string[] }
  | { kind: 'activity'; activity: CCActivity }
  | { kind: 'reset'; timestamp: string };

/**
 * One line of the agent's working log, rendered deliberately unlike a message
 * bubble: full-width, muted, and small, so the conversation still reads as the
 * conversation and the log reads as marginalia around it.
 */
export const ActivityLine: React.FC<{ activity: CCActivity; compact?: boolean }> = ({ activity, compact }) => {
  const { kind, text, detail } = activity;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const Icon = kind === 'tool' ? Wrench
    : kind === 'error' ? AlertTriangle
    : kind === 'phase' ? Activity
    : Sparkles;

  const tone = kind === 'error'
    ? 'text-red-500 dark:text-red-400'
    : kind === 'tool'
    ? 'text-violet-600 dark:text-violet-400'
    : kind === 'phase'
    ? 'text-gray-400 dark:text-gray-500'
    : 'text-gray-500 dark:text-gray-400';

  // The summary line. A tool call with a recorded call behind it becomes a
  // button; everything else stays inert text, so nothing looks clickable
  // unless clicking it would actually reveal something.
  const summary = (
    <>
      <Icon className="h-3 w-3 mt-[3px] shrink-0" />
      {kind === 'tool' || kind === 'phase' ? (
        <span className="font-mono truncate">{text}</span>
      ) : (
        // Notes are prose the agent wrote, so they wrap and keep their breaks.
        <span className="whitespace-pre-wrap wrap-break-word italic">{text}</span>
      )}
    </>
  );

  const rowCls = classNames(
    'flex items-start gap-1.5 px-1 leading-relaxed',
    compact ? 'text-[10px]' : 'text-xs',
    tone,
  );

  if (!detail) {
    return <div className={rowCls}>{summary}</div>;
  }

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(detail).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
        className={classNames(rowCls, 'w-full text-left hover:opacity-80 transition-opacity')}
        aria-expanded={open}
        title={open ? 'Hide the call' : 'Show the call'}
      >
        {open
          ? <ChevronDown className="h-3 w-3 mt-[3px] shrink-0" />
          : <ChevronRight className="h-3 w-3 mt-[3px] shrink-0" />}
        {summary}
      </button>
      {open && (
        <div className="relative mt-1 ml-5 mr-1">
          <button
            onClick={handleCopy}
            className="absolute right-1.5 top-1.5 p-0.5 rounded-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-gray-100/80 dark:bg-gray-800/80"
            title="Copy"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
          <pre className="overflow-x-auto rounded-md bg-gray-100 dark:bg-gray-800/70 px-2.5 py-2 pr-8 text-[11px] leading-snug font-mono text-gray-700 dark:text-gray-300 whitespace-pre">
            {detail}
          </pre>
        </div>
      )}
    </div>
  );
};

/** What the want is holding, read the same way wherever the thread is shown. */
export function readChat(want: Want) {
  const current = want.state?.current as Record<string, unknown> | undefined;
  return {
    phase: current?.phase as string | undefined,
    messages: (current?.cc_messages as CCMessage[] | undefined) ?? [],
    responses: (current?.cc_responses as CCResponse[] | undefined) ?? [],
    /** What it did inside (the robot's cc_traces): processing lines, not words. */
    traces: (current?.cc_traces as CCResponse[] | undefined) ?? [],
    streamingText: (current?.cc_streaming_text as string | undefined) ?? '',
    activities: (current?.cc_activity as CCActivity[] | undefined) ?? [],
    sessionState: current?.current_session_state as string | undefined,
    sessionResets: (current?.cc_session_resets as string[] | undefined) ?? [],
  };
}

/** Whether the last answer puts a want's question (AskPicker answers it). */
export function lastResponseAsks(want: Want): boolean {
  const { responses } = readChat(want);
  const last = responses[responses.length - 1];
  // Plain choices beside choice tiles are the tiles' (ChoiceTiles), not a card's.
  return !!last?.question || (!!last?.choices?.length && !last.cards?.some(c => c.kind === 'choice'));
}

/**
 * The replies the last answer asks for — none once anything has been said
 * after it, or while the agent is working.
 */
export function replyChoices(want: Want): string[] {
  const { messages, responses } = readChat(want);
  const last = responses[responses.length - 1];
  if (!last?.choices?.length || isChatBusy(want)) return [];
  if (inSeq(messages, responses)) {
    // Ordered: the last line of the conversation is the one asking.
    const said = messages[messages.length - 1];
    return said && (said.seq ?? 0) > (last.seq ?? 0) ? [] : last.choices;
  }
  const said = messages[messages.length - 1];
  const at = (v?: string) => (v ? Date.parse(v) : NaN);
  if (messages.length > responses.length || at(said?.timestamp) > at(last.timestamp)) return [];
  return last.choices;
}

/** Whether a reply is being composed right now. */
export function isChatStreaming(want: Want): boolean {
  const { phase, streamingText } = readChat(want);
  return (phase === 'requesting' || phase === 'awaiting_response') && streamingText !== '';
}

/** Whether the agent is working on something, streaming or not. */
export function isChatBusy(want: Want): boolean {
  const { phase } = readChat(want);
  return phase === 'requesting' || phase === 'awaiting_response';
}

/** Every line carries its seq: the conversation can be read in order. */
function inSeq(messages: CCMessage[], responses: CCResponse[]): boolean {
  return [...messages, ...responses].every(m => typeof m.seq === 'number');
}

type ConversationLine = { role: 'user' | 'assistant' | 'trace'; text: string; by?: string; timestamp?: string; about?: AnswerRef; cards?: ChatCardRef[]; question?: AskQuestion; choices?: string[] };

/**
 * The messages and the replies as one conversation.
 *
 * In the order they were said (seq) when every line has one — a reply said
 * unasked (the robot's offer, its news) is not an answer to anything, and
 * paired by index it put every answer after it beside the wrong question.
 * Otherwise (a history from before seq) they pair up by index:
 * [you[0], it[0], you[1], it[1], …].
 */
function conversationOf(messages: CCMessage[], responses: CCResponse[], traces: CCResponse[] = [], self?: string): ConversationLine[] {
  // A character's chat: what the character itself said (its mind's answers,
  // sent in its name) is theirs, on the left; what was said to them, on the
  // right.
  const said = (msg: CCMessage): ConversationLine => {
    const own = !!self && msg.sender === self;
    return { role: own ? 'assistant' : 'user', text: msg.text, timestamp: msg.timestamp, by: own ? self : (self ? msg.character : undefined) };
  };
  const answered = (res: CCResponse): ConversationLine => ({
    role: 'assistant', text: res.text, timestamp: res.timestamp,
    about: res.picture_id && res.answer_id ? { pictureId: res.picture_id, answerId: res.answer_id } : undefined,
    cards: res.cards?.length ? res.cards : undefined,
    question: res.question,
    choices: res.choices?.length ? res.choices : undefined,
  });
  if (inSeq(messages, responses)) {
    return [
      ...messages.filter(m => m.text).map(m => ({ seq: m.seq ?? 0, order: 0, line: said(m) })),
      ...responses.filter(r => r.text).map(r => ({ seq: r.seq ?? 0, order: 1, line: answered(r) })),
      // Its processing lines where they fell (each has its seq).
      ...traces.filter(t => t.text).map(t => ({ seq: t.seq ?? 0, order: 2, line: { role: 'trace' as const, text: t.text, timestamp: t.timestamp } })),
    ].sort((a, b) => a.seq - b.seq || a.order - b.order).map(x => x.line);
  }
  const out: ConversationLine[] = [];
  const len = Math.max(messages.length, responses.length);
  for (let i = 0; i < len; i++) {
    if (messages[i]?.text) out.push(said(messages[i]));
    if (responses[i]?.text) out.push(answered(responses[i]));
  }
  return out;
}

/**
 * Interleave the messages, the replies and the working log.
 *
 * Messages and replies make one conversation (conversationOf). The log is slotted into the gaps by timestamp, and the messages keep the
 * order they already had and are never re-sorted — a bad timestamp can put a
 * status line in the wrong gap, but cannot scramble the conversation.
 */
export function buildChatItems(want: Want, showActivity: boolean): ChatItem[] {
  const { messages, responses, traces, activities: all } = readChat(want);
  const activities = showActivity ? all : [];

  const self = (want.spec?.params as Record<string, unknown> | undefined)?.character_id;
  const conversation = conversationOf(messages, responses, traces, typeof self === 'string' ? self : undefined);

  const items: ChatItem[] = [];
  const at = (v?: string) => (v ? Date.parse(v) : NaN);
  let a = 0;
  const emitActivitiesUpTo = (limit: number) => {
    while (a < activities.length) {
      const t = at(activities[a].timestamp);
      if (!Number.isNaN(limit) && !Number.isNaN(t) && t > limit) break;
      items.push({ kind: 'activity', activity: activities[a] });
      a++;
    }
  };
  for (const m of conversation) {
    const mt = at(m.timestamp);
    if (!Number.isNaN(mt)) emitActivitiesUpTo(mt);
    items.push({ kind: 'message', ...m });
  }
  while (a < activities.length) {
    items.push({ kind: 'activity', activity: activities[a] });
    a++;
  }
  return withSessionResets(items, readChat(want).sessionResets);
}

/**
 * Draw where the session was reset.
 *
 * The history outlives a reset on purpose — it is what was said — but a thread
 * that runs on unmarked past one reads as one conversation, and the answers
 * after it look as if they ignored everything above. So each reset is a break
 * in the thread, placed by time: before the first item that came after it.
 *
 * A reset older than everything left (the history is a short FIFO) has nothing
 * to divide and is dropped; one after everything is drawn last, which is what
 * pressing the button should show at once — the next message starts afresh.
 */
function withSessionResets(items: ChatItem[], resets: string[]): ChatItem[] {
  if (items.length === 0 || resets.length === 0) return items;
  const timeOf = (it: ChatItem) => Date.parse(
    it.kind === 'activity' ? it.activity.timestamp ?? '' : it.timestamp ?? '');
  const marks = resets.map(r => ({ r, t: Date.parse(r) }))
    .filter(m => !Number.isNaN(m.t))
    .sort((x, y) => x.t - y.t);
  const out: ChatItem[] = [];
  let m = 0;
  let seenAny = false;
  for (const it of items) {
    const t = timeOf(it);
    if (!Number.isNaN(t)) {
      while (m < marks.length && marks[m].t <= t) {
        if (seenAny) out.push({ kind: 'reset', timestamp: marks[m].r });
        m++;
      }
    }
    out.push(it);
    seenAny = true;
  }
  while (m < marks.length) out.push({ kind: 'reset', timestamp: marks[m++].r });
  return out;
}

/** Where the session was reset — a rule across the thread, not a message. */
const SessionResetLine: React.FC<{ timestamp: string; compact?: boolean }> = ({ timestamp, compact }) => (
  <div
    className={classNames(
      'flex items-center gap-2 text-gray-400 dark:text-gray-500',
      compact ? 'text-[0.7em] py-0.5' : 'text-xs py-1',
    )}
    title={new Date(timestamp).toLocaleString()}
  >
    <span className="flex-1 border-t-2 border-dashed border-current opacity-60" />
    <span className="flex items-center gap-1 whitespace-nowrap">
      <RotateCcw className="w-[1em] h-[1em]" />
      Session reset{!compact && ` · ${formatRelativeTime(timestamp)}`}
    </span>
    <span className="flex-1 border-t-2 border-dashed border-current opacity-60" />
  </div>
);

/**
 * 👍 / 違う under an answer about a picture.
 *
 * The verdict is kept on the picture, next to the answer it is about (the
 * picture's `answers`), not on the chat: what a picture was asked and whether
 * it was answered right belongs to the picture, and outlives the robot's
 * twenty-reply chat buffer. So the buttons read their state from the picture
 * and write it back there. Pressing the lit one again takes it back.
 */
const AnswerFeedback: React.FC<{ about: AnswerRef; compact?: boolean }> = ({ about, compact }) => {
  const tr = useWords(commonWords);
  const picture = useWantStore(s => s.wants.find(w => (w.metadata?.id || w.id) === about.pictureId));
  const answers = (picture?.state?.current as Record<string, unknown> | undefined)?.answers;
  const kept = Array.isArray(answers)
    ? (answers as Array<Record<string, unknown>>).find(a => a.id === about.answerId)
    : undefined;
  const serverValue = typeof kept?.feedback === 'string' ? kept.feedback : '';
  // Shown at once; the picture's own state catches up on its next tick.
  const [pending, setPending] = useState<string | null>(null);
  const value = pending ?? serverValue;
  React.useEffect(() => { setPending(null); }, [serverValue]);

  // The picture has gone, or has not recorded the answer yet: nothing to mark.
  if (!picture) return null;

  const send = (next: 'good' | 'wrong') => {
    const v = value === next ? '' : next;
    setPending(v);
    fetch(`/api/v1/webhooks/${about.pictureId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'feedback', id: about.answerId, value: v }),
    }).catch(err => {
      console.error('[AnswerFeedback] webhook failed:', err);
      setPending(null);
    });
  };

  const button = (kind: 'good' | 'wrong', label: string, Icon: typeof ThumbsUp, on: string) => (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); send(kind); }}
      onMouseDown={(e) => e.stopPropagation()}
      aria-pressed={value === kind}
      title={value === kind ? tr.undoOf(label) : label}
      className={classNames(
        'inline-flex items-center gap-0.5 rounded-full border transition-colors',
        compact ? 'px-1.5 py-0 text-[10px]' : 'px-2 py-0.5 text-xs',
        value === kind
          ? on
          : 'border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70',
      )}
    >
      <Icon className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      {label}
    </button>
  );

  return (
    <div className="flex items-center gap-1 mt-1">
      {button('good', tr.good, ThumbsUp, 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')}
      {button('wrong', tr.wrong, X, 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300')}
    </div>
  );
};

interface ChatThreadProps {
  want: Want;
  /** Card-sized: tighter spacing, smaller text, no timestamps. */
  compact?: boolean;
  /** Slot the agent's working log in among the messages. */
  showActivity?: boolean;
  /** Shown when nothing has been said yet. */
  empty?: React.ReactNode;
  className?: string;
  /** Say a reply, as if typed: a choice tile pressed (which want a request
   *  was, put side by side — ChoiceTiles) is its name said. */
  onChoose?: (said: string) => void;
}

export const ChatThread: React.FC<ChatThreadProps> = ({
  want, compact = false, showActivity = false, empty, className, onChoose,
}) => {
  // The replies the last answer waits for: its choice tiles are live only then.
  const waiting = replyChoices(want);
  const threadRef = useRef<HTMLDivElement>(null);
  const hasLandedRef = useRef(false);
  const { streamingText } = readChat(want);
  const streaming = isChatStreaming(want);
  const items = buildChatItems(want, showActivity);
  const isChoice = (c: ChatCardRef) => c.kind === 'choice';
  // Only the latest question's tiles can be pressed, and only while it waits.
  let lastChoiceAt = -1;
  items.forEach((it, i) => { if (it.kind === 'message' && it.cards?.some(isChoice)) lastChoiceAt = i; });
  // Only the latest question a want put through the robot can be answered,
  // and only while it waits.
  let lastAskAt = -1;
  // A reply's plain choices (はい / いいえ) are a question too, drawn alike —
  // those beside choice tiles are the tiles' own.
  const asks = (it: ChatItem) => it.kind === 'message' && (!!it.question || (!!it.choices?.length && !it.cards?.some(isChoice)));
  items.forEach((it, i) => { if (asks(it)) lastAskAt = i; });

  // Keep the newest message in view. The first run happens on mount, and a
  // reopened thread must already be at the bottom rather than travel there —
  // so that one lands instantly, before paint. Only updates that arrive while
  // the thread is on screen glide.
  useLayoutEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (hasLandedRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      hasLandedRef.current = true;
      el.scrollTop = el.scrollHeight;
    }
  }, [items.length, streamingText]);

  // In a character's chat each line carries the face of who said it: the
  // character on the left, whoever typed on the right.
  const characters = useCharacterStore(s => s.characters);
  const faceOf = (by?: string) => {
    const c = by ? characters.find(ch => ch.id === by) : undefined;
    if (!c) return null;
    return (
      <span
        title={c.name}
        className={classNames('shrink-0 inline-flex items-center justify-center rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800',
          compact ? 'h-5 w-5 text-xs' : 'h-7 w-7 text-base')}
      >
        <CharacterFace character={c} />
      </span>
    );
  };

  const bubble = (role: 'user' | 'assistant') => classNames(
    'rounded-lg wrap-break-word',
    compact ? 'max-w-[88%] px-2 py-1' : 'max-w-[80%] px-3 py-2 text-sm',
    role === 'user'
      ? 'bg-blue-600 text-white'
      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100',
  );

  return (
    <div
      ref={threadRef}
      className={classNames(
        'overflow-y-auto min-h-0',
        compact ? 'space-y-1.5' : 'space-y-3',
        className,
      )}
    >
      {items.length === 0 && !streaming ? empty : null}
      {items.map((entry, i) => entry.kind === 'activity' ? (
        <ActivityLine key={i} activity={entry.activity} compact={compact} />
      ) : entry.kind === 'reset' ? (
        <SessionResetLine key={i} timestamp={entry.timestamp} compact={compact} />
      ) : entry.role === 'trace' ? (
        // What was done inside, as it was logged — not something said.
        <div
          key={i}
          title={entry.timestamp ? formatRelativeTime(entry.timestamp) : undefined}
          className={classNames(
            'flex items-start gap-1.5 font-mono text-gray-400 dark:text-gray-500 border-l-2 border-gray-300 dark:border-gray-600 pl-2',
            compact ? 'text-[10px]' : 'text-[11px]',
          )}
        >
          <span aria-hidden>⚙</span>
          <span className="break-all">{entry.text}</span>
        </div>
      ) : (() => {
        // What the line says, and what comes with it (cards, a question).
        const words = entry.role === 'assistant' && looksLikeMarkdown(entry.text) ? (
          <MarkdownContent fontScale="text-[1em]">{entry.text}</MarkdownContent>
        ) : (
          <p className="whitespace-pre-wrap wrap-break-word">{entry.text}</p>
        );
        const speaker = entry.role === 'assistant' && entry.by ? characters.find(ch => ch.id === entry.by) : undefined;
        // Answered: the next thing I said, if it is one of the answers.
        const answer = (() => {
          const next = items.slice(i + 1).find(x => x.kind === 'message' && x.role === 'user');
          return next && next.kind === 'message' ? next.text.trim() : undefined;
        })();
        const extras = entry.role === 'assistant' ? (
          <>
            {entry.about && <AnswerFeedback about={entry.about} compact={compact} />}
            {entry.cards?.filter(c => !isChoice(c)).map(card => (
              // The browser's chat has room for the want's own card, live;
              // a compact thread (inside a card) keeps the small one.
              compact
                ? <ChatWantCard key={card.id} card={card} compact />
                : <ChatEmbeddedWantCard key={card.id} card={card} />
            ))}
            {entry.cards?.some(isChoice) && (
              <ChoiceTiles
                tiles={entry.cards.filter(isChoice)}
                compact={compact}
                onChoose={onChoose && i === lastChoiceAt && entry.cards.filter(isChoice).every(c => waiting.includes(c.name)) ? onChoose : undefined}
              />
            )}
            {(entry.question || (entry.choices?.length && !entry.cards?.some(isChoice))) && (() => {
              const ask = entry.question ?? askFromChoices(`chat-${i}`, entry.choices!);
              const live = !!onChoose && i === lastAskAt && waiting.length > 0;
              return (
                <AskPicker
                  ask={ask}
                  hideQuestion
                  compact={compact}
                  accent={speaker?.color}
                  answered={!live && answer && ask.choices?.some(c => c.label === answer) ? answer : undefined}
                  onChoose={live ? onChoose : undefined}
                />
              );
            })()}
          </>
        ) : null;
        const when = !compact && entry.timestamp ? (
          <p className={classNames('text-xs mt-1', entry.role === 'user' ? 'text-blue-200' : 'text-gray-400 dark:text-gray-500')}>
            {formatRelativeTime(entry.timestamp)}
          </p>
        ) : null;
        if (speaker) {
          // A character's line: framed as their words are on the board
          // (SpeechFrame) — their face and name in its column, their colour.
          return (
            <div key={i} className="flex justify-start">
              <SpeechFrame
                color={speaker.color}
                who={{ name: speaker.name, avatar: speaker.avatar, image: speaker.avatarImage, shape: speaker.shape,
                  // Right after their own line: who it is was just said.
                  continued: (() => { const prev = items[i - 1]; return !!prev && prev.kind === 'message' && prev.role === 'assistant' && prev.by === entry.by; })() }}
                scale={compact ? 0.8 : 1}
                className={classNames('overflow-hidden rounded-2xl border wrap-break-word', compact ? 'max-w-[94%]' : 'max-w-[88%] text-sm')}
                style={{ borderColor: `${speaker.color}66` }}
                below={<>{extras}{when}</>}
              >
                {words}
              </SpeechFrame>
            </div>
          );
        }
        return (
          <div key={i} className={classNames('flex items-end gap-1.5', entry.role === 'user' ? 'justify-end' : 'justify-start')}>
            {entry.role === 'assistant' && faceOf(entry.by)}
            <div className={bubble(entry.role)}>
              {words}
              {extras}
              {when}
            </div>
            {entry.role === 'user' && faceOf(entry.by)}
          </div>
        );
      })()
      )}
      {streaming && (
        <div className="flex justify-start">
          {/* Deliberately not markdown: a stream is re-rendered on every chunk
              with half-written syntax, which a parser turns into flickering
              garbage. Markdown kicks in once the reply is final. */}
          <div className={bubble('assistant')}>
            <p className="whitespace-pre-wrap wrap-break-word">{streamingText}<span className="animate-pulse">▊</span></p>
          </div>
        </div>
      )}
      {/* What its mind asks leave for, answered here (承認). */}
      <MindAsk want={want} compact={compact} />
    </div>
  );
};
