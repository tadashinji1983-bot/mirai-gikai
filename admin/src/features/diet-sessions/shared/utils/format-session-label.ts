/**
 * 管理画面の会期ボタン・選択肢に出す名前。
 * 出典（議会だより）の号が登録されていれば、あわせて表示する。
 * 例: 「9月定例会（なかやま議会だより No.39）」
 */
export function formatSessionLabel(session: {
  name: string;
  source_label?: string | null;
}): string {
  const label = session.source_label?.trim();
  return label ? `${session.name}（${label}）` : session.name;
}
