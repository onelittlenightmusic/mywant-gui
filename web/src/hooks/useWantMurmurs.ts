import React from 'react';
import { apiClient, type WantMurmur } from '@/api/client';

/** What a want said (speaker) or heard (hearer), newest first — its kept
 *  murmurs, read once as it is shown. */
export function useWantMurmurs(wantId: string | undefined, as: 'speaker' | 'hearer'): WantMurmur[] {
  const [items, setItems] = React.useState<WantMurmur[]>([]);
  React.useEffect(() => {
    if (!wantId) { setItems([]); return; }
    let live = true;
    apiClient.getWantMurmurs(wantId, as).then(m => { if (live) setItems(m); }).catch(() => {});
    return () => { live = false; };
  }, [wantId, as]);
  return items;
}

/** A murmur's moment, as a clock reads it (today) or a date. */
export function murmurTime(at?: string): string {
  const d = new Date(at ?? '');
  if (isNaN(d.getTime())) return '';
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'numeric', day: 'numeric' });
}

