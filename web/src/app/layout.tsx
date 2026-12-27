import "./globals.css";
import type { Metadata, Viewport } from "next";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import {
  BILLS_FEED_PATH,
  billsFeedTitle,
} from "@/features/bills/shared/utils/bill-rss-feed";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { env } from "@/lib/env";

// フォントは next/font/google ではなく、ブラウザが Google Fonts から直接読み込む。
// next/font/google はビルド時に数百個のフォントファイルを取得するため、
// 1つでも取得に失敗するとビルド全体が失敗し、Vercel でのデプロイが不安定になる。
// トピックの代表意見など、引用文は明朝体（Noto Serif JP）で表示する。
const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Lexend+Giga:wght@400;500;700;800;900&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@500;600&display=swap";

const isDev = process.env.NODE_ENV === "development";
const isStaging = process.env.VERCEL_TARGET_ENV === "staging";
export async function generateMetadata(): Promise<Metadata> {
  const { site_name: siteName, site_description: siteDescription } =
    await getSiteSettings();
  const siteTitle = siteName;
  const ogImage = {
    url: "/ogp.jpg",
    width: 1200,
    height: 630,
    alt: `${siteName}のOGPイメージ`,
  };

  return {
    metadataBase: new URL(env.webUrl),
    title: siteTitle,
    description: siteDescription,
    keywords: [siteName, "議案", "政治", "中山町", "町議会", "政策", "解説"],
    icons: {
      icon: isDev
        ? "/icons/pwa/icon_dev_192_v3.png"
        : isStaging
          ? "/icons/pwa/icon_staging_192.png"
          : "/icons/pwa/icon_android_192.png",
      apple: isStaging
        ? "/icons/pwa/icon_staging_ios.png"
        : "/icons/pwa/icon_ios.png",
    },
    openGraph: {
      title: siteTitle,
      description: siteDescription,
      images: [ogImage],
      siteName,
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteDescription,
      images: [ogImage.url],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#d9631e",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { site_name: siteName } = await getSiteSettings();
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
        {/* RSSリーダーがサイトのURLからフィードを見つけられるようにする。
            metadata の alternates に置くと、alternates を返す子ページで丸ごと
            置き換わって消えるため、全ページ共通の head に直接置く */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={billsFeedTitle(siteName)}
          href={BILLS_FEED_PATH}
        />
      </head>
      <body className="font-sans antialiased bg-mirai-surface-light">
        <NextTopLoader showSpinner={false} color="#d9631e" />
        {children}
      </body>
    </html>
  );
}
