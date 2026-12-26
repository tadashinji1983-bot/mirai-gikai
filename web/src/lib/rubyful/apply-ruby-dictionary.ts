import {
  normalizeRubyWord,
  type RubyDictionaryEntry,
} from "@mirai-gikai/shared/site-settings/ruby-dictionary";

/**
 * 自動のふりがな（Rubyful）の読みの間違いを、読みの辞書で直す。
 *
 * Rubyful が作った <ruby> が並んでいて、その土台の文字をつなげると辞書の言葉に
 * ちょうど一致するとき、その並びを、辞書の読みの1つの <ruby> に置き換える。
 * 一致しない・途中で切れている場合は、何も変えない（間違った置き換えはしない）。
 */

/** 辞書で直した印。再び処理しない・外から見分けるために付ける */
export const DICT_RUBY_ATTRIBUTE = "data-ruby-dict";

type Unit = {
  node: Node;
  /** 土台の文字（ルビの読みは含まない） */
  base: string;
  isRuby: boolean;
};

/** <ruby> の土台の文字（<rt>・<rp> の中身を除いた文字） */
function rubyBaseText(ruby: Element): string {
  let text = "";
  ruby.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.textContent ?? "";
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = (child as Element).tagName;
      if (tag !== "RT" && tag !== "RP") text += child.textContent ?? "";
    }
  });
  return text;
}

function toUnits(parent: Element): Unit[] {
  const units: Unit[] = [];
  parent.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      units.push({ node, base: node.textContent ?? "", isRuby: false });
    } else if (
      node.nodeType === Node.ELEMENT_NODE &&
      (node as Element).tagName === "RUBY"
    ) {
      units.push({ node, base: rubyBaseText(node as Element), isRuby: true });
    } else {
      // 他の要素は、境目として扱う（並びをまたいで一致させない）
      units.push({ node, base: "\u0000", isRuby: false });
    }
  });
  return units;
}

function createDictRuby(
  doc: Document,
  base: string,
  reading: string,
  hidden: boolean
): HTMLElement {
  const ruby = doc.createElement("ruby");
  ruby.setAttribute("role", "text");
  ruby.setAttribute("aria-label", reading);
  ruby.setAttribute(DICT_RUBY_ATTRIBUTE, "true");
  ruby.appendChild(doc.createTextNode(base));
  const rt = doc.createElement("rt");
  rt.className = hidden ? "rubyful-rt hidden" : "rubyful-rt";
  rt.setAttribute("aria-hidden", "true");
  rt.textContent = reading;
  ruby.appendChild(rt);
  return ruby;
}

/**
 * 1つの親要素の中で、辞書の言葉に一致する <ruby> の並びを置き換える。
 * @returns 置き換えた数
 */
function applyToParent(
  parent: Element,
  entries: readonly RubyDictionaryEntry[],
  hidden: boolean
): number {
  const units = toUnits(parent);
  let replaced = 0;
  let i = 0;
  while (i < units.length) {
    const start = units[i];
    if (
      !start.isRuby ||
      (start.node as Element).hasAttribute(DICT_RUBY_ATTRIBUTE)
    ) {
      i += 1;
      continue;
    }
    let matched = false;
    for (const entry of entries) {
      let accumulated = "";
      let end = i;
      let hasRuby = false;
      let ok = true;
      while (end < units.length && accumulated.length < entry.word.length) {
        const unit = units[end];
        if (unit.base === "\u0000") {
          ok = false;
          break;
        }
        if (
          unit.isRuby &&
          (unit.node as Element).hasAttribute(DICT_RUBY_ATTRIBUTE)
        ) {
          ok = false;
          break;
        }
        accumulated += normalizeRubyWord(unit.base);
        hasRuby = hasRuby || unit.isRuby;
        end += 1;
      }
      if (!ok || !hasRuby || accumulated !== entry.word) continue;

      const covered = units.slice(i, end);
      const baseText = covered.map((u) => u.base).join("");
      const first = covered[0].node;
      const replacement = createDictRuby(
        parent.ownerDocument,
        baseText,
        entry.reading,
        hidden
      );
      parent.replaceChild(replacement, first);
      covered.slice(1).forEach((u) => {
        parent.removeChild(u.node);
      });
      replaced += 1;
      i = end;
      matched = true;
      break;
    }
    if (!matched) i += 1;
  }
  return replaced;
}

/**
 * root の中の、Rubyful が作った <ruby> を、辞書で直す。
 * @param hidden ふりがなが非表示のとき true（読みを隠した状態で作る）
 * @returns 置き換えた数
 */
export function applyRubyDictionary(
  root: ParentNode,
  entries: readonly RubyDictionaryEntry[],
  options: { hidden?: boolean } = {}
): number {
  if (entries.length === 0) return 0;
  const parents = new Set<Element>();
  root.querySelectorAll("ruby").forEach((ruby) => {
    if (ruby.hasAttribute(DICT_RUBY_ATTRIBUTE)) return;
    // 他の <ruby> の中にある <ruby> は対象にしない
    if (ruby.parentElement?.closest("ruby")) return;
    if (ruby.parentElement) parents.add(ruby.parentElement);
  });
  let total = 0;
  parents.forEach((parent) => {
    total += applyToParent(parent, entries, options.hidden ?? false);
  });
  return total;
}
