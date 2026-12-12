import { cardWords } from '../cards.i18n';
import { Bell } from 'lucide-react';
import { registerWantCardPlugin } from '../registry';
import { makeEffectContentSection } from '../effectCardFrame';

registerWantCardPlugin({
  types: ['chime_effect'],
  ContentSection: makeEffectContentSection({
    stateKey: 'chime_triggers',
    icon: Bell,
    color: '#f59e0b',
    get label() { return cardWords.now().chimed; },
  }),
});
