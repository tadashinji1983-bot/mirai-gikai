import type { Metadata } from "next";
import { BillsListPage } from "@/features/bills/server/components/bills-list-page";
import type { BillsListSearchParams } from "@/features/bills/shared/utils/parse-bills-list-params";

export const metadata: Metadata = {
  title: "議案を検索する | みらい議会＠中山町",
  description:
    "中山町議会に提出された議案を、審議状況やカテゴリから探せます。気になる議案にはAIインタビューで意見を届けられます。",
};

type Props = {
  searchParams: Promise<BillsListSearchParams>;
};

export default async function BillsPage({ searchParams }: Props) {
  return <BillsListPage searchParams={await searchParams} />;
}
