import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BillVotesForm } from "@/features/bill-votes/client/components/bill-votes-form";
import { getBillVotesEditData } from "@/features/bill-votes/server/loaders/get-bill-votes-edit-data";
import { BillContentsEditForm } from "@/features/bills-edit/client/components/bill-contents-edit-form";
import { BillEditForm } from "@/features/bills-edit/client/components/bill-edit-form";
import { BillTagsForm } from "@/features/bills-edit/client/components/bill-tags-form";
import { BillVideosForm } from "@/features/bills-edit/client/components/bill-videos-form";
import { BreakingNewsImageGenerator } from "@/features/bills-edit/client/components/breaking-news-image-generator";
import { getBillById } from "@/features/bills-edit/server/loaders/get-bill-by-id";
import { getBillContents } from "@/features/bills-edit/server/loaders/get-bill-contents";
import { getBillTagIds } from "@/features/bills-edit/server/loaders/get-bill-tag-ids";
import { getBillVideos } from "@/features/bills-edit/server/loaders/get-bill-videos";
import { toBreakingNewsStance } from "@/features/bills-edit/shared/utils/breaking-news-image";
import { loadDietSessions } from "@/features/diet-sessions/server/loaders/load-diet-sessions";
import { StanceForm } from "@/features/mirai-stance/client/components/stance-form";
import { getStanceByBillId } from "@/features/mirai-stance/server/loaders/get-stance-by-bill-id";
import { SupplementaryResolutionForms } from "@/features/supplementary-resolution/client/components/supplementary-resolution-forms";
import { getSupplementaryResolutionsByBillId } from "@/features/supplementary-resolution/server/loaders/get-supplementary-resolutions-by-bill-id";
import { loadTags } from "@/features/tags/server/loaders/load-tags";
import { routes } from "@/lib/routes";

interface BillEditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function BillEditPage({ params }: BillEditPageProps) {
  const { id } = await params;
  const [
    bill,
    stance,
    supplementaryResolutions,
    allTags,
    selectedTagIds,
    dietSessions,
    contents,
    videos,
  ] = await Promise.all([
    getBillById(id),
    getStanceByBillId(id),
    getSupplementaryResolutionsByBillId(id),
    loadTags(),
    getBillTagIds(id),
    loadDietSessions(),
    getBillContents(id),
    getBillVideos(id),
  ]);

  if (!bill) {
    notFound();
  }

  const voteData = await getBillVotesEditData(bill.id, bill.diet_session_id);

  const normalTitle = contents.find(
    (content) => content.difficulty_level === "normal"
  )?.title;

  return (
    <div>
      <div className="mb-6">
        <Link
          href={routes.bills()}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          議案一覧に戻る
        </Link>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">議案編集</h1>
        <p className="text-gray-600 mt-1">{bill.name}</p>
      </div>

      <div className="space-y-6">
        {/* 1. 説明文（いちばんよく編集するので最初に置く） */}
        <BillContentsEditForm bill={bill} billContents={contents} />

        {/* 2. 採決状況（議会だよりの表のとおりに入力） */}
        <BillVotesForm
          billId={bill.id}
          dietSessionId={bill.diet_session_id}
          members={voteData.members}
          votes={voteData.votes}
          voteResult={voteData.voteResult}
        />

        {/* 3. 基本情報（名称・状態・日付など） */}
        <BillEditForm
          bill={bill}
          dietSessions={dietSessions}
          shareImageDefaultTitle={normalTitle || bill.name}
        />

        {/* 4. そのほかの設定。ふだんは閉じておく */}
        <details className="rounded-lg border bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium">
            そのほかの設定（スタンス・付帯決議・動画・タグ・速報画像）
          </summary>
          <div className="mt-4 space-y-6">
            <StanceForm
              billId={bill.id}
              stance={stance}
              billStatus={bill.status}
            />
            <SupplementaryResolutionForms
              billId={bill.id}
              resolutions={supplementaryResolutions}
            />
            <BillVideosForm billId={bill.id} videos={videos} />
            <BillTagsForm
              billId={bill.id}
              allTags={allTags}
              selectedTagIds={selectedTagIds}
            />
            <BreakingNewsImageGenerator
              billId={bill.id}
              originatingHouse={bill.originating_house}
              proposalType={bill.proposal_type}
              defaultTitle={normalTitle || bill.name}
              publishedStance={toBreakingNewsStance(stance, new Date())}
            />
          </div>
        </details>
      </div>
    </div>
  );
}
