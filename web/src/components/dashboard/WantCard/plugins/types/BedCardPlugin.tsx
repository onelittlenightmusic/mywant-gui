import React from 'react';
import { AlarmClock, Moon, Sun } from 'lucide-react';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';
import { cardWords } from '../cards.i18n';
import { useWords } from '@/lib/i18n';
import { useCharacterStore } from '@/stores/characterStore';
import { CharacterBadge } from '../../../CharacterBadge';

/**
 * The bed's card: a quiet night screen — the moon and the time it will ring
 * while someone sleeps; the morning's colours once it rings, and when they
 * got up after. The same four states as the clock on the bed's tile
 * (guiex bed.tsx bedClock): nobody in it, asleep, ringing, up. Still — the
 * card moves only when the want changes; the time is set in Params below.
 */
type Night = 'empty' | 'asleep' | 'ring' | 'woke';

const sameDay = (iso: string, now: Date) => {
  const d = new Date(iso);
  return !isNaN(d.getTime()) && d.toDateString() === now.toDateString();
};

function nightOf(asleep: boolean, rangAt: string, wokeAt: string, now = new Date()): Night {
  if (asleep) {
    const rang = rangAt && sameDay(rangAt, now) && (!wokeAt || new Date(rangAt) > new Date(wokeAt));
    return rang ? 'ring' : 'asleep';
  }
  return wokeAt && sameDay(wokeAt, now) ? 'woke' : 'empty';
}

const LOOK: Record<Night, { bg: string; ink: string; soft: string }> = {
  empty: { bg: 'linear-gradient(160deg,#2b3350 0%,#3b4466 100%)', ink: '#dfe4f5', soft: 'rgba(223,228,245,0.6)' },
  asleep: { bg: 'linear-gradient(160deg,#0b1230 0%,#1a2350 70%,#262f63 100%)', ink: '#f3f0dc', soft: 'rgba(243,240,220,0.55)' },
  ring: { bg: 'linear-gradient(160deg,#f6a35c 0%,#f17a6b 100%)', ink: '#3b1408', soft: 'rgba(59,20,8,0.65)' },
  woke: { bg: 'linear-gradient(160deg,#a9d4f2 0%,#fbd9b8 100%)', ink: '#1f3550', soft: 'rgba(31,53,80,0.65)' },
};

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};

const BedContentSection: React.FC<WantCardPluginProps> = ({ want }) => {
  const tr = useWords(cardWords);
  const cur = (want.state?.current ?? {}) as Record<string, unknown>;
  const on = (Array.isArray(cur.characters) ? cur.characters : []).map(String);
  const alarm = String((want.spec?.params as Record<string, unknown> | undefined)?.alarm ?? '').trim();
  const hasAlarm = /^\d{1,2}:\d{2}$/.test(alarm);
  const wokeAt = String(cur.woke_at ?? '');
  const night = nightOf(on.length > 0, String(cur.alarm_rang_at ?? ''), wokeAt);
  const people = useCharacterStore(s => s.characters);
  const who = (id: string) => people.find(c => c.id === id);
  const names = on.map(id => who(id)?.name || id).join(', ');
  const look = LOOK[night];

  const big = night === 'woke' ? hhmm(wokeAt) : hasAlarm ? alarm : '--:--';
  const line = night === 'ring' ? tr.bedTimeToWake
    : night === 'woke' ? (who(String(cur.woke_by ?? ''))?.name ? tr.bedWokeBy(who(String(cur.woke_by))!.name) : tr.bedWoke)
    : night === 'asleep' ? tr.bedAsleep(names)
    : tr.bedEmpty;
  const Icon = night === 'ring' ? AlarmClock : night === 'woke' ? Sun : Moon;
  const iconColor = night === 'ring' ? '#fff3d6' : night === 'woke' ? '#f5a524' : '#f3e7a6';

  return (
    <WantCardLayout content={
      <div style={{ position: 'relative', height: '100%', minHeight: '7em', boxSizing: 'border-box', background: look.bg, color: look.ink,
        borderRadius: 14, overflow: 'hidden', display: 'flex', alignItems: 'center', gap: '1em', padding: '0.8em 1.1em' }}>
        {night === 'asleep' && (
          <>
            {/* a few stars, still */}
            {[[12, 18], [30, 70], [62, 22], [80, 62], [90, 14]].map(([x, y], i) => (
              <span key={i} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: 3, height: 3, borderRadius: 99, background: '#fff', opacity: 0.55 }} />
            ))}
            <span style={{ position: 'absolute', right: '0.9em', top: '0.5em', fontWeight: 800, fontSize: '0.85em', letterSpacing: '0.1em', color: look.soft }}>z z z</span>
          </>
        )}
        <Icon style={{ width: '2.6em', height: '2.6em', flex: 'none', color: iconColor, fill: night === 'asleep' || night === 'empty' ? iconColor : 'none', opacity: night === 'empty' ? 0.5 : 1 }} />
        <div style={{ minWidth: 0, display: 'grid', gap: '0.15em', position: 'relative' }}>
          <span style={{ fontSize: '0.72em', fontWeight: 700, color: look.soft }}>
            {night === 'woke' ? '' : hasAlarm ? tr.bedAlarmAt : tr.bedNoAlarm}
          </span>
          <b style={{ fontSize: '2.6em', lineHeight: 1, fontWeight: 800, fontVariantNumeric: 'tabular-nums', opacity: hasAlarm || night === 'woke' ? 1 : 0.4 }}>{big}</b>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35em', fontSize: '0.82em', fontWeight: 700, minWidth: 0 }}>
            {night === 'asleep' && on.slice(0, 3).map(id => {
              const c = who(id);
              return c ? <CharacterBadge key={id} avatar={c.avatar} image={c.avatarImage} color={c.color || '#8892b0'} shape={c.shape} size={20} strokeWidth={1.5} /> : null;
            })}
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{line}</span>
          </span>
        </div>
      </div>
    } />
  );
};

registerWantCardPlugin({
  types: ['bed'],
  ContentSection: BedContentSection,
  hideFinalResult: true,
  // The tile draws the bed itself (its clock on the head board): no card on it.
  tileFace: false,
});
