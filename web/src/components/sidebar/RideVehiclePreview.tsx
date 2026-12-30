import React from 'react';
import type { Character, RideVehicle } from '@/types/character';
import { CharacterBadge } from '@/components/dashboard/CharacterBadge';
import { RIDE_ART, RIDE_SEATS } from '@/components/dashboard/rideVehicleArt';
import { useCharacterStore } from '@/stores/characterStore';
import { extensionSlot } from '@/extensions/registry';

/** The seats a touch larger than the drawing's, as on the board (RideVehicle). */
const SEAT_GROW = 1.15;

/**
 * The character as it carries a person (spec.ride.vehicle): in its vehicle
 * seen from the side, driving (or pulling the sled), with me — the person
 * this page plays — in the seat behind; on piggyback, me on its shoulders.
 * The board's own drawings (rideVehicleArt.ts), the vehicle's back behind
 * the two of them and its body over them. Still: nothing moves.
 */
export const RideVehiclePreview: React.FC<{ character: Character; vehicle: RideVehicle; size?: number }> = ({ character, vehicle, size = 150 }) => {
  const me = useCharacterStore(s => s.characters.find(c => c.id === s.myCharacterId));
  const rider = me && me.id !== character.id ? me : null;
  // As the board draws them when an extension draws the board (its figure);
  // else the badge.
  const Figure = extensionSlot('characterFigure')[0];
  const badge = (c: Character, px: number) => Figure ? <Figure character={c} size={px} facing="right" /> : (
    <CharacterBadge avatar={c.avatar || c.name.slice(0, 1).toUpperCase()} image={c.avatarImage || undefined}
      color={c.color || '#64748b'} shape={c.shape} size={px} strokeWidth={Math.max(1.5, px / 24)} fontSize={Math.round(px * 0.56)} />
  );
  const art = RIDE_ART[vehicle]?.right;
  const seats = RIDE_SEATS[vehicle]?.right;
  if (!art || !seats) {
    // On its shoulders.
    return (
      <div className="relative flex items-end justify-center" style={{ width: size, height: 96 }} role="img" aria-label={character.name}>
        {badge(character, 64)}
        {rider && <div className="absolute" style={{ left: '50%', top: 0, transform: 'translate(-50%, -6px)' }}>{badge(rider, 34)}</div>}
      </div>
    );
  }
  const layer = (svg: string, z: number) => svg ? (
    <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0 pointer-events-none" style={{ zIndex: z }}
      aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg.split('__C__').join(character.color || '#64748b') }} />
  ) : null;
  const seat = ([x, y, r]: [number, number, number], who: React.ReactNode, z: number) => {
    return (
      <div className="absolute" style={{ left: x / 100 * size, top: y / 100 * size, transform: 'translate(-50%, -50%)', zIndex: z }}>{who}</div>
    );
  };
  const px = (r: number) => Math.round(2 * r * SEAT_GROW / 100 * size);
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={character.name}>
      {layer(art.back, 0)}
      {rider && seat(seats.you, badge(rider, px(seats.you[2])), 1)}
      {seat(seats.drv, badge(character, px(seats.drv[2])), 2)}
      {layer(art.front, 3)}
    </div>
  );
};
