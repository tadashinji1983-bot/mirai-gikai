"use client";

import { useState } from "react";
import { registerMinutesFromUrl } from "../../server/actions/register-minutes-from-url";

export type RegisterLine = {
  url: string;
  status: "waiting" | "running" | "done" | "skipped" | "error";
  message?: string;
};

export const MAX_URLS_AT_ONCE = 10;

export const REGISTER_STATUS_LABEL: Record<RegisterLine["status"], string> = {
  waiting: "待っています",
  running: "登録中…",
  done: "✅ 登録しました",
  skipped: "⏭ 登録済みなので、飛ばしました",
  error: "❌ 失敗",
};

/** PDFのアドレスを、1つずつ順に登録し、結果を持つ */
export function useRegisterUrls() {
  const [lines, setLines] = useState<RegisterLine[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const update = (index: number, patch: Partial<RegisterLine>) =>
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line))
    );

  const run = async (urls: string[]) => {
    setLines(urls.map((url) => ({ url, status: "waiting" })));
    setIsRunning(true);
    for (let i = 0; i < urls.length; i++) {
      update(i, { status: "running" });
      try {
        const result = await registerMinutesFromUrl(urls[i]);
        if (result.ok) {
          update(i, {
            status: "done",
            message: `${result.title}（発言 ${result.chunkCount}件）`,
          });
        } else {
          update(i, {
            status: result.skipped ? "skipped" : "error",
            message: result.error,
          });
        }
      } catch {
        update(i, { status: "error", message: "登録に失敗しました" });
      }
    }
    setIsRunning(false);
  };

  return { lines, isRunning, run };
}
