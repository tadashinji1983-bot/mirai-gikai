import {
  VOTE_LABELS,
  VOTE_VALUES,
  type VoteSummary,
} from "@mirai-gikai/shared/bill-votes/votes";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { buildSessionVoteRows } from "../../shared/utils/session-vote-table";
import {
  findSessionBillsWithVotes,
  findSessionMembers,
} from "../repositories/bill-vote-repository";

type Props = {
  dietSessionId: string;
  /** normal=簡単な表（結果と人数）、hard=詳しい表（議員ごと） */
  level: DifficultyLevelEnum;
};

/**
 * 議会だより記事ページの先頭に出す「採決状況」。議員ごとの賛否のデータから作る。
 * 表は読みにくいので、議案ごとのカードにする（簡単=結果と人数、詳しい=議員名まで）。
 */
export async function SessionVotesSection({ dietSessionId, level }: Props) {
  const [members, bills] = await Promise.all([
    findSessionMembers(dietSessionId),
    findSessionBillsWithVotes(dietSessionId),
  ]);
  const rows = buildSessionVoteRows(members, bills);
  if (rows.length === 0) return null;

  const speakers = members.filter((m) => m.is_speaker);

  return (
    <section id="votes" className="flex scroll-mt-20 flex-col gap-3">
      <h2 className="text-xl font-bold text-mirai-text">採決状況</h2>
      <p className="text-[13px] leading-relaxed text-mirai-text-secondary">
        議員一人ひとりがどう投票したかです（議会だよりの「採決状況」の表をもとにしています）。
        {speakers.length > 0 &&
          `議長（${speakers.map((m) => m.name).join("、")}）は、採決に加わりません。`}
      </p>
      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <article
            key={row.billId}
            className="rounded-xl border border-mirai-border bg-white px-4 py-3"
          >
            <h3 className="text-[15px] font-bold leading-snug text-mirai-text">
              {row.label}
            </h3>
            {row.voteResult && (
              <p className="mt-1 text-sm font-bold text-mirai-text">
                結果：{row.voteResult}
              </p>
            )}
            {level === "hard" ? (
              <VoteLines summary={row.summary} />
            ) : (
              <p className="mt-1 text-sm leading-relaxed text-mirai-text-secondary">
                {summaryLine(row.summary)}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

/** かんたん表示の1行: 「賛成9人／反対なし／欠席・退席なし」 */
function summaryLine(summary: VoteSummary): string {
  if (summary.status !== "complete")
    return "賛否は、まだすべては入力されていません。";
  const others = (["against", "absent", "recused"] as const)
    .filter((v) => summary.byVote[v].length > 0)
    .map(
      (v) =>
        `${VOTE_LABELS[v]}${summary.byVote[v].length}人（${summary.byVote[v].join("、")}）`
    );
  return `賛成${summary.byVote.for.length}人${others.length > 0 ? `、${others.join("、")}` : "。反対・欠席・退席はいません。"}`;
}

/** 詳しい表示: 賛成・反対・欠席・退席の議員名を、1行ずつ書く */
function VoteLines({ summary }: { summary: VoteSummary }) {
  return (
    <dl className="mt-2 flex flex-col gap-1 text-sm leading-relaxed">
      {VOTE_VALUES.map((v) => {
        const names = summary.byVote[v];
        if (v !== "for" && names.length === 0) return null;
        return (
          <div key={v} className="flex gap-2">
            <dt className="w-24 shrink-0 font-bold">
              {VOTE_LABELS[v]}（{names.length}人）
            </dt>
            <dd>
              {names.length > 0
                ? names.map((name, i) => (
                    <span key={name} className="whitespace-nowrap">
                      {name}
                      {i < names.length - 1 ? "、" : ""}
                    </span>
                  ))
                : "なし"}
            </dd>
          </div>
        );
      })}
      {summary.status !== "complete" && (
        <p className="text-xs text-mirai-text-secondary">
          ※賛否が未入力の議員がいます。
        </p>
      )}
    </dl>
  );
}
