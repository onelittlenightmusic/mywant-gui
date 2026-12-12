import { defineWords } from '@/lib/i18n';

/** The words of the app's frame and the rest (layout, devices, modals, interact…). */
export const uiWords = defineWords({
  ja: {
    removeImage: '画像を外す（絵文字に戻す）',
    swappingAB: 'A と B を入れ替え中（A で戻る、B で決定）— 押すと元に戻す',
    swapAB: 'ゲームパッドの A と B を入れ替える（Nintendo 配置のパッド向け、このブラウザだけ）',
    approvalWaiting: '承認待ち', loginNeeded: 'ログインが必要', webFailed: 'タブでの自動操作が失敗', error: 'エラー',
    attention: (what: string, title: string, more: number) => `${what}: ${title}${more > 0 ? `（ほか${more}件）` : ''}`,
    closeSwipe: '閉じる（下スワイプでも閉じます）',
    cannotSaveRecipe: (why: string) => `レシピを保存できませんでした: ${why}`,
    ph1: 'バグを直してほしい', ph2: 'この関数をリファクタしたい', ph3: 'テストを書いてほしい', ph4: 'コードの意味を説明して',
    rollFirst: '先に🎲でriffを振ってください', made: (name: string) => `✨ ${name} を作りました`, deployFailed: 'デプロイに失敗しました',
    unknownCommand: (m: string) => `不明なコマンド: ${m}`,
    rollAgain: 'もう一回振る', makeIt: '作る（/riff deploy）', cancel: 'やめる', working: '処理中...',
    rollTitle: 'ランダムな「〜したら〜する」を振る（何回でも）',
  },
  en: {
    removeImage: 'Remove the image (back to the emoji)',
    swappingAB: 'A and B are swapped (A goes back, B confirms) — press to undo',
    swapAB: "Swap the gamepad's A and B (for Nintendo-layout pads, this browser only)",
    approvalWaiting: 'Waiting for approval', loginNeeded: 'Sign-in needed', webFailed: 'Automating the tab failed', error: 'Error',
    attention: (what: string, title: string, more: number) => `${what}: ${title}${more > 0 ? ` (and ${more} more)` : ''}`,
    closeSwipe: 'Close (or swipe down)',
    cannotSaveRecipe: (why: string) => `Could not save the recipe: ${why}`,
    ph1: 'Fix a bug', ph2: 'Refactor this function', ph3: 'Write tests', ph4: 'Explain what the code does',
    rollFirst: 'Roll a riff with 🎲 first', made: (name: string) => `✨ Made ${name}`, deployFailed: 'The deploy failed',
    unknownCommand: (m: string) => `Unknown command: ${m}`,
    rollAgain: 'Roll again', makeIt: 'Make it (/riff deploy)', cancel: 'Cancel', working: 'Working...',
    rollTitle: 'Roll a random "when X, do Y" (as often as you like)',
  },
});
