import { defineWords } from '@/lib/i18n';

export const words = defineWords({
  ja: {
    noMouth: (name: string) => `${name} にはまだ口（チャット）がありません。`,
    hear: '聞く',
    hearHint: (name: string) => `聞いた want の言葉は ${name} に話しかけられ、mind が答えます。「外から」を足すと、盤面の外（人でもエージェントでも）から話しかけられます。`,
    answer: '答える',
  },
  en: {
    noMouth: (name: string) => `${name} has no mouth (chat) yet.`,
    hear: 'Hear',
    hearHint: (name: string) => `What a heard want says is said to ${name}, and the mind answers. Add "From outside" to be talked to from off the board (a person or an agent).`,
    answer: 'Answer',
  },
});
