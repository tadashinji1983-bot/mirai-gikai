import "server-only";
import { getDietSessionById } from "@/features/diet-sessions/server/loaders/get-diet-session-by-id";
import { parseIssueNumber } from "@/features/diet-sessions/shared/utils/issue-number";
import { env } from "@/lib/env";
import type { Bill } from "../../shared/types";
import { resolveBillShareImageUrl } from "../../shared/utils/bill-share-image";

/**
 * 議案ページのSNS共有画像のURL。
 * 議案に専用画像が無いときは、議案が載った議会だよりの号数入りの画像にする。
 */
export async function getBillShareImageUrl(
  bill:
    | Pick<Bill, "share_thumbnail_url" | "thumbnail_url" | "diet_session_id">
    | null
    | undefined
): Promise<string> {
  const session = bill?.diet_session_id
    ? await getDietSessionById(bill.diet_session_id)
    : null;
  return resolveBillShareImageUrl(
    bill,
    env.webUrl,
    parseIssueNumber(session?.source_label)
  );
}
