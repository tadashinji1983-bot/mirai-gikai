/**
 * 機能のオン・オフ。
 * AIチャットは、Vercel の環境変数 NEXT_PUBLIC_CHAT_ENABLED を "true" にしたときだけ表示する。
 * （AI の利用キーを設定し、動作を確認してから有効にする）
 */
export const CHAT_ENABLED = process.env.NEXT_PUBLIC_CHAT_ENABLED === "true";
