/** 一覧の絞り込みで使う「すべての会期」を表す値（URL の ?session=all） */
export const ALL_SESSIONS = "all";

type SessionLike = { id: string; is_active: boolean };

/**
 * URL の ?session= から、絞り込む会期のIDを決める。
 * - "all" → null（すべての会期）
 * - 存在する会期のID → そのID
 * - 指定なし・存在しないID → 表示中の会期。表示中の会期がなければ null（すべて）
 */
export function resolveSessionFilter(
  param: string | undefined,
  sessions: SessionLike[]
): string | null {
  if (param === ALL_SESSIONS) return null;
  if (param && sessions.some((s) => s.id === param)) return param;
  return sessions.find((s) => s.is_active)?.id ?? null;
}
