import "server-only";

import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getPastDietSessions } from "@/features/diet-sessions/server/loaders/get-past-diet-sessions";
import type { SluggedDietSession } from "@/features/diet-sessions/shared/types";
import { countArticlesByDietSessionId } from "@/features/session-articles/server/repositories/session-article-repository";
import { getPublishedBillCount } from "./get-published-bill-count";

export type PastSessionWithBillCount = {
  session: SluggedDietSession;
  billCount: number;
  /** 議会だより記事の数（未指定は0件） */
  articleCount?: number;
};

/**
 * 過去の会期と、各会期の公開議案数を取得する。
 * 前回の国会セクションに出す直近の会期も、一覧の先頭に含める（デザイン通り）。
 * 公開議案も議会だより記事も0件の会期は、リンク先が空になるため除外する。
 */
export async function getPastSessionsWithBillCount(): Promise<
  PastSessionWithBillCount[]
> {
  const [sessions, difficultyLevel] = await Promise.all([
    getPastDietSessions(),
    getDifficultyLevel(),
  ]);
  const counts = await Promise.all(
    sessions.map(async (session) => ({
      billCount: await getPublishedBillCount(session.id, difficultyLevel),
      articleCount: await countArticlesByDietSessionId(session.id),
    }))
  );

  return sessions
    .map((session, i) => ({ session, ...counts[i] }))
    .filter(({ billCount, articleCount }) => billCount > 0 || articleCount > 0);
}
