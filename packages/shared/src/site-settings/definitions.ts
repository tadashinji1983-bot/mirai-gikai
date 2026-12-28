/**
 * サイト設定（管理画面で編集できる文章・リンク）の定義。
 * 公開サイト（web）と管理画面（admin）の両方で使う。
 */

import { AI_SWITCH_OFF, parseSearchDomains } from "./ai-settings";
import { parseRubyDictionary } from "./ruby-dictionary";
import { isValidShareHashtag } from "./site-name";

export const SITE_SETTING_KEYS = [
  "site_name",
  "site_short_name",
  "share_hashtag",
  "site_description",
  "about_heading",
  "about_body",
  "operator_name",
  "operator_contact",
  "operator_notice",
  "content_notice",
  "disclaimer",
  "report_url",
  "dayori_url",
  "ruby_dictionary",
  "ai_enabled",
  "ai_search_domains",
] as const;

export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];
export type SiteSettings = Record<SiteSettingKey, string>;

export type SiteSettingKind = "text" | "textarea" | "url" | "switch";

export type SiteSettingDefinition = {
  key: SiteSettingKey;
  label: string;
  /** 管理画面に出す、どこに表示されるかの説明 */
  description: string;
  kind: SiteSettingKind;
  /** 空にしてよい項目（空にすると、その表示を出さない） */
  allowEmpty: boolean;
  defaultValue: string;
  maxLength: number;
};

export const SITE_SETTING_DEFINITIONS: readonly SiteSettingDefinition[] = [
  {
    key: "site_name",
    label: "サイト名",
    description: "ブラウザのタブ、検索結果、SNSで共有したときの名前に出ます。",
    kind: "text",
    allowEmpty: false,
    defaultValue: "議会だよりのみらい＠中山町",
    maxLength: 50,
  },
  {
    key: "site_short_name",
    label: "短いサイト名",
    description:
      "スマホのホーム画面にサイトを追加したときのアプリ名に出ます。長いと途中で切れるので、10文字ほどが目安です。",
    kind: "text",
    allowEmpty: false,
    defaultValue: "中山町議会だよりのみらい",
    maxLength: 30,
  },
  {
    key: "share_hashtag",
    label: "シェアするときのハッシュタグ",
    description:
      "議案をXなどでシェアするときに、文末につくハッシュタグです。「#」は付けずに書きます（例：議会だよりのみらい）。空にすると、ハッシュタグをつけません。町議会などの公式のハッシュタグと、間違えられないものにしてください。",
    kind: "text",
    allowEmpty: true,
    defaultValue: "議会だよりのみらい",
    maxLength: 30,
  },
  {
    key: "site_description",
    label: "サイトの説明文",
    description: "検索結果やSNSで共有したときの説明に出ます。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue:
      "中山町議会で今どんな議案が検討されているか、わかりやすく伝えるプラットフォーム",
    maxLength: 200,
  },
  {
    key: "about_heading",
    label: "トップ「このサイトについて」の見出し",
    description: "改行した位置で、そのまま改行して表示します。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue: "中山町議会での議論を\nできる限りわかりやすく",
    maxLength: 100,
  },
  {
    key: "about_body",
    label: "トップ「このサイトについて」の本文",
    description: "トップページ下部の説明文です。改行はそのまま反映されます。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue:
      "議会だよりのみらい＠中山町は、中山町議会で今どんな議案が検討されているか、わかりやすく伝えるプラットフォームです。町民の意見を町政に届けることを目指して、継続的にアップデートしていきます。",
    maxLength: 1000,
  },
  {
    key: "operator_name",
    label: "運営者の名前",
    description: "各議案ページの注意書き、利用規約、プライバシーポリシーに出ます。",
    kind: "text",
    allowEmpty: false,
    defaultValue: "夛田慎二",
    maxLength: 100,
  },
  {
    key: "operator_contact",
    label: "運営者の連絡先",
    description:
      "メールアドレスなど。各議案ページの注意書き、利用規約、プライバシーポリシーに出ます。",
    kind: "text",
    allowEmpty: false,
    defaultValue: "tada_shinji@hotmail.com",
    maxLength: 200,
  },
  {
    key: "operator_notice",
    label: "運営についての注意文",
    description:
      "非公式であることなどの注意文です。議案ページの注意書き、利用規約、プライバシーポリシーに出ます。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue:
      "このサイトは個人で運営している非公式のものです。中山町・中山町議会事務局は運営に関わっていません。このサイトの内容や使い方について、議会事務局や町役場へ問い合わせないでください。お問い合わせは、上記の運営者までお願いします。",
    maxLength: 1000,
  },
  {
    key: "content_notice",
    label: "「掲載コンテンツについて」の説明文",
    description:
      "議案ページとトップの下部にある、掲載内容の説明です。改行はそのまま反映されます。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue:
      "掲載されている議案情報は、中山町議会に提出された議案などの公開情報を基に、運営者がAIを活用しながら背景情報を整理したものです。\n「AI自動生成版」の記事は、AIが作成した解説を人によるレビューを経ずに掲載しています。",
    maxLength: 1000,
  },
  {
    key: "disclaimer",
    label: "「免責事項」の説明文",
    description:
      "議案ページとトップの下部にある、免責事項です。改行はそのまま反映されます。",
    kind: "textarea",
    allowEmpty: false,
    defaultValue:
      "本サイトで公開する情報は、可能な限り正確かつ最新の情報を反映するよう努めていますが、その正確性・完全性・即時性について保証するものではありません。また、AIチャットは不正確または誤解を招く回答を生成する可能性があります。正確な情報は、公式文書や一次資料をご確認ください。",
    maxLength: 1000,
  },
  {
    key: "report_url",
    label: "誤りの報告・ご意見の送り先",
    description:
      "議案ページの「誤りを報告」ボタンの送り先です。入力フォームのURL（https://〜）か、メール（mailto:〜）を入れます。",
    kind: "url",
    allowEmpty: false,
    defaultValue: "mailto:tada_shinji@hotmail.com",
    maxLength: 500,
  },
  {
    key: "dayori_url",
    label: "議会だよりの掲載ページ（町公式サイト）",
    description:
      "トップや議案一覧の「議会だより（中山町公式サイト）へ」のリンク先です。空にすると、リンクを出しません。",
    kind: "url",
    allowEmpty: true,
    defaultValue: "https://www.town.nakayama.yamagata.jp/soshiki/gikai/328.html",
    maxLength: 500,
  },
  {
    key: "ruby_dictionary",
    label: "ふりがなの読み（自動のふりがなの間違いを直す）",
    description:
      "「言葉＝読み」を1行に1つ書きます（例：中山町＝なかやままち）。ふりがなモードで、ここに書いた言葉は、書いた読みで表示します。読みはひらがなで書きます。#で始まる行は、メモとして無視します。",
    kind: "textarea",
    allowEmpty: true,
    defaultValue: "中山町＝なかやままち",
    maxLength: 5000,
  },
  {
    key: "ai_enabled",
    label: "AI質問機能（オンにすると、質問欄を表示します）",
    description:
      "オフのあいだは、質問欄を出さず、質問の受付も止めます。オンにする前に、AIの利用設定と費用の上限を確認し、いくつか質問を試してください。",
    kind: "switch",
    allowEmpty: false,
    defaultValue: AI_SWITCH_OFF,
    maxLength: 3,
  },
  {
    key: "ai_search_domains",
    label: "AIがWeb検索してよいサイト（1行に1つ）",
    description:
      "ここに書いたサイトだけを、AIが検索します（例：www.town.nakayama.yamagata.jp）。空にすると、Web検索をしません。AIは、議案ページの内容と、検索した内容だけで答え、書かれていないことは「わかりません」と答えます。",
    kind: "textarea",
    allowEmpty: true,
    defaultValue: "",
    maxLength: 2000,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = Object.fromEntries(
  SITE_SETTING_DEFINITIONS.map((d) => [d.key, d.defaultValue])
) as SiteSettings;

export function isSiteSettingKey(key: string): key is SiteSettingKey {
  return (SITE_SETTING_KEYS as readonly string[]).includes(key);
}

/**
 * 保存済みの行を、既定値に重ねて設定を作る。
 * 行が無い項目は既定値。行があって空文字の項目は「空」として扱う（リンクを隠すため）。
 * 空にできない項目の空文字は、既定値に戻す。
 */
export function resolveSiteSettings(
  rows: ReadonlyArray<{ key: string; value: string }>,
  baseDefaults: SiteSettings = DEFAULT_SITE_SETTINGS
): SiteSettings {
  const result: SiteSettings = { ...baseDefaults };
  for (const row of rows) {
    if (!isSiteSettingKey(row.key)) continue;
    const def = SITE_SETTING_DEFINITIONS.find((d) => d.key === row.key);
    if (!def) continue;
    if (row.value === "" && !def.allowEmpty) continue;
    result[row.key] = row.value;
  }
  return result;
}

/** 管理画面で保存する値の検証。問題があれば、その説明を返す。 */
export function validateSiteSettingValue(
  key: SiteSettingKey,
  rawValue: string
): string | null {
  const def = SITE_SETTING_DEFINITIONS.find((d) => d.key === key);
  if (!def) return "不明な項目です";
  const value = rawValue.trim();

  if (value === "") {
    return def.allowEmpty ? null : `「${def.label}」は空にできません`;
  }
  if (value.length > def.maxLength) {
    return `「${def.label}」は${def.maxLength}文字以内にしてください`;
  }
  if (key === "ruby_dictionary") {
    const { errors } = parseRubyDictionary(value);
    if (errors.length > 0) {
      const first = errors[0];
      return `「${def.label}」の${first.line}行目を確認してください（「言葉＝よみ」の形で、読みはひらがなで書きます）`;
    }
  }
  if (key === "ai_search_domains") {
    const { errors } = parseSearchDomains(value);
    if (errors.length > 0) {
      return `「${def.label}」の${errors[0].line}行目を確認してください（www.example.jp のように、サイトのアドレスだけを書きます）`;
    }
  }
  if (key === "ai_enabled" && value !== "on" && value !== "off") {
    return `「${def.label}」の値が正しくありません`;
  }
  if (key === "share_hashtag" && !isValidShareHashtag(value)) {
    return `「${def.label}」は、空白や記号を入れずに書いてください（「#」は付けても付けなくても構いません）`;
  }
  if (def.kind === "url" && !/^(https:\/\/|mailto:)\S+$/.test(value)) {
    return `「${def.label}」は https:// か mailto: で始まる形式にしてください`;
  }
  return null;
}
