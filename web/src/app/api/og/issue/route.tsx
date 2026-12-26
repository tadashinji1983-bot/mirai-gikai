import { join } from "node:path";
import {
  buildOgFontOptions,
  loadNotoSansJp,
  loadOgpLogoDataUrl,
} from "@mirai-gikai/shared/og/assets";
import { fitTitleFontSize } from "@mirai-gikai/shared/site-settings/site-name";
import { ImageResponse } from "next/og";
import { parseIssueNumberParam } from "@/features/diet-sessions/shared/utils/issue-number";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

// next.config の outputFileTracingIncludes と同じパスを指す
const BASE_IMAGE_PATH = join(process.cwd(), "public/img/ogp-base.png");

/**
 * SNS共有用の画像。共通のベース画像に、議会だよりの号数を重ねて作る。
 * 号数だけを受け取る（任意の文字を画像にできてしまわないように）。
 */
export async function GET(request: Request) {
  const issue = parseIssueNumberParam(
    new URL(request.url).searchParams.get("n")
  );
  if (!issue) {
    return new Response("Bad request", { status: 400 });
  }

  const [fontData, baseImage, { site_name: siteName }] = await Promise.all([
    loadNotoSansJp(800),
    loadOgpLogoDataUrl(BASE_IMAGE_PATH),
    getSiteSettings(),
  ]);
  const titleFontSize = fitTitleFontSize(siteName, {
    maxFontSize: 84,
    maxWidth: 1040,
    letterSpacing: 4,
  });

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
          width={1200}
          height={630}
          style={{ position: "absolute", top: 0, left: 0 }}
        />
      )}
      <div
        style={{
          display: "flex",
          fontSize: titleFontSize,
          fontWeight: 800,
          letterSpacing: 4,
        }}
      >
        {siteName}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 40,
          padding: "16px 56px",
          borderRadius: 999,
          backgroundColor: "rgba(255,255,255,0.95)",
          color: "#d9631e",
          fontSize: 64,
          fontWeight: 800,
        }}
      >
        {`議会だより No.${issue}`}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      ...buildOgFontOptions(fontData, 800),
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      },
    }
  );
}
