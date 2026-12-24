import { Fragment } from "react";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

export async function About() {
  const settings = await getSiteSettings();
  const headingLines = settings.about_heading.split("\n");

  return (
    <div className="py-10">
      <div className="flex flex-col gap-4">
        {/* ヘッダー */}
        <div className="flex flex-col gap-4">
          <h2 className="text-[32px] font-bold leading-none text-primary-accent">
            このサイトについて
          </h2>
        </div>

        {/* コンテンツ */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-bold leading-[43.2px]">
              {headingLines.map((line, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 行の並びは固定（編集中に入れ替わらない）
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {line}
                </Fragment>
              ))}
            </h3>
            <p className="whitespace-pre-line text-[15px] leading-[28px] text-black">
              {settings.about_body}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
