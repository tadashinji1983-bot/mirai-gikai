import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

/**
 * スマホのホーム画面に追加したときの設定（PWA）。
 * 名前や説明は管理画面の「サイト設定」から読む（以前は固定の manifest.json だった）。
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getSiteSettings();
  return {
    name: settings.site_name,
    short_name: settings.site_short_name,
    description: settings.site_description,
    start_url: "/",
    display: "standalone",
    background_color: "#F7F4F0",
    theme_color: "#d9631e",
    orientation: "portrait-primary",
    // 「any maskable」は型で書けないので、用途ごとに同じ画像を2つ並べる
    icons: ["any", "maskable"].flatMap((purpose) => [
      {
        src: "/icons/pwa/icon_android_192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: purpose as "any" | "maskable",
      },
      {
        src: "/icons/pwa/icon_android_512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: purpose as "any" | "maskable",
      },
    ]),
  };
}
