import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import {
  buildSessionVoteRows,
  formatOtherVotes,
} from "../../shared/utils/session-vote-table";
import {
  findSessionBillsWithVotes,
  findSessionMembers,
} from "../repositories/bill-vote-repository";

type Props = {
  dietSessionId: string;
  /** normal=簡単な表（結果と人数）、hard=詳しい表（議員ごと） */
  level: DifficultyLevelEnum;
};

/** 議会だより記事ページの先頭に出す「採決状況」。議員ごとの賛否のデータから表を作る。 */
export async function SessionVotesSection({ dietSessionId, level }: Props) {
  const [members, bills] = await Promise.all([
    findSessionMembers(dietSessionId),
    findSessionBillsWithVotes(dietSessionId),
  ]);
  const rows = buildSessionVoteRows(members, bills);
  if (rows.length === 0) return null;

  const voters = members.filter((m) => !m.is_speaker);
  const speakers = members.filter((m) => m.is_speaker);
  const th =
    "border border-mirai-border bg-gray-50 px-2 py-1 text-left font-bold";
  const td = "border border-mirai-border px-2 py-1";

  return (
    <section id="votes" className="flex scroll-mt-20 flex-col gap-3">
      <h2 className="text-xl font-bold text-mirai-text">採決状況</h2>
      <p className="text-[13px] leading-relaxed text-mirai-text-secondary">
        議員一人ひとりがどう投票したかの一覧です（議会だよりの「採決状況」の表をもとにしています）。
        {speakers.length > 0 &&
          `議長（${speakers.map((m) => m.name).join("、")}）は、採決に加わりません。`}
      </p>
      <div className="overflow-x-auto rounded-xl border border-mirai-border bg-white p-3">
        {level === "hard" ? (
          <>
            <table className="w-full min-w-max text-sm">
              <thead>
                <tr>
                  <th className={th}>議案</th>
                  <th className={th}>結果</th>
                  {voters.map((m) => (
                    <th
                      key={m.id}
                      className={`${th} whitespace-nowrap text-center`}
                    >
                      {m.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.billId}>
                    <td className={`${td} min-w-40 max-w-56`}>{row.label}</td>
                    <td className={`${td} whitespace-nowrap`}>
                      {row.voteResult ?? "-"}
                    </td>
                    {row.marks.map((mark, i) => (
                      <td
                        key={voters[i].id}
                        className={`${td} text-center ${mark === "●" ? "font-bold" : ""}`}
                      >
                        {mark ?? "-"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-mirai-text-secondary">
              ○賛成　●反対　欠＝欠席　退＝退席　-＝未入力（表は横にスクロールできます）
            </p>
          </>
        ) : (
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr>
                <th className={th}>議案</th>
                <th className={th}>結果</th>
                <th className={th}>賛成</th>
                <th className={th}>反対</th>
                <th className={th}>欠席・退席</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const { summary } = row;
                const absent = formatOtherVotes(summary, "absent");
                const recused = formatOtherVotes(summary, "recused");
                return (
                  <tr key={row.billId}>
                    <td className={`${td} min-w-40 max-w-56`}>{row.label}</td>
                    <td className={`${td} whitespace-nowrap`}>
                      {row.voteResult ?? "-"}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {summary.byVote.for.length}人
                    </td>
                    <td className={td}>
                      {formatOtherVotes(summary, "against")}
                    </td>
                    <td className={td}>
                      {absent === "なし" && recused === "なし"
                        ? "なし"
                        : [
                            absent !== "なし" && `欠席 ${absent}`,
                            recused !== "なし" && `退席 ${recused}`,
                          ]
                            .filter(Boolean)
                            .join("、")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
