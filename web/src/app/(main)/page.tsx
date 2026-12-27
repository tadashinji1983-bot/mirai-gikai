import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { About } from "@/components/top/about";
import { ComingSoonSection } from "@/components/top/coming-soon-section";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillDisclaimer } from "@/features/bills/client/components/bill-detail/bill-disclaimer";
import { BillSearchOverlay } from "@/features/bills/client/components/bill-search-overlay";
import { BillsByTagSection } from "@/features/bills/server/components/bills-by-tag-section";
import { CategoryTabs } from "@/features/bills/server/components/category-tabs";
import { FeaturedBillSection } from "@/features/bills/server/components/featured-bill-section";
import { InterviewOpenBillSection } from "@/features/bills/server/components/interview-open-bill-section";
import { PastSessionList } from "@/features/bills/server/components/past-session-list";
import { PreviousSessionSection } from "@/features/bills/server/components/previous-session-section";
import { getBillSearchData } from "@/features/bills/server/loaders/get-bill-search-data";
import { loadHomeData } from "@/features/bills/server/loaders/load-home-data";
import { countPublishedBillsByDietSession } from "@/features/bills/server/repositories/bill-repository";
import type { BillWithContent } from "@/features/bills/shared/types";
import { chatBillName } from "@/features/bills/shared/utils/chat-bill-name";
import { pickHomeSections } from "@/features/bills/shared/utils/pick-home-sections";
import { HomeChatClient } from "@/features/chat/client/components/home-chat-client";
import { getChatSettings } from "@/features/chat/server/loaders/get-chat-settings";
import { TopSessionCard } from "@/features/diet-sessions/client/components/top-session-card";
import { getActiveDietSession } from "@/features/diet-sessions/server/loaders/get-active-diet-session";
import {
  issueShareImagePath,
  parseIssueNumber,
} from "@/features/diet-sessions/shared/utils/issue-number";
import { FeaturedArticlesSection } from "@/features/session-articles/server/components/featured-articles-section";
import {
  countArticlesByDietSessionId,
  findFeaturedArticlesByDietSessionId,
} from "@/features/session-articles/server/repositories/session-article-repository";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { env } from "@/lib/env";
import { getJapanTime } from "@/lib/utils/date";

/**
 * トップページのSNS共有画像は、表示中の会期の議会だより号数入りにする。
 * 号数が分からないときは、サイト共通の画像（layout の設定）のまま。
 */
export async function generateMetadata(): Promise<Metadata> {
  const [activeSession, settings] = await Promise.all([
    getActiveDietSession(),
    getSiteSettings(),
  ]);
  const siteName = settings.site_name;
  const siteDescription = settings.site_description;
  const path = issueShareImagePath(
    parseIssueNumber(activeSession?.source_label)
  );
  if (!path) return {};

  const image = new URL(path, env.webUrl).toString();
  return {
    openGraph: {
      title: siteName,
      description: siteDescription,
      siteName: siteName,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${siteName}のOGPイメージ`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description: siteDescription,
      images: [image],
    },
  };
}

/** カテゴリタブの「注目」から飛ばす先。 */
const FEATURED_ANCHOR = "featured";

export default async function Home() {
  const japanTime = getJapanTime();
  // ゆくゆくタグ機能がマージされたらBFFに統合する
  const [
    {
      billsByTag,
      featuredBills,
      interviewOpenBills,
      comingSoonBills,
      previousSessionData,
      pastSessions,
    },
    activeSession,
    currentDifficulty,
    searchData,
    { enabled: chatEnabled },
  ] = await Promise.all([
    loadHomeData(),
    getActiveDietSession(),
    getDifficultyLevel(),
    getBillSearchData(),
    getChatSettings(),
  ]);

  const sessionArticleCount = activeSession
    ? await countArticlesByDietSessionId(activeSession.id)
    : 0;
  const featuredArticles = activeSession
    ? await findFeaturedArticlesByDietSessionId(activeSession.id)
    : [];
  const sessionBillCount = activeSession
    ? await countPublishedBillsByDietSession(
        activeSession.id,
        currentDifficulty
      )
    : 0;

  const { tagGroups, shownBills, featuredBillIds } = pickHomeSections({
    billsByTag,
    featuredBills,
    interviewOpenBills,
    // 掲載する会期は管理画面で選ぶ運用（議会だよりが閉会の約2か月後に出るため）。
    // 日付で注目を隠さず、選んだ注目議案を常に出す。
    inSession: true,
  });

  const toBillChatContext = (bill: BillWithContent) => {
    return {
      name: chatBillName(bill),
      summary: bill.bill_content?.summary,
      tags: bill.tags?.map((tag) => tag.label) || [],
      isFeatured: featuredBillIds.has(bill.id),
    };
  };

  return (
    <>
      {/* 掲載中の会期（名前・期間・議案数・出典）。押すと傍聴案内が開く */}
      {activeSession && (
        <TopSessionCard
          session={activeSession}
          billCount={sessionBillCount}
          articleCount={sessionArticleCount}
          now={japanTime}
        />
      )}

      <Container>
        <div className="pt-4">
          <CategoryTabs
            billsByTag={billsByTag}
            featuredAnchor={FEATURED_ANCHOR}
          />
        </div>
        {/* 検索の入口。キーワードとテーマの両方をモーダルに並べる */}
        <div className="flex justify-end pt-2">
          <BillSearchOverlay {...searchData} />
        </div>
      </Container>

      {/* 議案一覧セクション */}
      <Container className="">
        <div className="py-10">
          <main className="flex flex-col gap-16">
            {/*
              AIインタビュー受付中セクション。意見を出せる法案を最初に見せる。
              会期では絞らない（閉会中でも受付中なら案内する）ため、注目と違って
              会期の日付で出し分けない。
            */}
            <InterviewOpenBillSection bills={interviewOpenBills} />

            {/*
              注目の議案は、日付に関係なく出す（管理画面で選んだ議案）。
              議会だよりの公開は閉会の約2か月後で、日付での出し分けが合わない。
            */}
            <section id={FEATURED_ANCHOR}>
              <FeaturedBillSection bills={featuredBills} />
            </section>

            {/* 注目の記事（管理画面で「注目」を付けた公開中の記事）。注目の議案の下に置く */}
            {activeSession?.slug && featuredArticles.length > 0 && (
              <FeaturedArticlesSection
                sessionSlug={activeSession.slug}
                articles={featuredArticles}
              />
            )}

            {/* タグ別議案一覧セクション（タグに紐づく議案を全件出す） */}
            <BillsByTagSection billsByTag={tagGroups} />

            {/* Coming soonセクション */}
            <ComingSoonSection bills={comingSoonBills} />
          </main>
        </div>
      </Container>

      {/* 前回の国会セクション（Archive） */}
      {(previousSessionData || pastSessions.length > 0) && (
        <div className="bg-mirai-surface-muted py-10">
          <Container>
            <div className="flex flex-col gap-10">
              {previousSessionData && (
                <PreviousSessionSection
                  session={previousSessionData.session}
                  bills={previousSessionData.bills}
                  totalBillCount={previousSessionData.totalBillCount}
                />
              )}
              <PastSessionList sessions={pastSessions} />
            </div>
          </Container>
        </div>
      )}

      <Container>
        {/* みらい議会とは セクション */}
        <About />

        {/* 免責事項 */}
        <BillDisclaimer />
      </Container>

      {/* チャット機能 */}
      {chatEnabled && (
        <HomeChatClient
          currentDifficulty={currentDifficulty}
          bills={shownBills.map(toBillChatContext)}
        />
      )}
    </>
  );
}
