"use client";

import {
  BILL_PROPOSAL_TYPE_LABELS,
  type BillProposalType,
} from "@mirai-gikai/shared/bill-proposal-type/labels";
import { AlertTriangle } from "lucide-react";
import type { Control } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ARTICLE_KIND_LABELS,
  type BillArticleKind,
  type BillStatus,
  type OriginatingHouse,
} from "@/features/bills/shared/types";
import type { DietSession } from "@/features/diet-sessions/shared/types";
import type { BillCreateInput } from "../../shared/types";
import { shouldAutoCloseInterviewOnBillStatus } from "../../shared/utils/should-auto-close-interview";
import { ShareImageGenerator } from "./share-image-generator";
import { ThumbnailUpload } from "./thumbnail-upload";

const BILL_STATUS_OPTIONS: Array<{ value: BillStatus; label: string }> = [
  { value: "preparing", label: "準備中" },
  { value: "in_originating_house", label: "委員会等で審査中" },
  { value: "introduced", label: "提出済み" },
  { value: "in_receiving_house", label: "本会議審議中" },
  { value: "enacted", label: "可決（認定・同意を含む）" },
  { value: "rejected", label: "否決" },
];

// 町議会は一院制のため、選択肢は「中山町議会」のみ（内部の値は HR を使う）
const ORIGINATING_HOUSE_OPTIONS: { value: OriginatingHouse; label: string }[] =
  [{ value: "HR", label: "中山町議会" }];

// Select は空文字を値にできないため、未設定はこの値で表す
const PROPOSAL_TYPE_UNSET_VALUE = "unset";

const PROPOSAL_TYPE_OPTIONS = Object.entries(BILL_PROPOSAL_TYPE_LABELS).map(
  ([value, label]) => ({
    value: value as BillProposalType,
    label,
  })
);

const ARTICLE_KIND_OPTIONS = Object.entries(ARTICLE_KIND_LABELS).map(
  ([value, label]) => ({
    value: value as BillArticleKind,
    label,
  })
);

interface BillFormFieldsProps {
  control: Control<BillCreateInput>;
  billId?: string;
  dietSessions: DietSession[];
  shareImageDefaultTitle?: string;
}

export function BillFormFields({
  control,
  billId,
  dietSessions,
  shareImageDefaultTitle,
}: BillFormFieldsProps) {
  return (
    <>
      <FormField
        control={control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>議案名 *</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormDescription>
              議案の正式名称を入力してください（最大200文字）
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="common_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>通称</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value || ""}
                placeholder="学校給食費の無償化"
              />
            </FormControl>
            <FormDescription>
              報道などで使われる呼び名です。議案ページに表示され、通称で検索した人にも見つかりやすくなります（最大100文字）
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="status"
        render={({ field }) => (
          <FormItem>
            <FormLabel>ステータス *</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="ステータスを選択" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {BILL_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription>現在の審議状況を選択してください</FormDescription>
            {shouldAutoCloseInterviewOnBillStatus(field.value) && (
              <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded flex items-start gap-2">
                <AlertTriangle className="size-4 mt-0.5 shrink-0" />
                <span>
                  保存すると、この議案に紐づく公開中のインタビューは自動でクローズされます。
                </span>
              </p>
            )}
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="submitted_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>提出日 *</FormLabel>
            <FormControl>
              <Input type="date" {...field} />
            </FormControl>
            <FormDescription>
              議案が提出された日を設定してください
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="diet_session_id"
        render={({ field }) => (
          <FormItem>
            <FormLabel>会期</FormLabel>
            <Select
              onValueChange={field.onChange}
              value={field.value ?? undefined}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="会期を選択" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {dietSessions.map((session) => (
                  <SelectItem key={session.id} value={session.id}>
                    {session.name}（{session.start_date}〜{session.end_date}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription>
              議案が提出された会期（定例会・臨時会）を選択してください
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="status_note"
        render={({ field }) => (
          <FormItem>
            <FormLabel>ステータス備考</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value || ""}
                className="min-h-[100px]"
              />
            </FormControl>
            <FormDescription>
              審議状況の詳細や補足情報を入力してください（最大500文字）
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="shugiin_url"
        render={({ field }) => (
          <FormItem>
            <FormLabel>出典URL（議会だより等）</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value || ""}
                placeholder="https://（町公式サイトの議会だよりPDFなど）"
              />
            </FormControl>
            <FormDescription>
              この議案の出典（議会だよりPDFなど）のURLを入力してください（「これから掲載される議案」表示時に外部リンクとして使用）
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="is_featured"
        render={({ field }) => (
          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <div className="space-y-1 leading-none">
              <FormLabel>注目の議案</FormLabel>
              <FormDescription>
                トップページなどで優先的に表示されます
              </FormDescription>
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="is_review_completed"
        render={({ field }) => (
          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <div className="space-y-1 leading-none">
              <FormLabel>内容を確認しました</FormLabel>
              <FormDescription>
                入れて保存すると、公開サイトに出ます。外して保存すると、公開中の議案は下書きに戻ります。議会だよりの取り込みで、この議案の説明文が新しい内容に上書きされると、チェックが外れて下書きに戻ります（説明文を直して保存した議案は、上書きされません）。
              </FormDescription>
            </div>
          </FormItem>
        )}
      />

      <details className="rounded-md border bg-gray-50 p-4">
        <summary className="cursor-pointer text-sm font-medium">
          詳細設定（ふだんは変更しなくて大丈夫です）
        </summary>
        <div className="mt-4 space-y-6">
          <FormField
            control={control}
            name="originating_house"
            render={({ field }) => (
              <FormItem>
                <FormLabel>議会 *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="議会を選択" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ORIGINATING_HOUSE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  「中山町議会」を選んでください（町議会は一院制のため、選択肢は1つです）
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="proposal_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>議案の種類</FormLabel>
                <Select
                  onValueChange={(value) =>
                    field.onChange(
                      PROPOSAL_TYPE_OPTIONS.find((o) => o.value === value)
                        ?.value ?? null
                    )
                  }
                  value={field.value ?? PROPOSAL_TYPE_UNSET_VALUE}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={PROPOSAL_TYPE_UNSET_VALUE}>
                      未設定
                    </SelectItem>
                    {PROPOSAL_TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  町長（執行部）の提出か、議員の提出かを選択してください。未設定の場合は公開サイトや速報画像に表示しません
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="thumbnail_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>サムネイル画像</FormLabel>
                <FormControl>
                  <ThumbnailUpload
                    value={field.value}
                    onChange={field.onChange}
                    billId={billId}
                  />
                </FormControl>
                <FormDescription>
                  議案のサムネイル画像を設定してください（任意）
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="share_thumbnail_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>シェア用OGP画像</FormLabel>
                <FormControl>
                  <ThumbnailUpload
                    value={field.value}
                    onChange={field.onChange}
                    billId={billId}
                    storagePrefix="share"
                  />
                </FormControl>
                <FormDescription>
                  Twitter等のSNSでシェアされた際に表示される画像を設定してください（任意）。設定しない場合はサムネイル画像が使用されます。
                </FormDescription>
                <FormMessage />
                {billId && shareImageDefaultTitle !== undefined && (
                  <ShareImageGenerator
                    billId={billId}
                    defaultTitle={shareImageDefaultTitle}
                    onGenerated={field.onChange}
                  />
                )}
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value || ""}
                    placeholder="r7-12-gian-1-議案名"
                  />
                </FormControl>
                <FormDescription>
                  コンテンツ同期用の識別子です（最大200文字）
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="article_kind"
            render={({ field }) => (
              <FormItem>
                <FormLabel>記事の種別</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="記事の種別を選択" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ARTICLE_KIND_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  AI自動生成版は、人のレビューを経ていない記事として表示されます。レビュー後に通常版へ戻す場合は「記事レビュー完了」もオンにしてください
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="knowledge_source"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ナレッジソース</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    placeholder="議案の補足情報などを入力"
                    className="min-h-[200px] resize-y"
                  />
                </FormControl>
                <FormDescription>
                  AIインタビュー（常時参照）と、AIチャット（下のトグルで参照可否を切替）で使われる補足情報です。最大40,000文字。
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="use_knowledge_source_in_chat"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>AIチャットでもナレッジソースを使用する</FormLabel>
                  <FormDescription>
                    ONにすると、議案ページのAIチャットのシステムプロンプトに上のナレッジソースが追加されます。AIインタビューでは常に使用されます。
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
        </div>
      </details>
    </>
  );
}
