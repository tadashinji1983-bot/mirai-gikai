/**
 * 議案ごとの採決状況（議員ごとの賛否）の共通ロジック。web と admin で共有する。
 * 元データは、議会だよりの「採決状況」の表。
 */

export type VoteValue = "for" | "against" | "absent" | "recused";

export const VOTE_VALUES: readonly VoteValue[] = [
  "for",
  "against",
  "absent",
  "recused",
];

export const VOTE_LABELS: Record<VoteValue, string> = {
  for: "賛成",
  against: "反対",
  absent: "欠席",
  recused: "退席",
};

/** 議会だよりの表の記号 */
export const VOTE_MARKS: Record<VoteValue, string> = {
  for: "○",
  against: "●",
  absent: "欠",
  recused: "退",
};

export function isVoteValue(value: string): value is VoteValue {
  return (VOTE_VALUES as readonly string[]).includes(value);
}

export type VoteMember = {
  id: string;
  name: string;
  /** 議長（採決に加わらない） */
  is_speaker: boolean;
};

export type MemberVote = { member_id: string; vote: string };

export type VoteSummary = {
  /** 採決に加わる議員の人数 */
  voterCount: number;
  /** 賛否が入力済みの議員の人数 */
  enteredCount: number;
  /** none=1人も未入力 / partial=一部だけ入力 / complete=全員入力済み */
  status: "none" | "partial" | "complete";
  byVote: Record<VoteValue, string[]>;
  speakerNames: string[];
};

/** 議員名簿と賛否から、集計をつくる（議長は集計に入れない） */
export function summarizeVotes(
  members: readonly VoteMember[],
  votes: readonly MemberVote[]
): VoteSummary {
  const voteByMember = new Map(votes.map((v) => [v.member_id, v.vote]));
  const voters = members.filter((m) => !m.is_speaker);
  const byVote: Record<VoteValue, string[]> = {
    for: [],
    against: [],
    absent: [],
    recused: [],
  };
  let enteredCount = 0;
  for (const m of voters) {
    const v = voteByMember.get(m.id);
    if (v && isVoteValue(v)) {
      byVote[v].push(m.name);
      enteredCount++;
    }
  }
  const status =
    enteredCount === 0
      ? "none"
      : enteredCount === voters.length
        ? "complete"
        : "partial";
  return {
    voterCount: voters.length,
    enteredCount,
    status,
    byVote,
    speakerNames: members.filter((m) => m.is_speaker).map((m) => m.name),
  };
}

/**
 * 議案ページに出す、賛否の文章。全員の賛否が入力済みのときだけ返す（未入力は null）。
 * 全員賛成: 「議員9人全員が賛成しました（議長は採決に加わりません）。」
 * それ以外: 「議員9人の賛否は、賛成7人、反対2人（○○、△△）でした（議長は…）。」
 */
export function buildVoteSentence(summary: VoteSummary): string | null {
  if (summary.status !== "complete") return null;
  const note = summary.speakerNames.length > 0 ? "（議長は採決に加わりません）" : "";
  const n = summary.voterCount;
  if (summary.byVote.for.length === n) {
    return `議員${n}人全員が賛成しました${note}。`;
  }
  const parts: string[] = [];
  for (const v of VOTE_VALUES) {
    const names = summary.byVote[v];
    if (names.length === 0) continue;
    parts.push(
      v === "for"
        ? `${VOTE_LABELS[v]}${names.length}人`
        : `${VOTE_LABELS[v]}${names.length}人（${names.join("、")}）`
    );
  }
  return `議員${n}人の賛否は、${parts.join("、")}でした${note}。`;
}

/**
 * 議会だよりの表の記号の並び（例: "○○○●欠○○○○"）を、議員の順の賛否に直す。
 * 取り込みデータの転記に使う。知らない記号はエラー。
 */
export function parseVoteMarks(marks: string): VoteValue[] {
  return [...marks.replace(/\s/g, "")].map((ch) => {
    const found = VOTE_VALUES.find((v) => VOTE_MARKS[v] === ch);
    if (!found) throw new Error(`採決状況の記号が不正です: ${ch}`);
    return found;
  });
}
