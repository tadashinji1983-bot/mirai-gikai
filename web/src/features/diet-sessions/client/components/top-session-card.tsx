import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { routes } from "@/lib/routes";
import { formatDateWithDots } from "@/lib/utils/date";
import type { DietSession } from "../../shared/types";
import { formatSessionSourceNote } from "../../shared/utils/session-source-note";
import { isSessionOpen } from "../../shared/utils/session-status";
import { VisitorGuideToggle } from "./visitor-guide-toggle";

type TopSessionCardProps = {
  /** トップに出す会期（管理画面で「アクティブ」にした会期）。 */
  session: DietSession;
  /** この会期の公開済みの議案数。 */
  billCount: number;
  /** この会期の議会だより記事の数。0 のときは、記事へのリンクを出さない。 */
  articleCount?: number;
  /** 日本時刻。開会中の表示の判定に使う。 */
  now: Date;
};

/**
 * トップページの会期カード。
 *
 * 議会だよりは閉会の約2か月後に出るため、今日の日付で会期の状態を決めず、
 * 管理画面で選んだ会期の名前・期間・議案数・出典（号数と発行日）を見せる。
 * 「開会中」の表示は小さく残し、押すと傍聴案内が開く。
 */
export function TopSessionCard({
  session,
  billCount,
  articleCount = 0,
  now,
}: TopSessionCardProps) {
  const sourceNote = formatSessionSourceNote(session);

  return (
    <Container className="pt-24 md:pt-5">
      <div className="flex flex-col gap-3 rounded-2xl bg-mirai-light-gradient px-5 py-5">
        <VisitorGuideToggle
          isOpen={isSessionOpen(session, now)}
          guide={session.visitor_guide}
        />

        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold">{session.name}</h1>
          <p className="text-[13px] font-bold text-mirai-text-secondary">
            {formatDateWithDots(session.start_date)} -{" "}
            {formatDateWithDots(session.end_date)}
            {billCount > 0 && `・議案 ${billCount}件`}
          </p>
        </div>

        {sourceNote && (
          <p className="text-xs text-mirai-text-secondary">{sourceNote}</p>
        )}

        {/* 会期の議案を、注目の選択に関係なく、全件見られるようにする */}
        {session.slug && billCount > 0 && (
          <Link
            href={routes.kokkaiSessionBills(session.slug) as Route}
            className="inline-flex items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-[15px] font-bold text-mirai-text shadow-sm hover:opacity-80"
          >
            <span>この会期の議案をすべて見る（{billCount}件）</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        )}

        {/* 議会だよりの記事（一般質問・委員会の活動・特集など） */}
        {session.slug && articleCount > 0 && (
          <Link
            href={routes.kokkaiSessionDayori(session.slug) as Route}
            className="inline-flex items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-[15px] font-bold text-mirai-text shadow-sm hover:opacity-80"
          >
            <span>議会だよりの記事を見る（{articleCount}件）</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        )}
      </div>
    </Container>
  );
}
