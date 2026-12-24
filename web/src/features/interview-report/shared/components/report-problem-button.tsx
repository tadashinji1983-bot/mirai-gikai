import Image from "next/image";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

export async function ReportProblemButton() {
  const { report_url: reportUrl } = await getSiteSettings();
  return (
    <a
      href={reportUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-1.5 py-2 text-base font-bold"
    >
      <Image
        src="/icons/report-error.svg"
        alt="報告アイコン"
        width={20}
        height={20}
        className="shrink-0"
      />
      問題を報告する
    </a>
  );
}
