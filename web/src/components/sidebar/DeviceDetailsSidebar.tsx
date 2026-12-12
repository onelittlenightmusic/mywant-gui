import { useWords } from '@/lib/i18n';
import { sideWords } from './sidebar.i18n';
import React, { useEffect, useState } from 'react';
import { getBrowserSwapAB, setBrowserSwapAB, onBrowserSwapAB } from '@/lib/controllerHub';
import { DeviceCard } from '@/components/devices/DeviceCard';
import { Smartphone, Wifi, WifiOff, MapPin, MapPinOff, Home, UserRound } from 'lucide-react';
import { CardStatusRow, CardStatusItem } from './CardStatusRow';
import { BrowserDevice } from '@/types/device';
import { Character } from '@/types/character';
import { classNames } from '@/utils/helpers';
import { CharacterSelect } from '@/components/characters/CharacterSelect';
import { TabContent, TabSection, InfoRow } from './DetailsSidebar';
import { CharacterFace } from '@/components/characters/CharacterFace';

/**
 * The game pad's A and B the other way round, in this browser (a Nintendo
 * pad's A sits on the right, where the page reads B). This browser's own
 * setting: shown on its own card only, and not where an app frames the page —
 * there the app's setting (ゲームパッド →「A と B を入れ替える」) is the one.
 */
const ControllerSection: React.FC = () => {
  const tr = useWords(sideWords);
  const [swapAB, setSwapAB] = useState(getBrowserSwapAB);
  useEffect(() => onBrowserSwapAB(setSwapAB), []);
  return (
    <TabSection title="Controller">
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
        <input
          type="checkbox"
          checked={swapAB}
          onChange={e => setBrowserSwapAB(e.target.checked)}
          className="rounded-sm border-gray-300 dark:border-gray-600"
        />
        {tr.swapAB}
      </label>
      <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
        {tr.swapABHint}
      </p>
    </TabSection>
  );
};

function timeAgo(ms: number): string {
  const secs = Math.floor((Date.now() - ms) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

interface DeviceDetailsSidebarProps {
  device: BrowserDevice | null;
  isActive: boolean;
  isMe: boolean;
  isOnline: boolean;
  characters: Character[];
  assignedCharacterId?: string;
  /** This device takes browser work (one of browserDevices). */
  isHome?: boolean;
  onCharacterChange?: (deviceId: string, characterId: string | null) => void;
  /**
   * The card's own overlay actions. The embedded card disables any action whose
   * handler is missing, so without these the sheet shows Locate and Web on
   * greyed out — the one place a phone user can reach them.
   */
  onToggleLocation?: () => void;
  onToggleHome?: () => void;
  notices?: boolean;
  onToggleNotices?: () => void;
}

/**
 * Detail view for one device. Starting/stopping location lives on the card's
 * overlay grid; everything descriptive — last seen, ids, character assignment
 * — lives here.
 */
export const DeviceDetailsSidebar: React.FC<DeviceDetailsSidebarProps> = ({
  device, isActive, isMe, isOnline, characters, assignedCharacterId, onCharacterChange, isHome = false,
  onToggleLocation, onToggleHome, notices = true, onToggleNotices,
}) => {
  if (!device) {
    return (
      <div className="text-center py-12">
        <Smartphone className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">Select a device to view details</p>
      </div>
    );
  }

  const assigned = characters.find(c => c.id === assignedCharacterId);
  // Whatever the card's pill said, said again in words.
  const pillItems: CardStatusItem[] = [
    {
      key: 'location',
      icon: isActive
        ? <MapPin className="w-3.5 h-3.5 text-green-500" />
        : <MapPinOff className="w-3.5 h-3.5 text-gray-400" />,
      label: isActive ? 'Sending location' : 'Location off',
    },
    ...(isHome ? [{
      key: 'home',
      icon: <Home className="w-3.5 h-3.5 text-indigo-500" />,
      label: 'Takes web work',
      title: 'Takes browser work — whichever of the devices taking it asks first',
    }] : []),
    ...(isMe ? [{
      key: 'me',
      icon: <UserRound className="w-3.5 h-3.5 text-blue-500" />,
      label: 'This device',
    }] : []),
    ...(assigned ? [{
      key: 'character',
      icon: <span><CharacterFace character={assigned} /></span>,
      label: assigned.name,
    }] : []),
  ];

  return (
    <div className="h-full overflow-y-auto">
      <TabContent>
        {/* The card itself, first. On a phone the sheet covers the page, so
            the card that would be tapped there is out of reach; embedding it keeps
            its actions (long-press overlay included) available. `selected` keeps
            EntityCard from closing that overlay; `keepFocus` stops it stealing DOM
            focus, which would silence the canvas arrow keys. */}
        <div className="mb-3 h-32 sm:h-36">
          <DeviceCard
            device={device}
            isFocused
            keepFocus
            isActive={isActive}
            isMe={isMe}
            isOnline={isOnline}
            isHome={isHome}
            assignedCharacter={characters.find(c => c.id === assignedCharacterId)}
            onClick={() => {}}
            onToggleLocation={onToggleLocation}
            onToggleHome={onToggleHome}
            notices={notices}
            onToggleNotices={onToggleNotices}
          />
        </div>
        <div className="mb-3"><CardStatusRow items={pillItems} /></div>
        <TabSection title="Status">
          <div className="space-y-2 sm:space-y-3">
            <InfoRow
              label="Connection"
              value={
                <span className="inline-flex items-center gap-1.5">
                  {isOnline
                    ? <Wifi className="w-3 h-3 text-green-500" />
                    : <WifiOff className="w-3 h-3 text-gray-400" />}
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              }
            />
            <InfoRow label="Last seen" value={timeAgo(device.lastSeen)} />
            <InfoRow label="Location" value={isActive ? 'Sending' : 'Not sending'} />
          </div>
        </TabSection>

        {onCharacterChange && (
          <TabSection title="Character">
            <CharacterSelect
              characters={characters}
              currentCharacterId={assignedCharacterId}
              onChange={charId => onCharacterChange(device.id, charId)}
            />
          </TabSection>
        )}

        {isMe && typeof window !== 'undefined' && !window.__mywantHost && <ControllerSection />}

        <TabSection title="ID">
          <p className="text-xs text-gray-500 dark:text-gray-500 font-mono break-all">{device.id}</p>
        </TabSection>
      </TabContent>
    </div>
  );
};
