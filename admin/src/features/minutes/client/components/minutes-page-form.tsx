"use client";

import { type FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type ListedPdf,
  listMinutesPdfLinks,
} from "../../server/actions/list-minutes-pdf-links";
import { MAX_URLS_AT_ONCE, useRegisterUrls } from "../hooks/use-register-urls";
import { RegisterResultList } from "./register-result-list";

/** 一覧ページのアドレスから、PDFのリンクを探して、選んだものを登録する */
export function MinutesPageForm() {
  const id = useId();
  const [pageUrl, setPageUrl] = useState("");
  const [links, setLinks] = useState<ListedPdf[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { lines, isRunning, run } = useRegisterUrls();

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setError(null);
    setLinks(null);
    setSelected(new Set());
    try {
      const result = await listMinutesPdfLinks(pageUrl);
      if (!result.ok) {
        setError(result.error);
      } else {
        setLinks(result.links);
        if (result.links.length === 0) {
          setError("このページに、PDFのリンクが見つかりませんでした");
        }
      }
    } catch {
      setError("ページの確認に失敗しました");
    } finally {
      setIsSearching(false);
    }
  };

  const toggle = (url: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });

  const unregistered = (links ?? []).filter((l) => !l.registered);

  const selectFirstUnregistered = () =>
    setSelected(
      new Set(unregistered.slice(0, MAX_URLS_AT_ONCE).map((l) => l.url))
    );

  const handleRegister = async () => {
    if (selected.size === 0) {
      setError("登録するものを選んでください");
      return;
    }
    if (selected.size > MAX_URLS_AT_ONCE) {
      setError(`一度に登録できるのは${MAX_URLS_AT_ONCE}件までです`);
      return;
    }
    setError(null);
    const urls = (links ?? [])
      .filter((l) => selected.has(l.url))
      .map((l) => l.url);
    await run(urls);
    // 登録したものは「登録済み」にして、選びなおせるようにする
    setLinks((prev) =>
      prev
        ? prev.map((l) =>
            selected.has(l.url) ? { ...l, registered: true } : l
          )
        : prev
    );
    setSelected(new Set());
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="space-y-2">
        <Label htmlFor={`${id}-page`}>
          町の公式サイトの、会議録の一覧ページのアドレス
        </Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-page`}
            value={pageUrl}
            onChange={(e) => setPageUrl(e.target.value)}
            placeholder="https://www.town.nakayama.yamagata.jp/soshiki/gikai/2298.html"
            disabled={isSearching || isRunning}
          />
          <Button type="submit" disabled={isSearching || isRunning}>
            {isSearching ? "探しています..." : "PDFを探す"}
          </Button>
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {links && links.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-gray-600">
              {links.length}件見つかりました（登録済み{" "}
              {links.length - unregistered.length}
              件）。登録するものを選んでください（一度に
              {MAX_URLS_AT_ONCE}件まで）。
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={selectFirstUnregistered}
              disabled={isRunning}
            >
              未登録を先頭から{MAX_URLS_AT_ONCE}件選ぶ
            </Button>
          </div>
          <ul className="max-h-96 divide-y overflow-y-auto rounded border text-sm">
            {links.map((link) => (
              <li key={link.url} className="p-3">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(link.url)}
                    disabled={link.registered || isRunning}
                    onChange={() => toggle(link.url)}
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {link.label || link.title}
                      {link.registered && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          登録済み
                        </span>
                      )}
                    </span>
                    <span className="block break-all text-xs text-gray-500">
                      {link.url}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleRegister}
              disabled={isRunning || selected.size === 0}
            >
              {isRunning
                ? "登録中（1件に1分ほど）..."
                : `選んだ${selected.size}件を登録する`}
            </Button>
          </div>
        </div>
      )}

      <RegisterResultList lines={lines} />
    </div>
  );
}
