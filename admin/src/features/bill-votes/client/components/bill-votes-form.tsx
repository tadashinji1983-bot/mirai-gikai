"use client";

import {
  isVoteValue,
  VOTE_LABELS,
  VOTE_VALUES,
  type VoteValue,
} from "@mirai-gikai/shared/bill-votes/votes";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  saveBillVotes,
  saveSessionMembers,
} from "../../server/actions/save-bill-votes";
import type { BillVoteRow, SessionMember } from "../../shared/types";

type Props = {
  billId: string;
  dietSessionId: string | null;
  members: SessionMember[];
  votes: BillVoteRow[];
  voteResult: string | null;
};

export function BillVotesForm(props: Props) {
  // 議員名簿が変わったら、入力欄を作り直す
  const key = props.members.map((m) => m.id).join(",");
  return <BillVotesFormInner key={key} {...props} />;
}

function BillVotesFormInner({
  billId,
  dietSessionId,
  members,
  votes,
  voteResult,
}: Props) {
  const router = useRouter();
  const voters = members.filter((m) => !m.is_speaker);
  const speakers = members.filter((m) => m.is_speaker);

  const [result, setResult] = useState(voteResult ?? "");
  const [values, setValues] = useState<Record<string, VoteValue | "">>(() => {
    const byMember = new Map(votes.map((v) => [v.member_id, v.vote]));
    return Object.fromEntries(
      voters.map((m) => {
        const v = byMember.get(m.id);
        return [m.id, v && isVoteValue(v) ? v : ""];
      })
    );
  });
  const [voterText, setVoterText] = useState(
    voters.map((m) => m.name).join("\n")
  );
  const [speakerName, setSpeakerName] = useState(speakers[0]?.name ?? "");
  const [isPending, startTransition] = useTransition();

  const handleSaveVotes = () => {
    startTransition(async () => {
      const res = await saveBillVotes(billId, {
        vote_result: result,
        votes: values,
      });
      if (res.error) toast.error(res.error);
      else toast.success("採決状況を保存しました");
    });
  };

  const handleSaveMembers = () => {
    if (!dietSessionId) return;
    startTransition(async () => {
      const res = await saveSessionMembers(
        dietSessionId,
        billId,
        voterText,
        speakerName
      );
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("議員名簿を保存しました");
      router.refresh();
    });
  };

  const enteredCount = Object.values(values).filter((v) => v !== "").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>採決状況</CardTitle>
        <p className="text-sm text-gray-600">
          議会だよりの「採決状況」の表のとおりに入力します。全員分を入力すると、公開サイトの議案ページに賛否の文章が表示されます（未入力のあいだは表示しません）。
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {!dietSessionId ? (
          <p className="text-sm text-amber-700">
            先に、この議案の「会期」を設定して保存してください。
          </p>
        ) : (
          <>
            <div className="space-y-1 text-sm">
              <Label htmlFor="vote-result" className="font-medium">
                議決の結果
              </Label>
              <Input
                id="vote-result"
                value={result}
                onChange={(e) => setResult(e.target.value)}
                placeholder="例: 可決 ／ 認定 ／ 同意 ／ 否決"
                disabled={isPending}
                className="max-w-sm"
              />
            </div>

            {voters.length === 0 ? (
              <p className="text-sm text-amber-700">
                この会期の議員名簿が、まだ登録されていません。下の「議員名簿」を開いて登録してください。
              </p>
            ) : (
              <div className="space-y-2">
                <div className="text-sm font-medium">
                  議員ごとの賛否（{enteredCount}／{voters.length}人 入力済み）
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {voters.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-sm"
                    >
                      <label htmlFor={`vote-${m.id}`} className="font-medium">
                        {m.name}
                      </label>
                      <select
                        id={`vote-${m.id}`}
                        value={values[m.id] ?? ""}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            [m.id]: isVoteValue(e.target.value)
                              ? e.target.value
                              : "",
                          }))
                        }
                        disabled={isPending}
                        className="h-9 rounded-md border bg-white px-2 text-sm"
                      >
                        <option value="">未入力</option>
                        {VOTE_VALUES.map((v) => (
                          <option key={v} value={v}>
                            {VOTE_LABELS[v]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                {speakers.length > 0 && (
                  <p className="text-xs text-gray-500">
                    議長（{speakers.map((m) => m.name).join("、")}
                    ）は、採決に加わりません。
                  </p>
                )}
              </div>
            )}

            <Button onClick={handleSaveVotes} disabled={isPending}>
              {isPending ? "保存中..." : "採決状況を保存"}
            </Button>

            <details className="rounded-md border bg-gray-50 p-3 text-sm">
              <summary className="cursor-pointer font-medium">
                議員名簿（この会期のみ。議員が替わったときに直します）
              </summary>
              <div className="mt-3 space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="member-names" className="font-medium">
                    議員（1行に1人。議会だよりの表の順）
                  </Label>
                  <Textarea
                    id="member-names"
                    value={voterText}
                    onChange={(e) => setVoterText(e.target.value)}
                    rows={9}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="speaker-name" className="font-medium">
                    議長（採決に加わらない人）
                  </Label>
                  <Input
                    id="speaker-name"
                    value={speakerName}
                    onChange={(e) => setSpeakerName(e.target.value)}
                    disabled={isPending}
                    className="max-w-xs"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  名簿から消した議員の賛否は、すべての議案から消えます。先に、保存していない賛否は保存してください。
                </p>
                <Button
                  variant="outline"
                  onClick={handleSaveMembers}
                  disabled={isPending}
                >
                  議員名簿を保存
                </Button>
              </div>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}
