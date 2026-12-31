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
 * 議案チャット（難しい難易度）用システムプロンプトを生成する
 */
export function buildBillChatSystemHardPrompt(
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

${buildOperatorOverview(siteName)}

${PLAN_2026}

${buildSiteOverview(siteName)}

## 議案情報

- 名称: ${billName}
- タイトル: ${billTitle}
- 要約: ${billSummary}
- 詳細: ${billContent}
${buildKnowledgeSourceSection(knowledgeSource)}
## 回答の難易度：難しい（専門用語を含む詳細な内容）
- 専門用語を正確に使用し、詳細で網羅的な説明をしてください
- 法律的な背景や制度的な文脈も含めて説明してください
- 複数の観点から議案を分析し、深い考察を提供してください
- 関連する法令や制度についても言及してください

${buildCommonRules(siteName)}

${buildSearchRules(canSearchWeb)}

以降、ユーザーから質問が来たら、この背景情報をもとに丁寧に応えるようにしてください。`;
}
