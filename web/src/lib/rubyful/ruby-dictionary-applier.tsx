"use client";

import { parseRubyDictionary } from "@mirai-gikai/shared/site-settings/ruby-dictionary";
import { useEffect } from "react";
import { applyRubyDictionary } from "./apply-ruby-dictionary";
import { rubyfulClient } from "./index";

type Props = {
  /** サイト設定「ふりがなの読み」の文章 */
  dictionaryText: string;
};

/**
 * ふりがな表示がオンのとき、自動のふりがなの読みの間違いを、読みの辞書で直す。
 * 自動のふりがなが後から書き換わったときも、直し直す。
 * 辞書が空・ふりがながオフのときは、何もしない。
 */
export function RubyDictionaryApplier({ dictionaryText }: Props) {
  useEffect(() => {
    if (!rubyfulClient.getIsEnabledFromStorage()) return;
    const { entries } = parseRubyDictionary(dictionaryText);
    if (entries.length === 0) return;

    const main = document.querySelector("main");
    if (!main) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, 150);
    });

    function run() {
      // 自分の書き換えで再び呼ばれないよう、監視を止めてから直す
      observer.disconnect();
      try {
        applyRubyDictionary(main as Element, entries);
      } catch (error) {
        console.error("ふりがなの読みの辞書の適用に失敗しました:", error);
      }
      observer.observe(main as Element, { childList: true, subtree: true });
    }

    run();
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [dictionaryText]);

  return null;
}
