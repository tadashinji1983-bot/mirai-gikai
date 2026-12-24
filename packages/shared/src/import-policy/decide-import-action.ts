/**
 * 議会だよりのデータを取り込むとき、すでにある文章をどうするかを決める。
 *
 * - まだ無い          → insert（新しく入れる）
 * - 管理画面で直した  → keep（そのまま残す）
 * - 直していない      → overwrite（新しい内容で上書きする。確認チェックは戻す）
 *
 * 「直した」かどうかは、管理画面で文章を変えて保存したときだけ記録する日時
 * （content_edited_at）があるかどうかで決める。
 */
export type ImportAction = "insert" | "keep" | "overwrite";

export type ExistingText = {
  /** 管理画面で文章を直した日時。直していなければ null */
  content_edited_at: string | null;
};

export function decideImportAction(
  existing: ExistingText | null | undefined
): ImportAction {
  if (!existing) return "insert";
  return existing.content_edited_at ? "keep" : "overwrite";
}

/** 文章の項目のどれかが変わっていれば true（保存しただけで内容が同じなら false） */
export function hasTextChanged(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  keys: readonly string[]
): boolean {
  const norm = (v: unknown) => (v == null ? "" : String(v).trim());
  return keys.some((k) => norm(before[k]) !== norm(after[k]));
}
