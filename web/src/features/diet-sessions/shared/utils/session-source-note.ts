import { formatDateWithDots } from "@/lib/utils/date";
import type { DietSession } from "../types";

/**
 * トップページの会期カードに出す、出典の説明文。
 * 議会だよりは閉会の約2か月後に出るため、どの資料の、いつ発行分をもとに
 * 掲載しているかを明示して、日付のずれを説明する。
 * 出典の名前がない会期では null（何も出さない）。
 */
export function formatSessionSourceNote(
  session: Pick<DietSession, "source_label" | "source_published_on">
): string | null {
  const label = session.source_label?.trim();
  if (!label) return null;

  const published = session.source_published_on
    ? formatDateWithDots(session.source_published_on)
    : "";
  const issued = published ? `（${published} 発行）` : "";
  return `${label}${issued}をもとに掲載しています`;
}
