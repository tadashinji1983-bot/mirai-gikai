"use server";

import { isVoteValue } from "@mirai-gikai/shared/bill-votes/votes";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { trimOrNull } from "@/lib/utils/normalize-string";
import type { BillVotesInput } from "../../shared/types";
import { parseMemberNames } from "../../shared/utils/parse-member-names";
import {
  replaceBillVotes,
  replaceSessionMembers,
} from "../repositories/bill-vote-repository";

const MAX_RESULT = 30;

/** 議案の採決状況（議決の結果と、議員ごとの賛否）を保存する */
export async function saveBillVotes(billId: string, input: BillVotesInput) {
  try {
    await requireAdmin();
    const result = trimOrNull(input.vote_result);
    if (result && result.length > MAX_RESULT) {
      return { error: `議決の結果は${MAX_RESULT}文字以内にしてください` };
    }
    const votes = Object.entries(input.votes)
      .filter(([, v]) => v !== "")
      .map(([member_id, v]) => ({ member_id, vote: v as string }));
    if (votes.some((v) => !isVoteValue(v.vote))) {
      return { error: "賛否の値が正しくありません" };
    }
    await replaceBillVotes(billId, result, votes);
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
    revalidatePath(routes.billEdit(billId));
    return { success: true };
  } catch (error) {
    console.error("Save bill votes error:", error);
    return {
      error: getErrorMessage(error, "採決状況の保存中にエラーが発生しました"),
    };
  }
}

/** 会期の議員名簿を保存する。voterText は1行に1人、speaker は議長の名前 */
export async function saveSessionMembers(
  dietSessionId: string,
  billId: string,
  voterText: string,
  speaker: string
) {
  try {
    await requireAdmin();
    const names = parseMemberNames(voterText);
    const speakerName = speaker.trim();
    if (names.length === 0) {
      return { error: "議員の名前を1人以上入力してください" };
    }
    if (speakerName && names.includes(speakerName)) {
      return { error: "議長と同じ名前が、議員にも入っています" };
    }
    await replaceSessionMembers(dietSessionId, names, speakerName);
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
    revalidatePath(routes.billEdit(billId));
    return { success: true };
  } catch (error) {
    console.error("Save session members error:", error);
    return {
      error: getErrorMessage(error, "議員名簿の保存中にエラーが発生しました"),
    };
  }
}
