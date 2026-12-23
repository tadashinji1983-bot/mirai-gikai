import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import type { BillVoteRow, SessionMember } from "../../shared/types";

export async function findSessionMembers(
  dietSessionId: string
): Promise<SessionMember[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_members")
    .select("*")
    .eq("diet_session_id", dietSessionId)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(`議員名簿の取得に失敗しました: ${error.message}`);
  return (data ?? []) as SessionMember[];
}

export async function findBillVotes(billId: string): Promise<BillVoteRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_votes")
    .select("member_id, vote")
    .eq("bill_id", billId);
  if (error) throw new Error(`採決状況の取得に失敗しました: ${error.message}`);
  return (data ?? []) as BillVoteRow[];
}

export async function findBillVoteResult(
  billId: string
): Promise<string | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("vote_result")
    .eq("id", billId)
    .single();
  if (error)
    throw new Error(`議決の結果の取得に失敗しました: ${error.message}`);
  return (data?.vote_result as string | null) ?? null;
}

/**
 * 議員名簿を保存する。同じ名前の議員は ID を保つ（賛否の記録を消さないため）。
 * 名簿から消した議員は、その賛否の記録も一緒に消える。
 * names は議員（議長を除く）、speaker は議長の名前（空なら議長なし）。
 */
export async function replaceSessionMembers(
  dietSessionId: string,
  names: string[],
  speaker: string
) {
  const supabase = createAdminClient();
  const existing = await findSessionMembers(dietSessionId);
  const byName = new Map(existing.map((m) => [m.name, m]));

  const wanted = [
    ...names.map((name) => ({ name, is_speaker: false })),
    ...(speaker ? [{ name: speaker, is_speaker: true }] : []),
  ];
  const wantedNames = new Set(wanted.map((w) => w.name));

  for (const m of existing) {
    if (wantedNames.has(m.name)) continue;
    const { error } = await supabase
      .from("session_members")
      .delete()
      .eq("id", m.id);
    if (error) throw new Error(`議員の削除に失敗しました: ${error.message}`);
  }

  for (const [index, w] of wanted.entries()) {
    const sort_order = (index + 1) * 10;
    const current = byName.get(w.name);
    if (current) {
      const { error } = await supabase
        .from("session_members")
        .update({ is_speaker: w.is_speaker, sort_order })
        .eq("id", current.id);
      if (error) throw new Error(`議員の更新に失敗しました: ${error.message}`);
    } else {
      const { error } = await supabase
        .from("session_members")
        .insert({ diet_session_id: dietSessionId, ...w, sort_order });
      if (error) throw new Error(`議員の追加に失敗しました: ${error.message}`);
    }
  }
}

/** 議案の賛否と議決の結果を保存する（賛否は、選ばれたものだけを置き換える） */
export async function replaceBillVotes(
  billId: string,
  voteResult: string | null,
  votes: { member_id: string; vote: string }[]
) {
  const supabase = createAdminClient();
  const { error: delError } = await supabase
    .from("bill_votes")
    .delete()
    .eq("bill_id", billId);
  if (delError) {
    throw new Error(`採決状況の更新に失敗しました: ${delError.message}`);
  }
  if (votes.length > 0) {
    const { error } = await supabase
      .from("bill_votes")
      .insert(votes.map((v) => ({ bill_id: billId, ...v })));
    if (error)
      throw new Error(`採決状況の保存に失敗しました: ${error.message}`);
  }
  const { error: resultError } = await supabase
    .from("bills")
    .update({ vote_result: voteResult })
    .eq("id", billId);
  if (resultError) {
    throw new Error(`議決の結果の保存に失敗しました: ${resultError.message}`);
  }
}
