import { ExternalLink } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ComingSoonBill } from "@/features/bills/shared/types";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { Card, CardContent } from "../ui/card";

interface ComingSoonSectionProps {
  bills: ComingSoonBill[];
}

export async function ComingSoonSection({ bills }: ComingSoonSectionProps) {
  const { dayori_url: dayoriUrl } = await getSiteSettings();
  const dayoriLink = dayoriUrl && (
    <div className="text-right text-sm text-mirai-text-secondary">
      <Link
        href={dayoriUrl as Route}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:opacity-80 inline-flex items-center gap-1"
      >
        <span>これまでの議会の内容は</span>
        <span className="underline">議会だより（中山町公式サイト）へ</span>
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );

  // 掲載予定の議案がないときは、空の「Coming soon」は出さず、議会だよりへのリンクだけ残す
  if (bills.length === 0) {
    return dayoriLink ? <section>{dayoriLink}</section> : null;
  }

  return (
    <section className="flex flex-col gap-6">
      {/* ヘッダー */}
      <div className="flex flex-col gap-2">
        <h2 className="text-[22px] font-bold text-black leading-[1.48]">
          これから掲載される議案
        </h2>
        <p className="text-xs text-mirai-text-secondary">
          みらい議会は、順次更新されていきます
        </p>
      </div>

      {/* Coming soonカードリスト */}
      <div className="flex flex-col gap-3">
        {bills.map((bill) => (
          <ComingSoonBillCard key={bill.id} bill={bill} />
        ))}
      </div>

      {/* 議会だより（町公式サイト）へのリンク */}
      {dayoriLink}
    </section>
  );
}

function ComingSoonBillCard({ bill }: { bill: ComingSoonBill }) {
  // タイトルがあればそれを表示、なければ正式名称を表示
  const displayTitle = bill.title || bill.name;
  // 正式名称（タイトルがある場合のみ別途表示）
  const officialName = bill.title ? bill.name : null;

  const content = (
    <Card
      className={`border border-black ${
        bill.shugiin_url
          ? "hover:bg-gray-50 transition-colors cursor-pointer"
          : ""
      }`}
    >
      <CardContent className="flex items-center justify-between py-4 px-5">
        <div className="flex flex-col gap-1 min-w-0 pr-3">
          <h3 className="font-bold text-base text-black leading-tight">
            {displayTitle}
          </h3>
          {officialName && (
            <p className="text-xs text-mirai-text-subtle">{officialName}</p>
          )}
        </div>
        {bill.shugiin_url && (
          <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
        )}
      </CardContent>
    </Card>
  );

  // shugiin_url がある場合は外部リンク
  if (bill.shugiin_url) {
    return (
      <Link
        href={bill.shugiin_url as Route}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {content}
      </Link>
    );
  }

  return content;
}
