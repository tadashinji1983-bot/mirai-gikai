"use client";

import { type FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { registerMinutesFromUrl } from "../../server/actions/register-minutes-from-url";
import { parseUrlList } from "../../shared/parse-minutes-url";

type Line = {
  url: string;
  status: "waiting" | "running" | "done" | "skipped" | "error";
  message?: string;
};

const MAX_URLS_AT_ONCE = 10;

export function MinutesUrlForm() {
  const id = useId();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);

  const update = (index: number, patch: Partial<Line>) =>
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line))
    );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const { urls, errors } = parseUrlList(text);
    if (errors.length > 0) {
      setInputError(`${errors[0].line}行目：${errors[0].reason}`);
      return;
    }
    if (urls.length === 0) {
      setInputError("アドレスを入れてください");
      return;
    }
    if (urls.length > MAX_URLS_AT_ONCE) {
      setInputError(`一度に登録できるのは${MAX_URLS_AT_ONCE}件までです`);
      return;
    }
    setInputError(null);
    setLines(urls.map((url) => ({ url, status: "waiting" })));
    setIsRunning(true);

    // 1つずつ順番に登録する（1つごとに結果を出す）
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

  const label: Record<Line["status"], string> = {
    waiting: "待っています",
    running: "登録中…",
    done: "✅ 登録しました",
    skipped: "⏭ 登録済みなので、飛ばしました",
    error: "❌ 失敗",
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-urls`}>
          町の公式サイトにある、会議録PDFのアドレス（1行に1つ、
          {MAX_URLS_AT_ONCE}
          件まで）
        </Label>
        <Textarea
          id={`${id}-urls`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="https://www.town.nakayama.yamagata.jp/.../3kaigirokuR7_6_11.pdf"
          disabled={isRunning}
        />
        <p className="text-xs text-gray-500">
          名前と日付は、ファイル名から自動で付きます（例：3kaigirokuR7_6_11.pdf
          →「会議録 令和7年6月11日」）。同じアドレスは、2回登録しません。
        </p>
        {inputError && <p className="text-sm text-red-600">{inputError}</p>}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isRunning}>
          {isRunning ? "登録中（1件に1分ほど）..." : "まとめて登録する"}
        </Button>
      </div>
      {lines.length > 0 && (
        <ul className="divide-y rounded border text-sm">
          {lines.map((line) => (
            <li key={line.url} className="space-y-1 p-3">
              <p className="break-all text-gray-600">{line.url}</p>
              <p>
                {label[line.status]}
                {line.message ? `：${line.message}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
