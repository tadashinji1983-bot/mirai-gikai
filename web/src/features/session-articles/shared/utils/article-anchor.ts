/** 記事ページの中で、記事の位置を示す id（トップの注目記事からのリンク先） */
export function articleAnchorId(slug: string): string {
  return `article-${slug}`;
}
