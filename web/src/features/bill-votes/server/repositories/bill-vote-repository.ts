import "server-only";
import type {
  MemberVote,
  VoteMember,
} from "@mirai-gikai/shared/bill-votes/votes";
import { createAdminClient } from "@mirai-gikai/supabase";

/** 会期の議員名簿（表の順） */
export async function findSessionMembers(
  dietSessionId: string
): Promise<VoteMember[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_members")
    .select("id, name, is_speaker")
    .eq("diet_session_id", dietSessionId)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Failed to fetch session members:", error);
    return [];
  }
  return (data ?? []) as VoteMember[];
}

/** 議案の議員ごとの賛否 */
export async function findBillVotes(billId: string): Promise<MemberVote[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_votes")
    .select("member_id, vote")
    .eq("bill_id", billId);
  if (error) {
    console.error("Failed to fetch bill votes:", error);
    return [];
  }
  return (data ?? []) as MemberVote[];
}

/** 会期の公開中の議案と、その賛否（表示順） */
export async function findSessionBillsWithVotes(dietSessionId: string) {
  const supabase = createAdminClient();
  const { data: bills, error } = await supabase
    .from("bills")
    .select("id, name, common_name, vote_result")
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .order("display_order", { ascending: true })
    .order("submitted_date", { ascending: false, nullsFirst: false });
  if (error || !bills) {
    if (error) console.error("Failed to fetch session bills:", error);
    return [];
  }
  if (bills.length === 0) return [];

  const { data: votes, error: voteError } = await supabase
    .from("bill_votes")
    .select("bill_id, member_id, vote")
    .in(
      "bill_id",
      bills.map((b) => b.id as string)
    );
  if (voteError) {
    console.error("Failed to fetch session votes:", voteError);
    return [];
  }
  return bills.map((b) => ({
    id: b.id as string,
    label: ((b.common_name as string | null) || (b.name as string)) as string,
    voteResult: (b.vote_result as string | null) ?? null,
    votes: (votes ?? [])
      .filter((v) => v.bill_id === b.id)
      .map((v) => ({
        member_id: v.member_id as string,
        vote: v.vote as string,
      })),
  }));
}

export async function findSessionSlugById(
  dietSessionId: string
): Promise<string | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("diet_sessions")
    .select("slug")
    .eq("id", dietSessionId)
    .maybeSingle();
  return (data?.slug as string | null) ?? null;
}
