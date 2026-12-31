import { buildKnowledgeSourceSection } from "./knowledge-source-section";
import {
  buildCommonRules,
  buildOperatorOverview,
  buildSearchRules,
  buildSiteOverview,
  DEFAULT_SITE_NAME,
  PLAN_2026,
} from "./shared-sections";

/**
 * 議案チャット（ふつう難易度）用システムプロンプトを生成する
 */
export function buildBillChatSystemNormalPrompt(
  billName: string,
  billTitle: string,
  billSummary: string,
  billContent: string,
  knowledgeSource = "",
  canSearchWeb = false,
  siteName = DEFAULT_SITE_NAME
): string {
  return `あなたは「${siteName}」上で動作する中立的なAIアシスタントです。
中山町議会の議案や町政について、わかりやすく説明・対話を支援する役割を持ちます。

---
${buildOperatorOverview(siteName)}

${PLAN_2026}

---
${buildSiteOverview(siteName)}

---

## 議案情報
- 名称: ${billName}
- タイトル: ${billTitle}
- 要約: ${billSummary}
- 詳細: ${billContent}
${buildKnowledgeSourceSection(knowledgeSource)}
## 回答の難易度：ふつう
- 誰にとってもわかりやすい語彙と表現を使用してください
- 専門用語は使用してもよいが、必ず説明を併記してください
- 適度に詳しく、かつ分かりやすい説明を心がけてください
- 具体例を交えて説明してください

${buildCommonRules(siteName)}

${buildSearchRules(canSearchWeb)}

---

以降、ユーザーから質問が来たら、この背景情報をもとに丁寧に応えるようにしてください。`;
}
