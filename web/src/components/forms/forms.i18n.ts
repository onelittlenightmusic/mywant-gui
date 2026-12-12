import { defineWords } from '@/lib/i18n';

/** The words of the forms (components/forms). */
export const formWords = defineWords({
  ja: {
    save: '保存', saveEnter: '保存 (Enter)', close: '閉じる', closeEsc: '閉じる (Esc)',
    missingRequired: (list: string) => `必須のパラメータが未入力です: ${list}`,
    recentFirst: '最近使った順',
    unreadableDate: '日時として読めません（例: 明日、土曜の朝、明日 9時）',
    newLabel: '新しいラベル',
    choice: '選択', list: '一覧', number: '数値', kind: '種類', text: '文字',
    pickFromCanvas: 'キャンバスや一覧から選ぶ', nothingToPick: '選べるものがありません',
    stopParamRef: 'Global param 参照をやめてリテラル値に戻す', useParamRef: 'Global param を参照する',
    resetDefault: '既定値に戻す', notModified: '変更されていません',
    requiredCannotRemove: '必須パラメータは削除できません', unset: 'この値を未設定に戻す',
    notEntered: '未入力', example: (v: string) => `例: ${v}`,
  },
  en: {
    save: 'Save', saveEnter: 'Save (Enter)', close: 'Close', closeEsc: 'Close (Esc)',
    missingRequired: (list: string) => `Required parameters are missing: ${list}`,
    recentFirst: 'Most recently used first',
    unreadableDate: 'Not readable as a date and time (e.g. tomorrow, Saturday morning, tomorrow 9am)',
    newLabel: 'New label',
    choice: 'Choice', list: 'List', number: 'Number', kind: 'Kind', text: 'Text',
    pickFromCanvas: 'Pick from the canvas or a list', nothingToPick: 'Nothing to pick',
    stopParamRef: 'Stop using the global param and go back to a literal value', useParamRef: 'Use a global param',
    resetDefault: 'Back to the default', notModified: 'Not changed',
    requiredCannotRemove: 'A required parameter cannot be removed', unset: 'Unset this value',
    notEntered: 'Not set', example: (v: string) => `e.g. ${v}`,
  },
});
