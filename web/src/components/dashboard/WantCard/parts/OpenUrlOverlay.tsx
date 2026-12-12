import { boardWords } from '../../dashboard.i18n';
import React from 'react';
import { ExternalLink, X, Monitor } from 'lucide-react';
import { CardOverlayConfig } from '../hooks/useCardOverlay';

export function buildOpenUrlConfig(
  onOpen: () => void,
  onCancel: () => void,
  onShowInCard?: () => void,
): CardOverlayConfig {
  const items: CardOverlayConfig['items'] = [
    { icon: <X             className="w-6 h-6 text-white" />, label: boardWords.now().cancel,  onClick: onCancel,      tone: 'cancel',   delay: 0,   keyboard: 'n' },
    { icon: <ExternalLink  className="w-6 h-6 text-white" />, label: boardWords.now().newTabShort,  onClick: onOpen,        tone: 'primary',   delay: 60,  keyboard: 'y' },
  ];
  if (onShowInCard) {
    items.push({ icon: <Monitor className="w-6 h-6 text-white" />, label: boardWords.now().showInCard, onClick: onShowInCard, tone: 'special', delay: 120, keyboard: 'c' });
  }
  return {
    type: 'open-url',
    headerLabel: boardWords.now().whereOpen,
    cols: onShowInCard ? 3 : 2,
    items,
  };
}
