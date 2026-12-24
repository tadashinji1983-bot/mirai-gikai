import { summarizeVotes } from "@mirai-gikai/shared/bill-votes/votes";
import Link from "next/link";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { routes } from "@/lib/routes";
import {
  findBillVotes,
  findSessionMembers,
  findSessionSlugById,
} from "../repositories/bill-vote-repository";
import { summaryLine, VoteLines } from "./vote-card-parts";

type Props = {
  billId: string;
  dietSessionId: string | null;
  voteResult: string | null;
  /** やさしい版=賛否の人数、詳しい版=賛否の議員名 */
  level: DifficultyLevelEnum;
};

/**
 * 議案ページに出す「採決の結果」。議会だよりの採決状況（議員ごとの賛否）から作る。
 * やさしい版は賛否の人数、詳しい版は賛否の議員名まで出す。
 * 結果も賛否も未入力なら、何も出さない。
 */
export async function BillVoteSummary({
  billId,
  dietSessionId,
  voteResult,
  level,
}: Props) {
  if (!dietSessionId) return null;
  const [members, votes, sessionSlug] = await Promise.all([
    findSessionMembers(dietSessionId),
    findBillVotes(billId),
    findSessionSlugById(dietSessionId),
  ]);
  const summary = summarizeVotes(members, votes);
  const hasVotes = summary.status !== "none";
  if (!voteResult && !hasVotes) return null;

  return (
    <section className="my-8 rounded-xl border border-mirai-border bg-white px-4 py-4">
      <h2 className="mb-2 text-base font-bold text-mirai-text">採決の結果</h2>
      {voteResult && (
        <p className="text-[15px] font-bold leading-relaxed">{voteResult}</p>
      )}
      {hasVotes &&
        (level === "hard" ? (
          <VoteLines summary={summary} />
        ) : (
          <p className="text-[15px] leading-relaxed text-mirai-text">
            {summaryLine(summary)}
          </p>
        ))}
      {hasVotes && sessionSlug && (
        <Link
          href={`${routes.kokkaiSessionBills(sessionSlug)}#votes`}
          className="mt-2 inline-block text-sm text-mirai-text-secondary underline"
        >
          この会期の全議案の採決状況を見る
        </Link>
      )}
    </section>
  );
}
