import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { formatSessionPeriod } from "@/features/diet-sessions/shared/utils/format-session-period";
import { routes } from "@/lib/routes";
import type { PastSessionWithBillCount } from "../loaders/get-past-sessions-with-bill-count";

interface PastSessionListProps {
  sessions: PastSessionWithBillCount[];
}

export function PastSessionList({ sessions }: PastSessionListProps) {
  if (sessions.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4 not-first:border-t not-first:border-gray-300 not-first:pt-8">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[22px] font-bold leading-[1.48] text-black">
          過去の会期一覧
        </h3>
        <p className="text-xs font-medium text-mirai-text">
          会期ごとの提出議案と、議会だよりの記事を見られます
        </p>
      </div>

      <ul className="flex flex-col divide-y-[0.5px] divide-mirai-border overflow-hidden rounded-2xl border-[0.5px] border-mirai-text-placeholder bg-white">
        {sessions.map(({ session, billCount, articleCount = 0 }) => (
          <li key={session.id} className="flex flex-col">
            <Link
              href={routes.kokkaiSessionBills(session.slug) as Route}
              className="flex items-center gap-3 px-4 py-3.5 text-mirai-text transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-bold leading-normal">
                  {session.start_date.slice(0, 4)}年 {session.name}
                </span>
                <span className="text-xs font-medium text-mirai-text-muted">
                  {formatSessionPeriod(session.start_date, session.end_date)}
                  {session.source_label && ` ／ ${session.source_label}`}
                </span>
              </div>
              <span className="shrink-0 text-[13px] font-bold text-mirai-text-secondary">
                {billCount}件
              </span>
              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-gray-600" />
            </Link>
            {articleCount > 0 && (
              <Link
                href={routes.kokkaiSessionDayori(session.slug) as Route}
                className="flex items-center justify-between gap-2 px-4 pb-3.5 text-[13px] font-bold text-primary-accent hover:underline"
              >
                <span>議会だよりの記事を見る（{articleCount}件）</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
