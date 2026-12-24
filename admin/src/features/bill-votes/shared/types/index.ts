import type { VoteValue } from "@mirai-gikai/shared/bill-votes/votes";

export type SessionMember = {
  id: string;
  diet_session_id: string;
  name: string;
  is_speaker: boolean;
  sort_order: number;
};

export type BillVoteRow = { member_id: string; vote: string };

/** 画面から送る、議員ごとの賛否。"" は未入力 */
export type BillVotesInput = {
  vote_result: string;
  /** キーは議員（session_members）の ID */
  votes: Record<string, VoteValue | "">;
};
