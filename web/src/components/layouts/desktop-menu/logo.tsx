import Image from "next/image";
import Link from "next/link";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { routes } from "@/lib/routes";

/**
 * デスクトップメニュー: ロゴ (画面左上)
 */
export async function DesktopMenuLogo() {
  const { site_name: siteName } = await getSiteSettings();
  return (
    <Link
      href={routes.home()}
      className="fixed top-6 left-6 z-50 flex items-center gap-6 hover:opacity-90 transition-opacity"
    >
      {/* ロゴ */}
      <div className="relative w-[116px] h-[98.38px]">
        <Image
          src="/img/logo.svg"
          alt=""
          fill
          className="object-contain"
          priority
        />
      </div>

      {/* テキスト */}
      <div className="flex flex-col gap-1.5">
        <h1
          className="font-extrabold text-black"
          style={{
            fontSize: "24px",
            lineHeight: "1em",
            letterSpacing: "0.1em",
          }}
        >
          {siteName}
        </h1>
        <p
          className="font-bold text-black"
          style={{
            fontSize: "16px",
            lineHeight: "2em",
          }}
        >
          中山町議会の議論をわかりやすく
        </p>
      </div>
    </Link>
  );
}
