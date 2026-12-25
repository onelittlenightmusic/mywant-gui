import { useWantStore } from '@/stores/wantStore';
import { canSpeak, hostSpeak } from '@/lib/nativeHost';
import type { CCResponse } from '@/components/common/ChatThread';
import { ROBOT_CHARACTER_ID } from '@/types/character';

/**
 * The robot's answer to a question asked here, said aloud — in a browser by
 * the page's voice, framed by an app by the app's (hostSpeak).
 *
 * Asking the robot from this page (expectRobotAnswer, from robotAsk and the
 * board's say box) marks where its chat stood; the first line it writes after
 * that — words, not a processing line — is said, once. Only what was asked
 * here: the robot answering someone else, or speaking up on its own, is not
 * read out in this room. Given up after ANSWER_WAIT_MS.
 */
const ANSWER_WAIT_MS = 120_000;

let awaiting: { since: number; count: number; at: number } | null = null;
let watching = false;

function robotResponses(): CCResponse[] {
  const robot = useWantStore.getState().wants.find(w => (w.metadata?.id || w.id) === ROBOT_CHARACTER_ID);
  const current = robot?.state?.current as Record<string, unknown> | undefined;
  return (current?.cc_responses as CCResponse[] | undefined) ?? [];
}

function newest(list: CCResponse[]): number {
  return list.reduce((m, r) => Math.max(m, r.seq ?? 0), 0);
}

/** A question was put to the robot from here: its next answer is read out. */
export function expectRobotAnswer(): void {
  if (!canSpeak()) return;
  const list = robotResponses();
  awaiting = { since: newest(list), count: list.length, at: Date.now() };
  if (watching) return;
  watching = true;
  useWantStore.subscribe(() => {
    if (!awaiting) return;
    if (Date.now() - awaiting.at > ANSWER_WAIT_MS) { awaiting = null; return; }
    const list = robotResponses();
    const fresh = list.filter((r, i) => (r.seq !== undefined && awaiting!.since > 0 ? r.seq > awaiting!.since : i >= awaiting!.count));
    const answer = fresh.find(r => r.subtype !== 'trace' && (r.text ?? '').trim());
    if (!answer) return;
    awaiting = null;
    hostSpeak(answer.text.trim(), { voice: ROBOT_CHARACTER_ID });
  });
}
