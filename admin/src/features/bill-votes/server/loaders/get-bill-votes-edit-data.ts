import "server-only";

import {
  findBillVoteResult,
  findBillVotes,
  findSessionMembers,
} from "../repositories/bill-vote-repository";

/** 議案の編集画面に出す、議員名簿・賛否・議決の結果 */
export async function getBillVotesEditData(
  billId: string,
  dietSessionId: string | null
) {
  const [members, votes, voteResult] = await Promise.all([
    dietSessionId ? findSessionMembers(dietSessionId) : Promise.resolve([]),
    findBillVotes(billId),
    findBillVoteResult(billId),
  ]);
  return { members, votes, voteResult };
}
