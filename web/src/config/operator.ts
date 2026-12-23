/**
 * このサイトの運営者の情報（公開してよい内容だけを書く）。
 * Vercel の環境変数 NEXT_PUBLIC_OPERATOR_NAME / NEXT_PUBLIC_OPERATOR_CONTACT を
 * 設定すると、そちらが優先される。
 */
export const OPERATOR = {
  name: process.env.NEXT_PUBLIC_OPERATOR_NAME || "夛田慎二",
  contact:
    process.env.NEXT_PUBLIC_OPERATOR_CONTACT || "tada_shinji@hotmail.com",
};

/** 運営は個人であり、町・議会事務局とは無関係であることの注意文 */
export const OPERATOR_NOTICE =
  "このサイトは個人で運営している非公式のものです。中山町・中山町議会事務局は運営に関わっていません。このサイトの内容や使い方について、議会事務局や町役場へ問い合わせないでください。お問い合わせは、上記の運営者までお願いします。";
