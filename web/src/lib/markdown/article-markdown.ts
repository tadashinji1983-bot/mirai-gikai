import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactElement } from "react";
import { Fragment } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { rehypeExternalLinks } from "./rehype-external-links";

const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a || []), "target", "rel"],
  },
};

/**
 * 議会だより記事の Markdown を React Element に変換する。
 * 議案本文用の parseMarkdown と違い、章ごとの囲みや、議案向けの部品の差し込みはしない。
 */
export async function parseArticleMarkdown(
  markdown: string
): Promise<ReactElement> {
  const remarkProcessor = unified().use(remarkParse).use(remarkBreaks);
  const parsed = remarkProcessor.parse(markdown);
  const mdast = (await remarkProcessor.run(parsed)) as typeof parsed;

  const hast = await unified()
    .use(remarkRehype)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeExternalLinks)
    .run(mdast);

  return toJsxRuntime(hast, { Fragment, jsx, jsxs });
}
