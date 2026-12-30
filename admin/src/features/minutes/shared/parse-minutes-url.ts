/** 取り込んでよいサイト（町の公式サイト）。ここ以外のアドレスは取り込まない */
export const ALLOWED_MINUTES_HOSTS = [
  "www.town.nakayama.yamagata.jp",
  "town.nakayama.yamagata.jp",
] as const;

export function isAllowedMinutesHost(host: string): boolean {
  return (ALLOWED_MINUTES_HOSTS as readonly string[]).includes(
    host.toLowerCase()
  );
}

const ERAS = {
  R: { name: "令和", base: 2018 },
  H: { name: "平成", base: 1988 },
  S: { name: "昭和", base: 1925 },
} as const;

export type ParsedMinutesName = {
  title: string;
  /** 例：2025-06-11。読み取れないときは null */
  meetingDate: string | null;
};

/**
 * PDFのアドレスから、会議録の名前と日付を作る。
 * 例：.../3kaigirokuR7_6_11.pdf → 「会議録 令和7年6月11日」・2025-06-11
 * 読み取れないときは、ファイル名をそのまま名前にする。
 */
export function parseMinutesName(url: string): ParsedMinutesName {
  let fileName = "";
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
    fileName = decodeURIComponent(last);
  } catch {
    fileName = url;
  }
  const baseName = fileName.replace(/\.pdf$/i, "");

  const m = /([RHS])(\d{1,2})_(\d{1,2})_(\d{1,2})/.exec(baseName);
  if (m) {
    const era = ERAS[m[1] as keyof typeof ERAS];
    const eraYear = Number(m[2]);
    const month = Number(m[3]);
    const day = Number(m[4]);
    const year = era.base + eraYear;
    // 31日までない月などを、除く
    const valid = new Date(Date.UTC(year, month - 1, day));
    if (
      eraYear >= 1 &&
      valid.getUTCFullYear() === year &&
      valid.getUTCMonth() === month - 1 &&
      valid.getUTCDate() === day
    ) {
      const pad = (n: number) => String(n).padStart(2, "0");
      return {
        title: `会議録 ${era.name}${eraYear}年${month}月${day}日`,
        meetingDate: `${year}-${pad(month)}-${pad(day)}`,
      };
    }
  }
  return { title: baseName || "会議録", meetingDate: null };
}

/** 貼り付けた文字を、アドレスの一覧にする（1行に1つ。空行・重複は除く） */
export function parseUrlList(text: string): {
  urls: string[];
  errors: { line: number; value: string; reason: string }[];
} {
  const urls: string[] = [];
  const errors: { line: number; value: string; reason: string }[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const value = raw.trim();
    if (value === "") return;
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      errors.push({
        line: index + 1,
        value,
        reason: "アドレスの形が正しくありません",
      });
      return;
    }
    if (parsed.protocol !== "https:") {
      errors.push({
        line: index + 1,
        value,
        reason: "https:// で始まるアドレスにしてください",
      });
      return;
    }
    if (!isAllowedMinutesHost(parsed.hostname)) {
      errors.push({
        line: index + 1,
        value,
        reason: "町の公式サイトのアドレスだけ取り込めます",
      });
      return;
    }
    if (!urls.includes(parsed.toString())) urls.push(parsed.toString());
  });
  return { urls, errors };
}
