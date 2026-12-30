"use client";

import { type FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parseUrlList } from "../../shared/parse-minutes-url";
import { MAX_URLS_AT_ONCE, useRegisterUrls } from "../hooks/use-register-urls";
import { RegisterResultList } from "./register-result-list";

export function MinutesUrlForm() {
  const id = useId();
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { lines, isRunning, run } = useRegisterUrls();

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
    await run(urls);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-urls`}>
          会議録PDFのアドレス（1行に1つ、{MAX_URLS_AT_ONCE}件まで）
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
      <RegisterResultList lines={lines} />
    </form>
  );
}
