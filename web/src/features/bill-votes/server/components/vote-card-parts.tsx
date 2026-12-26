import {
  VOTE_LABELS,
  VOTE_VALUES,
  type VoteSummary,
} from "@mirai-gikai/shared/bill-votes/votes";

/** 議案ごとの採決カードで共通に使う、人数の1行と、議員名の一覧 */

/** かんたん表示の1行: 「賛成9人／反対なし／欠席・退席なし」 */
export function summaryLine(summary: VoteSummary): string {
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
export function VoteLines({ summary }: { summary: VoteSummary }) {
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
            {/* min-w-0: 名前が長く並んでも、画面の幅を超えて広がらないようにする。
                名前の途中では切れず、名前と名前の間で折り返す（inline-block）。
                ふりがな表示でも1行に固まらないよう、折り返さない指定は使わない */}
            <dd className="min-w-0 flex-1">
              {names.length > 0
                ? names.map((name, i) => (
                    <span key={name} className="inline-block">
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
