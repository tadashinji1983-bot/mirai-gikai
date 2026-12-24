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
        <p className="whitespace-pre-line text-xs leading-relaxed text-mirai-text-note">
          {settings.content_notice}
        </p>
      </div>

      {/* 掲載コンテンツについての免責事項 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-black">免責事項</h3>
        <p className="whitespace-pre-line text-xs leading-relaxed text-mirai-text-note">
          {settings.disclaimer}
        </p>
      </div>
    </div>
  );
}
