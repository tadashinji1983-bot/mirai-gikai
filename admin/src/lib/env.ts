/**
 * 環境変数の設定
 * アプリケーション全体で使用する環境変数を一元管理
 */

// Neon 直結のときは Supabase の環境変数は不要。
// DATABASE_URL はブラウザ側では見えないため、ブラウザでも見える NEXT_PUBLIC_AUTH_MODE
// （next.config.ts が DATABASE_URL の有無から設定する）で判定する。
const usesNeon = process.env.NEXT_PUBLIC_AUTH_MODE === "credentials";
if (!usesNeon) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("環境変数 NEXT_PUBLIC_SUPABASE_URL が設定されていません");
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "環境変数 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY が設定されていません"
    );
  }
}

// サムネイル画像の置き場。Neon 直結時は公開側アプリの /api/files、そうでなければ Supabase Storage
const usesDbFileStorage = usesNeon;
const webUrl = process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000";

export const env = {
  thumbnailStorage: usesDbFileStorage
    ? { origin: webUrl, pathPrefix: "/api/files/bill-thumbnails/" }
    : {
        origin: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
        pathPrefix: "/storage/v1/object/public/bill-thumbnails/",
      },
  adminUrl: process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.ADMIN_URL || "http://localhost:3001",
  webUrl: process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  revalidateSecret: process.env.REVALIDATE_SECRET,
  // トピック分析・バックフィルを実行する Cloud Run Job のトリガ設定
  gcp: {
    projectId: process.env.GCP_PROJECT_ID,
    region: process.env.GCP_REGION || "asia-northeast1",
    topicAnalysisJob: process.env.GCP_TOPIC_ANALYSIS_JOB,
    // サービスアカウント鍵（JSON 文字列）。Vercel では1つの環境変数に丸ごと格納する。
    serviceAccountKey: process.env.GCP_SA_KEY,
  },
  langfuse: {
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
    baseUrl: process.env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com",
  },
} as const;

// 型定義
export type Env = typeof env;
