import { useWords } from '@/lib/i18n';
import { uiWords } from '../ui.i18n';
import React, { useEffect, useState } from 'react';
import { Smartphone, Radio, RadioTower, UserRound, MapPin, MapPinOff, Puzzle, Download, Home, Bell, BellOff, ArrowLeftRight } from 'lucide-react';
import { getBrowserSwapAB, setBrowserSwapAB, onBrowserSwapAB } from '@/lib/controllerHub';
import { BrowserDevice } from '@/types/device';
import { Character } from '@/types/character';
import { classNames } from '@/utils/helpers';
import { EntityCard, EntityCardAction } from '@/components/common/EntityCard';
import { entityCardId, useCardOverlayStore } from '@/stores/cardOverlayStore';
import {
  listExtensionContexts,
  openExtensionContextOptions,
  serverNeedsAuth,
  setExtensionContext,
} from '@/lib/extensionContext';
import { CharacterFace } from '@/components/characters/CharacterFace';

interface DeviceCardProps {
  device: BrowserDevice;
  isFocused: boolean;
  /** Embedded in a sidebar: do not pull DOM focus (see EntityCard). */
  keepFocus?: boolean;
  isActive: boolean;
  isMe: boolean;
  isOnline: boolean;
  /** Opens the device's details sidebar. */
  onClick: () => void;
  /** Starts/stops location sending from this device. */
  onToggleLocation?: () => void;
  /** This device takes browser work (one of browserDevices: whichever of them asks first). */
  isHome?: boolean;
  /** Turns browser work on for this device, or off when it is on. */
  onToggleHome?: () => void;
  /** It shows a want's notices as its notifications (Devices' 通知). */
  notices?: boolean;
  /** Turns its notices on or off. */
  onToggleNotices?: () => void;
  /** Character assigned to this device, if any — shown as a small badge. */
  assignedCharacter?: Character;
}

/** Where the extension is published, for a browser that has none yet. */
const EXTENSION_DOWNLOAD_URL =
  'https://github.com/onelittlenightmusic/mywant-gui-dist/releases/latest';

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device, isFocused, keepFocus, isActive, isMe, isOnline, onClick, onToggleLocation, assignedCharacter,
  isHome = false, onToggleHome, notices = true, onToggleNotices,
}) => {
  const tr = useWords(uiWords);
  const navId = entityCardId('device', device.id);

  // Whether the browser extension answers, and which server it is on. Only
  // this device's own card can say anything about the extension — the others
  // are different browsers entirely — and the question is only asked once the
  // overlay is actually open, so merely visiting the page probes nothing.
  const overlayOpen = useCardOverlayStore(state => state.openCardId === navId);
  const [extension, setExtension] = useState<{ present: boolean; watching: string[] } | null>(null);

  // A and B swapped on the game pad — this browser's own choice (a page an app
  // frames has the app's setting instead, so the button is not offered there).
  const framedByApp = typeof window !== 'undefined' && !!window.__mywantHost;
  const [swapAB, setSwapAB] = useState(getBrowserSwapAB);
  useEffect(() => onBrowserSwapAB(setSwapAB), []);

  useEffect(() => {
    if (!isMe || !overlayOpen || extension) return;
    let cancelled = false;
    // The list, not "which one is it on": the extension can take work from
    // several servers at once, so the question this card asks is whether THIS
    // server is among them.
    listExtensionContexts().then(list => {
      if (cancelled) return;
      setExtension({
        present: !!list,
        watching: (list?.contexts ?? [])
          .filter(p => p.watched !== false)
          .map(p => p.server.replace(/\/+$/, '')),
      });
    });
    return () => { cancelled = true; };
  }, [isMe, overlayOpen, extension]);

  const setExtensionToThisServer = async () => {
    const here = window.location.origin;
    const name = window.location.hostname || 'local';
    // A server behind Basic auth takes the password on the extension's own
    // options page: this page cannot read the credentials it was served with,
    // and has no business holding them.
    if (await serverNeedsAuth(here)) {
      await openExtensionContextOptions({ name, server: here });
    } else {
      await setExtensionContext({ name, server: here });
    }
    setExtension(null); // re-read on the next overlay open
  };
  // Last-seen time and the character picker live in the details sidebar; the
  // card shows only online state, "this device", and the assigned character.
  const actions: EntityCardAction[] = [
    {
      icon: <Radio className={classNames('w-5 h-5 text-white', isActive && 'animate-pulse')} />,
      label: isActive ? 'Stop' : 'Locate',
      onClick: () => onToggleLocation?.(),
      tone: isActive ? 'danger' : 'primary',
      disabled: !onToggleLocation,
      title: isActive ? 'Stop sending location' : 'Send location from this device',
    },
  ];

  // Which devices take browser work is a server-side setting (devices.yaml
  // browserDevices), so any device can turn it on or off — including for a
  // device the user is not sitting at. Several may be on: whichever of them
  // asks first takes the next errand, so one that has stopped leaves the work
  // to the rest.
  actions.push({
    icon: <Home className="w-5 h-5 text-white" />,
    label: isHome ? 'Web off' : 'Web on',
    onClick: () => onToggleHome?.(),
    tone: isHome ? 'confirm' : 'accent',
    disabled: !onToggleHome,
    title: isHome
      ? 'Stop taking browser work here — the other devices taking it go on'
      : isMe
        ? 'Take browser work in this browser too, with any others taking it'
        : `Take browser work in ${device.name} too, with any others taking it`,
  });

  // Whether a want's notices (its spec.voice.notify) come up on this device as
  // its notifications — the app's, the browser's, the extension's. A server
  // setting (devices.yaml noticesOff), so any device can turn another's off.
  actions.push({
    icon: notices ? <Bell className="w-5 h-5 text-white" /> : <BellOff className="w-5 h-5 text-white" />,
    label: notices ? 'Mute' : 'Notify',
    onClick: () => onToggleNotices?.(),
    tone: notices ? 'confirm' : 'accent',
    disabled: !onToggleNotices,
    title: notices
      ? `Stop showing want notices on ${isMe ? 'this device' : device.name}`
      : `Show want notices on ${isMe ? 'this device' : device.name}`,
  });

  // The extension, by contrast, can only be asked about the browser it lives
  // in: another card is another browser entirely.
  if (isMe && !framedByApp) {
    actions.push({
      icon: <ArrowLeftRight className="w-5 h-5 text-white" />,
      label: swapAB ? 'A⇄B on' : 'A⇄B',
      onClick: () => setBrowserSwapAB(!swapAB),
      tone: swapAB ? 'confirm' : 'muted',
      title: swapAB
        ? tr.swappingAB
        : tr.swapAB,
    });
  }
  if (isMe) {
    const onThisServer = !!extension?.present
      && extension.watching.indexOf(window.location.origin) !== -1;
    const missing = extension !== null && !extension.present;

    if (missing) {
      actions.push({
        icon: <Download className="w-5 h-5 text-white" />,
        label: 'Get ext',
        onClick: () => window.open(EXTENSION_DOWNLOAD_URL, '_blank', 'noreferrer'),
        tone: 'muted',
        title: 'No extension answered — open the download page',
      });
    } else if (!onThisServer) {
      actions.push({
        icon: <Puzzle className="w-5 h-5 text-white" />,
        label: 'Watch',
        onClick: setExtensionToThisServer,
        tone: 'confirm',
        disabled: extension === null,
        title: extension === null
          ? 'Looking for the browser extension…'
          : extension.watching.length
            ? `Take work from this server too (already watching ${extension.watching.join(', ')})`
            : 'Take work from this server in this browser',
      });
    }
  }

  return (
    <EntityCard
      navId={navId}
      title={device.name}
      selected={isFocused}
      keepFocus={keepFocus}
      onView={onClick}
      actions={actions}
      className={isActive ? 'border-blue-400 dark:border-blue-500' : undefined}
      iconBadgeColor={isOnline ? '#22c55e' : '#94a3b8'}
      icon={<Smartphone style={{ color: isOnline ? '#22c55e' : '#94a3b8' }} />}
      titleIcon={
        isActive
          ? <RadioTower className="h-2 w-2 sm:h-3.5 sm:w-3.5 shrink-0 text-blue-500 animate-pulse" />
          : <Smartphone className={classNames(
              'h-2 w-2 sm:h-3.5 sm:w-3.5 shrink-0',
              isOnline ? 'text-green-500' : 'text-gray-400',
            )} />
      }
      badges={
        <>
          {assignedCharacter && (
            <span
              className="flex items-center gap-0.5 text-[8px] sm:text-[10px] px-1.5 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: assignedCharacter.color + '22',
                color: assignedCharacter.color,
                border: `1px solid ${assignedCharacter.color}55`,
              }}
              title={assignedCharacter.name}
            >
              <CharacterFace character={assignedCharacter} />
            </span>
          )}
          {isMe && (
            <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              me
            </span>
          )}
        </>
      }
    >
      {/* Status pill, sitting over the icon badge at the top-left: location
          sending state, home browser, and a "this device" marker. */}
      <div className="absolute top-1.5 left-1.5 z-20 flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/30 dark:bg-black/30 backdrop-blur-xs border border-white/20 dark:border-white/10 pointer-events-none">
        <span title={isActive ? 'Sending location' : 'Location stopped'} className="inline-flex">
          {isActive
            ? <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 animate-pulse" />
            : <MapPinOff className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 dark:text-gray-500" />}
        </span>
        {!notices && (
          <span title="Want notices are not shown here" className="inline-flex">
            <BellOff className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 dark:text-gray-500" />
          </span>
        )}
        {isHome && (
          <span title="Takes browser work — whichever of the devices taking it asks first" className="inline-flex">
            <Home className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500" />
          </span>
        )}
        {isMe && (
          <span title="This device (me)" className="inline-flex">
            <UserRound className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
          </span>
        )}
        {assignedCharacter && (
          <span
            title={assignedCharacter.name}
            className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full text-[10px] sm:text-xs"
            style={{ backgroundColor: assignedCharacter.color + '33', border: `1px solid ${assignedCharacter.color}66` }}
          >
            <CharacterFace character={assignedCharacter} />
          </span>
        )}
      </div>
    </EntityCard>
  );
};
