import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

export async function BillDisclaimer() {
  const settings = await getSiteSettings();
  return (
    <div className="space-y-6 pt-4 pb-10">
      {/* 運営者・お問い合わせ先 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-black">運営者・お問い合わせ</h3>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          運営者：{settings.operator_name}
          <br />
          お問い合わせ先：{settings.operator_contact}
        </p>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          {settings.operator_notice}
        </p>
      </div>

      {/* データの出典について */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-black">掲載コンテンツについて</h3>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          掲載されている議案情報は、中山町議会に提出された議案などの公開情報を基に、運営者がAIを活用しながら背景情報を整理したものです。
        </p>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          「AI自動生成版」の記事は、AIが作成した解説を人によるレビューを経ずに掲載しています。
        </p>
      </div>

      {/* 掲載コンテンツについての免責事項 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-black">免責事項</h3>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          本サイトで公開する情報は、可能な限り正確かつ最新の情報を反映するよう努めていますが、その正確性・完全性・即時性について保証するものではありません。また、AIチャットは不正確または誤解を招く回答を生成する可能性があります。正確な情報は、公式文書や一次資料をご確認ください。
        </p>
      </div>
    </div>
  );
}
