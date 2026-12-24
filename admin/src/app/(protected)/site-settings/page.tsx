import { SiteSettingsForm } from "@/features/site-settings/client/components/site-settings-form";
import { loadSiteSettings } from "@/features/site-settings/server/loaders/load-site-settings";

export default async function SiteSettingsPage() {
  const settings = await loadSiteSettings();

  return (
    <div className="container mx-auto max-w-3xl py-8">
      <h1 className="mb-2 text-2xl font-bold">サイト設定</h1>
      <p className="mb-8 text-sm text-gray-600">
        サイト名、トップの紹介文、運営者の情報、連絡先などを編集します。保存すると、公開サイトに反映されます。
      </p>
      <section className="rounded-lg border bg-white p-6">
        <SiteSettingsForm initialValues={settings} />
      </section>
    </div>
  );
}
