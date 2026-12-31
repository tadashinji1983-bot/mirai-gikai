import { withSiteName } from "@mirai-gikai/shared/site-settings/site-name";
import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import {
  LegalList,
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { operatorLabel } from "@/lib/operator-label";

export async function generateMetadata(): Promise<Metadata> {
  const { site_name: siteName } = await getSiteSettings();
  return {
    title: withSiteName("プライバシーポリシー", siteName),
    description: `${siteName}のプライバシーポリシー`,
  };
}

export default async function PrivacyPage() {
  const settings = await getSiteSettings();
  const siteName = settings.site_name;
  return (
    <LegalPageLayout
      className="bg-transparent pt-24 md:pt-12"
      title="プライバシーポリシー"
      enLabel="Privacy Policy"
      description={`${operatorLabel(settings.operator_name)}（以下「運営者」といいます）における、${siteName}（以下「本サービス」といいます）の個人情報の取り扱いについてご説明します。`}
    >
      <Container className="space-y-8">
        <p className="text-sm text-mirai-text-muted">
          最終更新日：2026年12月23日
        </p>

        <section className="space-y-4">
          <LegalSectionTitle>1. 取得する情報</LegalSectionTitle>
          <LegalParagraph>
            本サービスは、閲覧するだけであれば、氏名やメールアドレスなどの個人情報を入力していただく必要はありません。次の情報を、取得することがあります。
          </LegalParagraph>
          <LegalList
            items={[
              "アクセス情報：閲覧したページ、閲覧した日時、お使いの端末・ブラウザの種類、おおよその地域など。サイトの運営と改善のために、アクセス解析のサービスを使う場合があります。",
              "ふりがな表示などの機能のために、お使いの端末に保存される設定（Cookie、ローカルストレージ）。",
              "お問い合わせをいただいた場合の、お名前・メールアドレス・お問い合わせの内容。",
              "AIによる質問機能を提供する場合の、入力された質問の内容。質問は、回答を作るために、外部のAIサービスに送られます。個人を特定できる情報は、入力しないでください。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>2. 利用目的</LegalSectionTitle>
          <LegalList
            items={[
              "本サービスの運営・改善",
              "お問い合わせへの対応",
              "不正なアクセスへの対策",
              "個人を特定できない統計情報の作成",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>3. 第三者への提供</LegalSectionTitle>
          <LegalParagraph>
            以下のいずれかに該当する場合を除き、個人情報を第三者に開示・提供することはありません。
          </LegalParagraph>
          <LegalList
            items={[
              "ご本人の同意がある場合",
              "法令に基づく開示請求（裁判所・警察等）があった場合",
              "人の生命・身体・財産を守るために、緊急の対応が必要な場合",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>4. 外部サービスの利用</LegalSectionTitle>
          <LegalParagraph>
            本サービスは、次の外部サービスを利用しています。これらのサービスにも、各社のプライバシーポリシーが適用されます。
          </LegalParagraph>
          <LegalList
            items={[
              "サイトの配信：Vercel",
              "データの保管：Neon",
              "AIによる質問機能（提供している間のみ）：Vercel AI Gateway を通じて、AnthropicのClaudeなどのAIサービスに、質問の内容と、回答の根拠となる資料を送ります。会議録の検索には、OpenAIのモデルも使います。",
              "アクセス解析（設定している場合のみ）：Googleアナリティクス、Vercel Speed Insights",
              "AIの動作の記録（設定している場合のみ）：Langfuse",
              "ふりがな表示：Rubyful",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>5. Cookie（クッキー）について</LegalSectionTitle>
          <LegalParagraph>
            利便性の向上とアクセス解析のために、Cookieなどを使用することがあります。収集される情報は、個人を特定するものではありません。ブラウザの設定で、Cookieを無効にすることもできます。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>6. 安全管理</LegalSectionTitle>
          <LegalParagraph>
            取得した情報は、不正なアクセス、紛失、漏えいを防ぐために、適切な管理を行います。お問い合わせをいただいた情報は、対応に必要な期間を過ぎたら、削除します。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>7. 改訂と通知</LegalSectionTitle>
          <LegalParagraph>
            本ポリシーは必要に応じて改訂されます。改訂内容はウェブサイトへの掲載をもって効力を生じるものとし、個別の通知は行いません。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>8. お問い合わせ窓口</LegalSectionTitle>
          <LegalParagraph>
            個人情報の確認・修正・削除のご相談や、掲載内容の誤りのご連絡は、下記までお願いします。
          </LegalParagraph>
          <LegalParagraph>
            {operatorLabel(settings.operator_contact)}
          </LegalParagraph>
          <LegalParagraph>{settings.operator_notice}</LegalParagraph>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
