import { withSiteName } from "@mirai-gikai/shared/site-settings/site-name";
import type { Metadata } from "next";
import { BillsListPage } from "@/features/bills/server/components/bills-list-page";
import type { BillsListSearchParams } from "@/features/bills/shared/utils/parse-bills-list-params";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { site_name: siteName } = await getSiteSettings();
  return {
    title: withSiteName("議案を検索する", siteName),
    description:
      "中山町議会に提出された議案を、審議状況やカテゴリから探せます。気になる議案にはAIインタビューで意見を届けられます。",
  };
}

type Props = {
  searchParams: Promise<BillsListSearchParams>;
};

export default async function BillsPage({ searchParams }: Props) {
  return <BillsListPage searchParams={await searchParams} />;
}
