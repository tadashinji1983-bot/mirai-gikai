import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // DATABASE_URL（Neon 直結）があれば、ログイン方式を「署名つきCookie」に切り替える。
  // ブラウザ側のコードにも埋め込まれる（秘密情報は含まない）。
  env: {
    NEXT_PUBLIC_AUTH_MODE: process.env.DATABASE_URL
      ? "credentials"
      : "supabase",
  },
  // pg（データベース接続）はバンドルせず、Node からそのまま読み込む
  serverExternalPackages: ["pg"],
  experimental: {
    serverSourceMaps: true,
  },
  typedRoutes: true,
  outputFileTracingIncludes: {
    "/api/bill-share-image": ["../packages/shared/src/og/ogp-logo.png"],
    "/bills/[id]/edit": ["../packages/shared/src/og/ogp-logo.png"],
  },
  turbopack: {
    root: "../",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      ...(isDev
        ? [
            {
              protocol: "https" as const,
              hostname: "placehold.co",
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
