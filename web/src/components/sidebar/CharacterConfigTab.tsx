import React, { useCallback, useEffect, useState } from 'react';
import { Brain, BookOpen, Car, ArrowLeftRight, Play, MessageCircleOff, Trash2 } from 'lucide-react';
import { useWords } from '@/lib/i18n';
import { words } from './CharacterConfigTab.i18n';
import { RIDE_VEHICLES, type Character, type CharacterContext, type MindChoice, type RideVehicle } from '@/types/character';
import { apiClient } from '@/api/client';
import { useCharacterStore } from '@/stores/characterStore';
import { classNames } from '@/utils/helpers';
import { TimingCube, timingIcon } from '@/components/common/TimingCube';
import { RideVehiclePreview } from './RideVehiclePreview';
import { SectionHeading } from './want-details/SectionHeading';
import { SettingCard, PillTile, WayBadge } from './want-details/SectionLead';

/**
 * A character's make-up: its mind above it, its memories below it.
 *
 * The mind is the model that answers for it (a capability labelled mind:
 * Claude Code, Apple FM, an Ollama model); only the one it has is shown, and
 * its icon, or the ⇄ on its corner, pressed, opens the others as a pill — the
 * same press as a want's timings. Its memories are its contexts: every turn its mind answered, kept
 * by the server whatever model answered (engine want_context_contexts.go). One
 * is in use (▶ on its corner); another, pressed, asks in its own card whether
 * to use it. A new one is made at the end. Laid out as the want's settings
 * are (SettingCard, PillTile), the character standing between the two.
 */

/** How each mind is shown: its icon (a lucide name), its name and a word. */
function mindLook(name: string, character: Character): { icon: string; label: string; sub: string; acts: boolean } {
  const model = typeof character.mind?.params?.model === 'string' ? character.mind.params.model as string : '';
  switch (name) {
    case 'mind_apple_fm': return { icon: 'apple', label: 'Apple FM', sub: 'Apple Foundation Models', acts: false };
    // One acting as a robot: the robot's way, on the device's Apple FM (the server's robot_body.go).
    case 'robot_body': return { icon: 'apple', label: 'Apple FM', sub: words.now().robotBody, acts: true };
    case 'mind_claude_code': return { icon: 'terminal', label: 'Claude Code', sub: 'ACP', acts: true };
    case 'mind_ollama': return { icon: 'server', label: 'Ollama', sub: model || 'gemma4:12b', acts: false };
    default: return { icon: 'brain', label: name.replace(/^mind_/, ''), sub: name, acts: false };
  }
}

const MIND_INK = '#db2777';
const RIDE_INK = '#0b7a4b';
/** Each vehicle's icon (a lucide name). */
const RIDE_ICON: Record<RideVehicle, string> = { piggyback: 'person-standing', sled: 'snowflake', car: 'car', golf_cart: 'flag' };
const MEMORY_INK = '#059669';
const NONE = '';

export const CharacterConfigTab: React.FC<{
  character: Character;
  /** Its colour and shape as just picked (the sidebar's), for the preview. */
  picked?: Pick<Character, 'color' | 'shape'>;
  /** The controls for them, drawn under the preview. */
  appearance?: React.ReactNode;
}> = ({ character, picked, appearance }) => {
  const w = useWords(words);
  const fetchCharacters = useCharacterStore(s => s.fetchCharacters);
  const [minds, setMinds] = useState<MindChoice[]>([]);
  const [contexts, setContexts] = useState<CharacterContext[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  // The memory whose 🗑 was pressed once: pressed again, it is deleted.
  const [deleting, setDeleting] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  // The mind that answers now, as the server has it (the robot's default too).
  const [mindNow, setMindNow] = useState<{ agent: string; isDefault: boolean }>({ agent: character.mind?.agent ?? NONE, isDefault: false });
  const loadMind = useCallback(() => {
    apiClient.getCharacterMind(character.id)
      .then(m => setMindNow({ agent: m.agent, isDefault: m.default }))
      .catch(() => setMindNow({ agent: character.mind?.agent ?? NONE, isDefault: false }));
  }, [character.id, character.mind?.agent]);

  const loadContexts = useCallback(() => {
    apiClient.listCharacterContexts(character.id)
      .then(r => setContexts(r.contexts))
      .catch(() => setContexts([]));
  }, [character.id]);

  useEffect(() => {
    apiClient.listMinds()
      .then(cs => setMinds(cs.map(c => ({ name: c.name, protocol: c.labels?.mind ?? '', description: c.description }))))
      .catch(() => setMinds([]));
    loadContexts();
    loadMind();
    setAsking(null);
    setMaking(false);
  }, [character.id, loadContexts, loadMind]);

  const mind = mindNow.agent;
  const look = mind ? mindLook(mind, character) : { icon: 'message-circle-off', label: w.noMind, sub: w.noMindSub, acts: false };
  const sub = mindNow.isDefault && mind !== 'robot_body' ? `${look.sub} · ${w.byDefault}` : look.sub;
  const choices = [
    ...minds.map(m => {
      const l = mindLook(m.name, character);
      return { telling: m.name, label: l.label, Icon: timingIcon(l.icon) };
    }),
    { telling: NONE, label: w.noMind, Icon: MessageCircleOff },
  ];

  const changeMind = (agent: string) => {
    setError('');
    apiClient.setCharacterMind(character.id, agent)
      .then(() => { loadMind(); return fetchCharacters(); })
      .catch(() => setError(w.failed));
  };
  const vehicle: RideVehicle = character.ride?.vehicle || 'piggyback';
  const changeRide = (v: string) => {
    setError('');
    apiClient.setCharacterRide(character.id, v)
      .then(() => fetchCharacters())
      .catch(() => setError(w.failed));
  };
  const useContext = (name: string) => {
    setError('');
    apiClient.useCharacterContext(character.id, name)
      .then(() => { setAsking(null); loadContexts(); })
      .catch(() => setError(w.failed));
  };
  const deleteContext = (name: string) => {
    if (deleting !== name) { setDeleting(name); return; }
    setError('');
    apiClient.deleteCharacterContext(character.id, name)
      .then(() => { setAsking(null); setDeleting(null); loadContexts(); })
      .catch(() => setError(w.failed));
  };
  const makeContext = () => {
    const name = newName.trim();
    if (!name) return;
    setError('');
    apiClient.createCharacterContext(character.id, name)
      .then(() => apiClient.useCharacterContext(character.id, name))
      .then(() => { setMaking(false); setNewName(''); loadContexts(); })
      .catch(() => setError(w.failed));
  };

  const when = (at: string) => {
    const t = new Date(at);
    return Number.isNaN(t.getTime()) ? '' : `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col gap-3 px-3 py-3">
      {/* Its mind, above it: only the one it has; the icon opens the others. */}
      <SectionHeading icon={Brain} label={w.mind} tone="pink" className="mb-0" />
      <SettingCard tone="dark" tail="down" className="py-1.5 pl-1.5">
        {mind === 'robot_body' ? (
          // Not one to change here: it acts as the robot does.
          <span className="relative flex-none">
            <TimingCube icon={look.icon} color={MIND_INK} size={48} sparks={false} />
          </span>
        ) : (
          <PillTile<string> icon={look.icon} color={MIND_INK} dim={!mind}
            badge={<WayBadge Icon={ArrowLeftRight} tone="dark" />}
            label={w.changeMind} groupLabel={w.changeMind}
            choices={choices} at={mind} onChoose={changeMind} sparks={false} />
        )}
        <span className="min-w-0 pl-2 grid">
          <span className="text-[15px] font-bold truncate">{look.label}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{sub}</span>
        </span>
      </SettingCard>

      {/* The character, between its mind and its memories. */}
      <div className="flex flex-col items-center gap-1 py-1">
        {/* One made without a picture or a colour (from the CLI): its first letter, on grey. */}
        {/* As it carries a person: in the vehicle chosen below (乗せ方), me riding with it. */}
        <RideVehiclePreview character={picked ? { ...character, ...picked } : character} vehicle={vehicle} />
        <span className="text-[15px] font-bold">{character.name}</span>
      </div>
      {appearance && <div className="px-1">{appearance}</div>}

      {/* Its memories, below it, under their heading: the one in use ▶; another pressed asks in its card. */}
      <div className="flex flex-col gap-2.5">
        <SectionHeading icon={BookOpen} label={w.memory} tone="emerald" count={contexts.length} className="mb-0" />
        {contexts.map(c => {
          const open = asking === c.name;
          return (
            <SettingCard key={c.name} tone="dark" tail="none"
              className={classNames('flex-wrap py-1.5 pl-1.5', open && 'ring-2 ring-white/80')}>
              <button type="button" onClick={() => { setDeleting(null); setAsking(open ? null : c.name); }}
                className="flex items-center gap-2 min-w-0 flex-1 text-left focus:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
                aria-expanded={open} title={c.current ? w.inUse : w.useAsk(c.name)}>
                <span className="relative flex-none">
                  <TimingCube icon="book-open" color={MEMORY_INK} size={48} sparks={false} />
                  {c.current && (
                    <span className="absolute -right-2 -bottom-2 w-[22px] h-[22px] rounded-full border-2 border-slate-300 dark:border-slate-600 bg-emerald-400 text-emerald-950 flex items-center justify-center"
                      role="img" aria-label={w.inUse}>
                      <Play className="w-3 h-3 fill-current" strokeWidth={2.6} />
                    </span>
                  )}
                </span>
                <span className="min-w-0 pl-1 grid">
                  <span className="text-[15px] font-bold truncate">{c.name}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums truncate">
                    {w.entries(c.entries)}{c.last_at && ` · ${when(c.last_at)}`}
                  </span>
                </span>
              </button>
              {open && (
                <span className="basis-full flex items-center gap-2 pl-2 pr-1 pt-2 pb-1 border-t border-gray-200 dark:border-gray-700 mt-1.5">
                  <span className="flex-1 text-sm truncate">{c.current ? c.name : w.useAsk(c.name)}</span>
                  <button type="button" onClick={() => deleteContext(c.name)} title={w.delete} aria-label={w.delete}
                    className={classNames('text-sm px-2 py-1 rounded-lg inline-flex items-center gap-1',
                      deleting === c.name ? 'bg-red-500 text-white font-bold' : 'text-gray-500 dark:text-gray-400')}>
                    <Trash2 className="w-4 h-4" />{deleting === c.name && w.deleteSure}
                  </button>
                  <button type="button" onClick={() => { setAsking(null); setDeleting(null); }}
                    className="text-sm px-3 py-1 rounded-lg text-gray-500 dark:text-gray-400">{w.cancel}</button>
                  {!c.current && (
                    <button type="button" onClick={() => useContext(c.name)}
                      className="text-sm font-bold px-3 py-1 rounded-lg bg-emerald-400 text-emerald-950 inline-flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" strokeWidth={2.6} />{w.use}
                    </button>
                  )}
                </span>
              )}
            </SettingCard>
          );
        })}
        <SettingCard tone="none" tail="none" className="py-1.5 pl-1.5">
          {making ? (
            <form className="flex items-center gap-2 flex-1 min-w-0" onSubmit={e => { e.preventDefault(); makeContext(); }}>
              <TimingCube icon="plus" color={MEMORY_INK} size={48} sparks={false} />
              <input id="character-context-new" autoFocus value={newName} onChange={e => setNewName(e.target.value.toLowerCase())}
                placeholder={w.newName} aria-label={w.newMemory} pattern="[a-z0-9][a-z0-9_-]*"
                className="flex-1 min-w-0 bg-transparent text-sm font-mono outline-hidden" />
              <button type="submit" className="text-sm font-bold px-3 py-1 rounded-lg bg-emerald-400 text-emerald-950">{w.make}</button>
            </form>
          ) : (
            <button type="button" onClick={() => setMaking(true)} className="flex items-center gap-2 flex-1 text-left">
              <TimingCube icon="plus" color={MEMORY_INK} size={48} sparks={false} />
              <span className="text-[15px] font-bold text-gray-600 dark:text-gray-300 pl-1">{w.newMemory}</span>
            </button>
          )}
        </SettingCard>
        {error && <span className="text-xs text-red-500" role="alert">{error}</span>}
      </div>

      {/* How it takes a person somewhere (Ride): the vehicle they ride in. */}
      <SectionHeading icon={Car} label={w.ride} tone="emerald" className="mb-0" />
      <SettingCard tone="none" tail="none" className="py-1.5 pl-1.5">
        <PillTile<string> icon={RIDE_ICON[vehicle]} color={RIDE_INK}
          badge={<WayBadge Icon={ArrowLeftRight} tone="dark" />}
          label={w.changeRide} groupLabel={w.changeRide}
          choices={RIDE_VEHICLES.map(v => ({ telling: v, label: w.vehicles[v] ?? v, Icon: timingIcon(RIDE_ICON[v]) }))}
          at={vehicle} onChoose={changeRide} sparks={false} />
        <span className="min-w-0 pl-2 grid">
          <span className="text-[15px] font-bold truncate">{w.vehicles[vehicle] ?? vehicle}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{w.rideSub}</span>
        </span>
      </SettingCard>
    </div>
  );
};

