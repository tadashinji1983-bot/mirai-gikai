import { Plus } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SortableTableHead } from "@/components/ui/sortable-table-head";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { routes } from "@/lib/routes";
import { BillActionsMenu } from "../../../client/components/bill-actions-menu/bill-actions-menu";
import { FeaturedToggle } from "../../../client/components/bill-list/featured-toggle";
import { OrderButtons } from "../../../client/components/bill-list/order-buttons";
import { PreviewButton } from "../../../client/components/bill-list/preview-button";
import { PublishStatusBadge } from "../../../client/components/bill-list/publish-status-badge";
import { ReviewCheckbox } from "../../../client/components/bill-list/review-checkbox";
import { ViewButton } from "../../../client/components/bill-list/view-button";
import { BILL_STATUS_CONFIG } from "../../../shared/constants/bill-config";
import type {
  BillListItem,
  BillSortConfig,
  BillStatus,
} from "../../../shared/types";
import { getBillStatusLabel } from "../../../shared/types";
import { getBills } from "../../loaders/get-bills";

function StatusBadge({
  status,
  originatingHouse,
}: {
  status: BillStatus;
  originatingHouse: BillListItem["originating_house"];
}) {
  const config = BILL_STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <div className="inline-flex items-center gap-1.5 py-1 rounded-full text-sm font-bold">
      <Icon className="h-4 w-4" />
      <span>{getBillStatusLabel(status, originatingHouse)}</span>
    </div>
  );
}

export async function BillList({
  sortConfig,
  dietSessionId,
}: {
  sortConfig: BillSortConfig;
  /** 絞り込む会期のID。未指定・null はすべての会期 */
  dietSessionId?: string | null;
}) {
  const bills = await getBills(sortConfig, dietSessionId);
  // 矢印で並べ替えられるのは、「会期を1つ選んで」「表示順の昇順」のとき
  const canReorder =
    Boolean(dietSessionId) &&
    sortConfig.field === "display_order" &&
    sortConfig.order === "asc";

  return (
    <div>
      <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="text-sm text-gray-600">
          {bills.length}件の議案
          {canReorder
            ? "（右端の矢印で並び順を変えられます。公開サイトも同じ順に並びます）"
            : "（並び順を変えるには、会期を選んでください）"}
        </div>
        <Link href={routes.billNew()}>
          <Button>
            <Plus className="h-4 w-4 mr-1" />
            新規作成
          </Button>
        </Link>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>議案名</TableHead>
              <TableHead>会期</TableHead>
              <SortableTableHead
                field="publish_status_order"
                currentField={sortConfig.field}
                currentOrder={sortConfig.order}
              >
                公開ステータス
              </SortableTableHead>
              <SortableTableHead
                field="status_order"
                currentField={sortConfig.field}
                currentOrder={sortConfig.order}
              >
                審議ステータス
              </SortableTableHead>
              <TableHead className="w-[90px] text-center">確認済み</TableHead>
              <TableHead className="w-[110px] text-center">
                書き換え済み
              </TableHead>
              {canReorder && <TableHead className="w-[90px]">並び順</TableHead>}
              <TableHead className="w-[50px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.map((bill, index) => (
              <BillRow
                key={bill.id}
                bill={bill}
                reorder={
                  canReorder
                    ? {
                        isFirst: index === 0,
                        isLast: index === bills.length - 1,
                      }
                    : null
                }
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function BillRow({
  bill,
  reorder,
}: {
  bill: BillListItem;
  reorder: { isFirst: boolean; isLast: boolean } | null;
}) {
  return (
    <TableRow>
      <TableCell className="max-w-[400px]">
        <Link
          href={routes.billEdit(bill.id) as Route}
          className="block truncate font-medium hover:underline"
        >
          {bill.name}
        </Link>
      </TableCell>
      <TableCell className="text-gray-600">
        {bill.diet_sessions?.name ?? "-"}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <PublishStatusBadge
            billId={bill.id}
            publishStatus={bill.publish_status}
          />
          <FeaturedToggle billId={bill.id} isFeatured={bill.is_featured} />
          {(bill.publish_status === "draft" ||
            bill.publish_status === "coming_soon") && (
            <PreviewButton billId={bill.id} />
          )}
          {bill.publish_status === "published" && (
            <ViewButton billId={bill.id} />
          )}
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge
          status={bill.status}
          originatingHouse={bill.originating_house}
        />
      </TableCell>
      <TableCell className="text-center">
        <ReviewCheckbox
          billId={bill.id}
          isReviewCompleted={bill.is_review_completed}
        />
      </TableCell>
      <TableCell className="text-center">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={bill.hasEditedContent}
          readOnly
          disabled
          aria-label="管理画面で文章を書き換えた"
          title="管理画面で文章を書き換えると、自動でチェックが付きます（取り込みで上書きされません）"
        />
      </TableCell>
      {reorder && (
        <TableCell>
          <OrderButtons
            billId={bill.id}
            isFirst={reorder.isFirst}
            isLast={reorder.isLast}
          />
        </TableCell>
      )}
      <TableCell>
        <BillActionsMenu billId={bill.id} billName={bill.name} />
      </TableCell>
    </TableRow>
  );
}
