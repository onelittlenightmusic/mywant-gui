import { defineWords } from '@/lib/i18n';

export const words = defineWords({
  ja: {
    notOutToday: '今日はまだ盤面に出ていません。',
    seenAt: (time: string) => `${time}に見た`,
    notSeen: 'まだ見ていない',
    seenToday: (name: string) => `${name}が今日見たもの`,
    pale: '薄いところ: 今は見えない',
    dot: '右上の点: 聞いたときの気分',
    walked: '今日歩いた道',
  },
  en: {
    notOutToday: 'Not on the board yet today.',
    seenAt: (time: string) => `Seen at ${time}`,
    notSeen: 'Not seen yet',
    seenToday: (name: string) => `What ${name} saw today`,
    pale: 'Pale: not in sight now',
    dot: 'Dot at top right: the mood on hearing',
    walked: 'Walked today',
  },
});
