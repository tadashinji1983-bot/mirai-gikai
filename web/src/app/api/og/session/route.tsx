import { join } from "node:path";
import {
  buildOgFontOptions,
  loadNotoSansJp,
  loadOgpLogoDataUrl,
} from "@mirai-gikai/shared/og/assets";
import { ImageResponse } from "next/og";
import { getDietSessionBySlug } from "@/features/diet-sessions/server/loaders/get-diet-session-by-slug";
import { parseIssueNumber } from "@/features/diet-sessions/shared/utils/issue-number";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

// next.config の outputFileTracingIncludes と同じパスを指す
const BASE_IMAGE_PATH = join(process.cwd(), "public/img/hero-base.png");

/** 「過去の議会」ページ上部の画像。会期名を共通のベース画像に重ねて作る */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(slug)) {
    return new Response("Bad request", { status: 400 });
  }

  const session = await getDietSessionBySlug(slug);
  if (!session) {
    return new Response("Not found", { status: 404 });
  }

  const issue = parseIssueNumber(session.source_label);
  const [fontData, baseImage, { site_name: siteName }] = await Promise.all([
    loadNotoSansJp(800),
    loadOgpLogoDataUrl(BASE_IMAGE_PATH),
    getSiteSettings(),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        backgroundColor: "#d9631e",
        position: "relative",
      }}
    >
      {baseImage && (
        // biome-ignore lint/performance/noImgElement: ImageResponse（Satori）では next/image が使えない
        <img
          src={baseImage}
          alt=""
          width={1600}
          height={570}
          style={{ position: "absolute", top: 0, left: 0 }}
        />
      )}
      <div
        style={{
          display: "flex",
          fontSize: 34,
          fontWeight: 800,
          letterSpacing: 4,
          opacity: 0.9,
        }}
      >
        {siteName}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 24,
          fontSize: session.name.length > 12 ? 84 : 112,
          fontWeight: 800,
          textAlign: "center",
          padding: "0 80px",
        }}
      >
        {session.name}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 28,
          fontSize: 36,
          fontWeight: 800,
          opacity: 0.95,
        }}
      >
        {[
          `${session.start_date.replaceAll("-", "/")} 〜 ${session.end_date.replaceAll("-", "/")}`,
          issue ? `議会だより No.${issue}` : null,
        ]
          .filter(Boolean)
          .join("　／　")}
      </div>
    </div>,
    {
      width: 1600,
      height: 570,
      ...buildOgFontOptions(fontData, 800),
      headers: {
        "Cache-Control":
          "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
