/**
 * Changes owed to the server: the caller applies locally at once, this retries until it lands, and SSE corrects the
 * guess; only a refusal (by status code) is surfaced. A key names what is being set (`want:42:control`), so a newer
 * press replaces an older one; additions (a message) get their own key. One key runs in order, different keys at once.
 */

/** A change owed for one key. Only the newest is kept; see KEYS above. */
interface Job {
  run: () => Promise<unknown>;
  /** For the console and for whatever shows the user a failure. */
  label: string;
  /**
   * Called if this change is given up on — refused outright, or a conflict
   * that would not settle. For a caller holding a local claim that the write
   * was going to justify: the claim has to go, or the screen keeps showing
   * something nobody will ever agree with. Not called on success, and not on
   * a change superseded by a newer one for the same key, which is not a
   * failure — the newer one carries the claim now.
   */
  onGaveUp?: () => void;
}

const owed = new Map<string, Job>();
const running = new Set<string>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const attempts = new Map<string, number>();

type FailureHandler = (label: string, error: unknown) => void;
let onPermanentFailure: FailureHandler = (label, error) => {
  console.error(`${label} was refused by the server:`, error);
};

/** Where to report a change the server refused outright. */
export function setOutboxFailureHandler(handler: FailureHandler): void {
  onPermanentFailure = handler;
}

const listeners = new Set<(count: number) => void>();

/** Watch how much is still owed, for an "unsaved" mark. Returns an unsubscribe. */
export function subscribeOutbox(fn: (count: number) => void): () => void {
  listeners.add(fn);
  fn(pendingCount());
  return () => { listeners.delete(fn); };
}

/** How many keys are still owed, counting one in flight. */
export function pendingCount(): number {
  const keys = new Set([...owed.keys(), ...running]);
  return keys.size;
}

/**
 * Whether one particular change has yet to land.
 *
 * For the control that made it to say so — a note that says it is not saved
 * yet rather than a note that says nothing. Note that a change in flight is
 * still owed: it is owed until the server has it.
 */
export function isOwed(key: string): boolean {
  return owed.has(key) || running.has(key);
}

function announce(): void {
  const n = pendingCount();
  for (const fn of listeners) fn(n);
}

/**
 * Whether trying again could ever work: a 4xx is a no, except "not now" — a timeout, a rate limit and the two
 * conflicts; 5xx and no connection or answer are retried. The code sits on axios's `response` or on the error itself.
 */
const RETRYABLE_4XX = new Set([408, 409, 412, 429]);

/**
 * A conflict is retried a few times only (forever would be a write war between tabs); an outage forever.
 */
const CONFLICT_ATTEMPTS = 3;

function statusOf(error: unknown): number | undefined {
  // Two shapes, because two layers throw: axios puts the code on `response`,
  // and the hand-written calls put it on the error itself.
  const e = error as { response?: { status?: number }; status?: number } | undefined;
  return e?.response?.status ?? e?.status;
}

function worthRetrying(error: unknown, attemptsSoFar: number): boolean {
  const status = statusOf(error);
  if (typeof status !== 'number') return true; // never reached the server
  if (status === 409 || status === 412) return attemptsSoFar < CONFLICT_ATTEMPTS;
  if (RETRYABLE_4XX.has(status)) return true;
  return status < 400 || status >= 500;
}

/**
 * How long to wait before trying again.
 *
 * Backs off, and caps the wait so a change made offline lands when the network
 * returns rather than half a minute later. A conflict starts far shorter: the
 * server is plainly up and answering, and what the retry needs — the version it
 * lost to — the caller has already taken from the failure.
 */
function waitFor(attempt: number, status: number | undefined): number {
  if (status === 409 || status === 412) return 60 * attempt;
  return Math.min(30_000, 500 * 2 ** attempt);
}

async function pump(key: string): Promise<void> {
  if (running.has(key)) return;
  const job = owed.get(key);
  if (!job) return;
  owed.delete(key);
  running.add(key);
  try {
    await job.run();
    attempts.delete(key);
    running.delete(key);
  } catch (error) {
    running.delete(key);
    if (!worthRetrying(error, attempts.get(key) ?? 0)) {
      attempts.delete(key);
      // A conflict that has run out of goes is not a refusal to report: the
      // change was understood, it simply lost a race, and the next read puts
      // the two sides back in agreement without anybody being told off.
      const status = statusOf(error);
      if (status === 409 || status === 412) {
        console.debug(`${job.label} kept conflicting; leaving it to the next read`);
      } else {
        onPermanentFailure(job.label, error);
      }
      job.onGaveUp?.();
      announce();
      void pump(key);
      return;
    }
    // Put it back — unless the user has since asked for something else on the
    // same key, in which case that is what they want and this is stale.
    if (!owed.has(key)) owed.set(key, job);
    const attempt = (attempts.get(key) ?? 0) + 1;
    attempts.set(key, attempt);
    const status = statusOf(error);
    if (status === 409 || status === 412) {
      console.debug(`${job.label} crossed with another write; trying again`);
    } else {
      console.warn(`${job.label} did not reach the server (retrying):`, error);
    }
    const timer = timers.get(key);
    if (timer) clearTimeout(timer);
    timers.set(key, setTimeout(() => { timers.delete(key); void pump(key); }, waitFor(attempt, status)));
    announce();
    return;
  }
  announce();
  void pump(key);
}

/**
 * Owe the server a change, and stop thinking about it.
 *
 * Returns nothing on purpose. There is no outcome to await: the change has
 * already happened as far as the person who made it is concerned, and what
 * comes back from the server arrives through the same channel as everyone
 * else's changes do.
 */
export function send(
  key: string,
  label: string,
  run: () => Promise<unknown>,
  onGaveUp?: () => void,
): void {
  owed.set(key, { run, label, onGaveUp });
  announce();
  void pump(key);
}

/**
 * Try everything owed right now, whatever its backoff said.
 *
 * For the moment the connection comes back: waiting out a 30-second timer that
 * was set while the network was down is the one case where the backoff is
 * plainly wrong.
 */
export function flushOutbox(): void {
  for (const [key, timer] of timers) { clearTimeout(timer); timers.delete(key); }
  attempts.clear();
  for (const key of [...owed.keys()]) void pump(key);
}

/** Forget everything owed — for a fresh page or a change of world. */
export function resetOutbox(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  owed.clear();
  attempts.clear();
  announce();
}
