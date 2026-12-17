import type { DietSession } from "../types";

/**
 * 今日が会期の期間内（開始日〜終了日、両端を含む）かどうか。
 *
 * 日付は日単位で比べ、時刻は見ない。会期は日付で告知されるため。
 * `now` は、呼び出し側が日本時刻に直した Date を渡す（getJapanTime）。
 */
export function isSessionOpen(
  session: Pick<DietSession, "start_date" | "end_date">,
  now: Date
): boolean {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = toDayStart(session.start_date);
  const end = toDayStart(session.end_date);
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return start <= today && today <= end;
}

/** "YYYY-MM-DD" を、その日の0時（UTC基準）のミリ秒にする。読めなければ NaN。 */
function toDayStart(dateString: string): number {
  const [y, m, d] = dateString.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return Number.NaN;
  return Date.UTC(y, m - 1, d);
}
