import { withSiteName } from "@mirai-gikai/shared/site-settings/site-name";
import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { SessionVotesSection } from "@/features/bill-votes/server/components/session-votes-section";
import { getBillsByDietSession } from "@/features/bills/server/loaders/get-bills-by-diet-session";
import { DietSessionBillList } from "@/features/diet-sessions/client/components/diet-session-bill-list";
import { getDietSessionBySlug } from "@/features/diet-sessions/server/loaders/get-diet-session-by-slug";
import {
  issueShareImagePath,
  parseIssueNumber,
} from "@/features/diet-sessions/shared/utils/issue-number";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const [session, { site_name: siteName }] = await Promise.all([
    getDietSessionBySlug(slug),
    getSiteSettings(),
  ]);

  if (!session) {
    return { title: "議会の会期が見つかりません" };
  }

  const title = withSiteName(`${session.name}の議案一覧`, siteName);
  const description = `${session.name}（${session.start_date}〜${session.end_date}）に提出された議案の一覧です。`;
  // SNS共有画像は、議会だよりの号数入り（号数が分からなければサイト共通の画像）
  const shareImage = new URL(
    issueShareImagePath(parseIssueNumber(session.source_label)) ?? "/ogp.jpg",
    env.webUrl
  ).toString();

  return {
    title,
    description,
    openGraph: { title, description, images: [shareImage] },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function DietSessionBillsPage({ params }: Props) {
  const { slug } = await params;
  const session = await getDietSessionBySlug(slug);

  if (!session) {
    notFound();
  }

  const [bills, level] = await Promise.all([
    getBillsByDietSession(session.id),
    getDifficultyLevel(),
  ]);

  return (
    <div className="bg-mirai-surface-muted">
      {/* ヒーロー画像 */}
      {/* スマホは、バナー全体が見えるよう画像の縦横比のまま出す（固定の高さだと左右が切れる）。
          固定ヘッダーに隠れる分の余白を上に足し、余白はバナーに近い色にする。
          パソコンは、今までどおり高さを固定する */}
      <div className="bg-mirai-brand-teal pt-[72px] md:pt-0">
        <div className="relative aspect-[1600/570] w-full md:aspect-auto md:h-[285px]">
          {/* アップロード画像があればそれを、無ければ会期名入りの画像を自動で作って使う */}
          <Image
            src={
              session.hero_image_url ??
              `/api/og/session?slug=${encodeURIComponent(session.slug ?? slug)}&v=${encodeURIComponent(session.updated_at)}`
            }
            alt={`${session.name}の議案一覧`}
            fill
            priority
            unoptimized={!session.hero_image_url}
            className="object-contain md:object-cover"
            sizes="100vw"
            quality={85}
          />
        </div>
      </div>

      <Container className="py-8">
        <DietSessionBillList session={session} bills={bills} />
      </Container>

      {/* 会期の採決状況（議案ごとの賛否のまとめ）は、議案一覧の最下段に出す */}
      <Container className="pb-8">
        <SessionVotesSection dietSessionId={session.id} level={level} />
      </Container>

      {/* パンくずリスト */}
      <Container className="py-8">
        <nav className="flex items-center gap-2 text-[15px]">
          <Link href={routes.home()} className="text-black">
            TOP
          </Link>
          <ChevronRight className="h-5 w-5 text-black" />
          <span className="text-black">過去の議案</span>
        </nav>
      </Container>
    </div>
  );
}
