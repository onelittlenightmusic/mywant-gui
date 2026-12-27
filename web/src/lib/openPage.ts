import { writeWantState } from '@/api/wantState';

/** The server's OAuth callback (handlers_oauth.go), wherever the board is served. */
const CALLBACK = '/api/v1/oauth/callback';

/**
 * Opens a page a want asked the person to go to (a question's choice with
 * `open`, a card's button). Google's consent screen comes back to this board's
 * own callback — its origin, not the server's localhost, so a phone or another
 * host gets back too — and the want is told that redirect, for the code to be
 * exchanged with the same one.
 */
export function openPage(url: string, wantId?: string): void {
  let u: URL;
  try { u = new URL(url); } catch { return; }
  const back = u.searchParams.get('redirect_uri');
  if (back?.endsWith(CALLBACK)) {
    const redirect = window.location.origin + CALLBACK;
    u.searchParams.set('redirect_uri', redirect);
    if (wantId) writeWantState(wantId, { oauth_redirect_uri: redirect });
  }
  window.open(u.toString(), '_blank', 'noopener,noreferrer');
}
