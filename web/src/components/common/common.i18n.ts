import { defineWords } from '@/lib/i18n';

/** The words of the shared pieces (components/common). */
export const commonWords = defineWords({
  ja: {
    commit: '確定', commitHint: 'Enter または A で確定（押しても確定）',
    recommendedOf: (label: string) => `${label}（おすすめ）`, recommended: 'おすすめ',
    nChecks: (n: number) => `${n}つの確認`, askLater: '（あとで聞きます）', listSep: '・',
    undoOf: (label: string) => `${label}（取り消す）`, good: 'いいね', wrong: '違う',
    archivedName: (name: string) => `"${name}" はアーカイブ済みです`, goTo: (name: string) => `盤面の "${name}" へ行く`,
    archivedRestore: 'アーカイブ済み — 復元すると盤面に戻ります', notOnBoard: '盤面にありません',
    outside: '外から', outsideWhat: '共有など、盤面の外から届いたもの',
    newTab: '新タブ',
    favorite: 'お気に入り', favoriteCaption: '自分で並べた順', recent: '最近', recentCaption: '最後に更新された順',
    orderLabel: (face: string) => `並び順：${face}（タップで切り替え）`,
    allowOnce: '許可', allowAlways: '今後も許可', rejectOnce: '拒否', rejectAlways: '今後も拒否',
    approval: '承認', cancel: 'やめる',
    notEntered: '未入力', choose: (label: string) => `「${label}」を選ぶ`, pleaseChoose: '選んでください', bToCancel: 'B / Esc でやめる',
    refreshSuggestions: 'おすすめを更新',
    answeredWith: (label: string) => `${label} と答えました`, nPicked: (n: number) => `${n} つ選んでいます`, pickSome: '選んでください（いくつでも）',
  },
  en: {
    commit: 'Set', commitHint: 'Set with Enter or A (or press here)',
    recommendedOf: (label: string) => `${label} (recommended)`, recommended: 'Recommended',
    nChecks: (n: number) => `${n} checks`, askLater: '(asked later)', listSep: ', ',
    undoOf: (label: string) => `${label} (undo)`, good: 'Good', wrong: 'Wrong',
    archivedName: (name: string) => `"${name}" is archived`, goTo: (name: string) => `Go to "${name}" on the board`,
    archivedRestore: 'Archived — restore it to bring it back to the board', notOnBoard: 'Not on the board',
    outside: 'From outside', outsideWhat: 'What came from off the board, such as a share',
    newTab: 'New tab',
    favorite: 'Favourites', favoriteCaption: 'In your own order', recent: 'Recent', recentCaption: 'Last updated first',
    orderLabel: (face: string) => `Order: ${face} (tap to switch)`,
    allowOnce: 'Allow', allowAlways: 'Always allow', rejectOnce: 'Reject', rejectAlways: 'Always reject',
    approval: 'Approval', cancel: 'Cancel',
    notEntered: 'Not set', choose: (label: string) => `Choose "${label}"`, pleaseChoose: 'Choose one', bToCancel: 'B / Esc to cancel',
    refreshSuggestions: 'Refresh suggestions',
    answeredWith: (label: string) => `Answered: ${label}`, nPicked: (n: number) => `${n} chosen`, pickSome: 'Choose any',
  },
});
