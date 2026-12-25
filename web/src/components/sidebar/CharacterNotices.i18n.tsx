import React from 'react';
import { defineWords } from '@/lib/i18n';

const N: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="tabular-nums">{children}</span>;

export const words = defineWords({
  ja: {
    readOpened: '開いた',
    readDismissed: 'スワイプで消した',
    readRated: '評価した',
    readNear: '盤面で聞いた',
    readList: 'ここで読んだ',
    readSeen: 'アプリで見た',
    readDefault: '既読',
    cannotRead: (err: string) => `通知を読めませんでした: ${err}`,
    loading: '読み込み中…',
    none: 'まだ通知はありません。want が通知するとここに並びます。',
    from: (name: string, n: number) => `${name}から（${n}）`,
    all: 'すべて',
    summary: (shown: number, unread: number, rated: number) => <>最近の通知 <N>{shown}</N> 件 · 未読 <N>{unread}</N> 件 · 評価済み <N>{rated}</N> 件</>,
    unread: '未読',
    unrate: '評価を取り消す',
    good: '知らせてよかった',
    bad: '知らせなくてよかった',
    ratedBy: (name: string) => `${name} が評価`,
  },
  en: {
    readOpened: 'Opened',
    readDismissed: 'Swiped away',
    readRated: 'Rated',
    readNear: 'Heard on the board',
    readList: 'Read here',
    readSeen: 'Seen in the app',
    readDefault: 'Read',
    cannotRead: (err: string) => `Could not read the notices: ${err}`,
    loading: 'Loading…',
    none: 'No notices yet. When a want sends one, it shows here.',
    from: (name: string, n: number) => `From ${name} (${n})`,
    all: 'All',
    summary: (shown: number, unread: number, rated: number) => <>Recent notices <N>{shown}</N> · unread <N>{unread}</N> · rated <N>{rated}</N></>,
    unread: 'Unread',
    unrate: 'Take the rating back',
    good: 'Glad to be told',
    bad: 'Did not need telling',
    ratedBy: (name: string) => `Rated by ${name}`,
  },
});
