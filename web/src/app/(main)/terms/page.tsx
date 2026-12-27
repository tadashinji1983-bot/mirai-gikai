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
    title: withSiteName("利用規約", siteName),
    description: `${siteName}の利用規約`,
  };
}

export default async function TermsPage() {
  const settings = await getSiteSettings();
  const siteName = settings.site_name;
  return (
    <LegalPageLayout
      title="利用規約"
      enLabel="Terms of Service"
      description={`${siteName}をご利用いただくにあたっての基本的なルールを定めています。`}
      className="pt-24 md:pt-12"
    >
      <Container className="space-y-10">
        <LegalParagraph className="text-right">
          最終更新日：2026年12月23日
        </LegalParagraph>

        <LegalParagraph>
          {siteName}
          （以下「本サービス」といいます。）をご利用いただく場合、以下の規約に同意いただいたものとみなします。
        </LegalParagraph>

        <section className="space-y-4">
          <LegalSectionTitle>第1条（本サービスについて）</LegalSectionTitle>
          <LegalList
            items={[
              "本サービスは、山形県中山町の議会に提出された議案や、議会の活動を、わかりやすくお伝えする、非公式のサイトです。",
              "本サービスは、中山町、中山町議会、および政党チームみらいが運営するものではありません。",
              "掲載している内容は、「なかやま議会だより」などの公表資料をもとに、運営者がまとめ直したものです。出典は、各ページに記載しています。",
              `運営者：${operatorLabel(settings.operator_name)}`,
              `お問い合わせ先：${operatorLabel(settings.operator_contact)}`,
              settings.operator_notice,
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第2条（情報に係る不保証）</LegalSectionTitle>
          <LegalParagraph>
            運営者は、本サービスが提供する情報の正確性、完全性、最新性について、いかなる保証も行いません。正式な情報は、中山町議会が発行する議会だよりや、中山町の公式ホームページで必ずご確認ください。
          </LegalParagraph>
          <LegalParagraph>
            内容に誤りや、不適切な表現を見つけた場合は、上記のお問い合わせ先へご連絡ください。確認のうえ、速やかに対応します。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第3条（禁止事項）</LegalSectionTitle>
          <LegalParagraph>
            ユーザーは、本サービスの利用にあたり、以下の行為を行ってはなりません。
          </LegalParagraph>
          <LegalList
            items={[
              "法令または公序良俗に違反する行為。",
              "他の人の著作権、肖像権、プライバシー、名誉、信用を侵害する行為。",
              "本サービスの内容を改ざん・加工し、誤解を招く形で利用する行為。",
              "サーバへの過剰な負荷、不正アクセス、自動化ツールによる不正な操作など、本サービスの運営を妨げる行為。",
              "本サービスの運営者や、中山町・中山町議会・議員になりすます行為。",
              "その他、運営者が不適切と判断する行為。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第4条（AIによる機能）</LegalSectionTitle>
          <LegalParagraph>
            本サービスで、AIを使った機能（議案に関する質問への回答など）を提供する場合、AIの回答は、誤った内容を含む可能性があります。回答は参考としてご利用いただき、重要な判断をする前に、必ず公式の情報をご確認ください。AIへの入力には、個人を特定できる情報を含めないでください。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第5条（知的財産権）</LegalSectionTitle>
          <LegalList
            items={[
              "本サービスのプログラムは、AGPL-3.0 ライセンスのもとで、ソースコードを公開しています。ライセンスの内容は、公開しているリポジトリをご確認ください。",
              "議会だよりをはじめ、中山町・中山町議会が公表している資料の著作権は、それぞれの権利者に帰属します。",
              "運営者がまとめ直した文章は、出典を明記したうえで、私的利用や、引用の範囲でご利用ください。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第6条（サービスの変更・停止）</LegalSectionTitle>
          <LegalParagraph>
            運営者は、ユーザーへの事前通知なく本サービスの内容を変更・停止できるものとし、それにより生じた損害について、故意または重大な過失がある場合を除き、責任を負いません。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第7条（規約の変更）</LegalSectionTitle>
          <LegalParagraph>
            運営者は必要に応じて本規約を変更することができ、変更後にユーザーが本サービスを利用した場合、当該変更に同意したものとみなします。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第8条（準拠法・管轄）</LegalSectionTitle>
          <LegalParagraph>
            本規約は日本法に準拠し、本サービスに関連して生じた紛争については、運営者の住所地を管轄する裁判所を第一審の裁判所とします。
          </LegalParagraph>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
