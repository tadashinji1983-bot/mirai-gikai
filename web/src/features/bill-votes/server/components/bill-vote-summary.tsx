import {
  buildVoteSentence,
  summarizeVotes,
} from "@mirai-gikai/shared/bill-votes/votes";
import Link from "next/link";
import { routes } from "@/lib/routes";
import {
  findBillVotes,
  findSessionMembers,
  findSessionSlugById,
} from "../repositories/bill-vote-repository";

type Props = {
  billId: string;
  dietSessionId: string | null;
  voteResult: string | null;
};

/**
 * 議案ページに出す「採決の結果」。議会だよりの採決状況（議員ごとの賛否）から文章を作る。
 * 結果も賛否も未入力なら、何も出さない。
 */
export async function BillVoteSummary({
  billId,
  dietSessionId,
  voteResult,
}: Props) {
  if (!dietSessionId) return null;
  const [members, votes, sessionSlug] = await Promise.all([
    findSessionMembers(dietSessionId),
    findBillVotes(billId),
    findSessionSlugById(dietSessionId),
  ]);
  const sentence = buildVoteSentence(summarizeVotes(members, votes));
  if (!voteResult && !sentence) return null;

  return (
    <section className="my-8 rounded-xl border border-mirai-border bg-white px-4 py-4">
      <h2 className="mb-2 text-base font-bold text-mirai-text">採決の結果</h2>
      {voteResult && (
        <p className="text-[15px] font-bold leading-relaxed">{voteResult}</p>
      )}
      {sentence && (
        <p className="text-[15px] leading-relaxed text-mirai-text">
          {sentence}
        </p>
      )}
      {sentence && sessionSlug && (
        <Link
          href={`${routes.kokkaiSessionDayori(sessionSlug)}#votes`}
          className="mt-2 inline-block text-sm text-mirai-text-secondary underline"
        >
          議員ごとの賛否を見る
        </Link>
      )}
    </section>
  );
}
