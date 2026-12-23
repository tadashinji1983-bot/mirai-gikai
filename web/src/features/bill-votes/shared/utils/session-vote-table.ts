import {
  type MemberVote,
  summarizeVotes,
  VOTE_LABELS,
  VOTE_MARKS,
  VOTE_VALUES,
  type VoteMember,
  type VoteSummary,
  type VoteValue,
} from "@mirai-gikai/shared/bill-votes/votes";

export type SessionVoteBill = {
  id: string;
  /** 表に出す議案の名前 */
  label: string;
  voteResult: string | null;
  votes: MemberVote[];
};

export type SessionVoteRow = {
  billId: string;
  label: string;
  voteResult: string | null;
  summary: VoteSummary;
  /** 議員の順（議長を除く）の記号。未入力は null */
  marks: (string | null)[];
};

/**
 * 会期の採決状況の表の行をつくる。賛否が1人も入力されていない議案は、表に出さない。
 * 議員（議長を除く）の順は、members の順のまま。
 */
export function buildSessionVoteRows(
  members: readonly VoteMember[],
  bills: readonly SessionVoteBill[]
): SessionVoteRow[] {
  const voters = members.filter((m) => !m.is_speaker);
  return bills
    .map((bill) => {
      const summary = summarizeVotes(members, bill.votes);
      const byMember = new Map(bill.votes.map((v) => [v.member_id, v.vote]));
      const marks = voters.map((m) => {
        const v = byMember.get(m.id);
        return v && v in VOTE_MARKS ? VOTE_MARKS[v as VoteValue] : null;
      });
      return {
        billId: bill.id,
        label: bill.label,
        voteResult: bill.voteResult,
        summary,
        marks,
      };
    })
    .filter((row) => row.summary.status !== "none");
}

/** 簡単な表の、「反対・欠席・退席」の欄の文字。いなければ「なし」。 */
export function formatOtherVotes(
  summary: VoteSummary,
  vote: Exclude<VoteValue, "for">
): string {
  const names = summary.byVote[vote];
  return names.length === 0
    ? "なし"
    : `${names.length}人（${names.join("、")}）`;
}

export { VOTE_LABELS, VOTE_VALUES };
