/**
 * PostgREST 形式の select 文字列（例: "id, tags(id,label), bill:bills!inner(id)"）を
 * 解析して木構造にする。外部依存なしの純粋関数。
 */

export type SelectItem =
  | { kind: "star" }
  | { kind: "column"; name: string; alias: string; cast?: string }
  | {
      kind: "embed";
      /** select 文字列中の名前（テーブル名、または alias:table の table 側） */
      table: string;
      /** 出力 JSON のキー名 */
      alias: string;
      /** `!inner` / `!left` 以外のヒント（外部キー列名または制約名） */
      hint?: string;
      inner: boolean;
      items: SelectItem[];
    };

const IDENT = /[A-Za-z0-9_]/;

export function parseSelect(input: string | undefined | null): SelectItem[] {
  const src = (input ?? "").trim();
  if (src === "") return [{ kind: "star" }];

  let pos = 0;

  const skipWs = () => {
    while (pos < src.length && /\s/.test(src[pos])) pos++;
  };

  const readIdent = (): string => {
    skipWs();
    const start = pos;
    while (pos < src.length && IDENT.test(src[pos])) pos++;
    if (start === pos) {
      throw new Error(
        `select の解析に失敗しました（${pos} 文字目付近）: ${src}`
      );
    }
    return src.slice(start, pos);
  };

  const parseList = (): SelectItem[] => {
    const items: SelectItem[] = [];
    for (;;) {
      skipWs();
      items.push(parseItem());
      skipWs();
      if (src[pos] === ",") {
        pos++;
        continue;
      }
      return items;
    }
  };

  const parseItem = (): SelectItem => {
    skipWs();
    if (src[pos] === "*") {
      pos++;
      return { kind: "star" };
    }
    let name = readIdent();
    let alias = name;
    skipWs();
    // alias:name（"::" はキャストなので除く）
    if (src[pos] === ":" && src[pos + 1] !== ":") {
      pos++;
      alias = name;
      name = readIdent();
    }
    let hint: string | undefined;
    let inner = false;
    skipWs();
    while (src[pos] === "!") {
      pos++;
      const h = readIdent();
      if (h === "inner") inner = true;
      else if (h === "left") inner = false;
      else hint = h;
    }
    skipWs();
    if (src[pos] === "(") {
      pos++;
      const items = parseList();
      skipWs();
      if (src[pos] !== ")") {
        throw new Error(`select の ")" が閉じていません: ${src}`);
      }
      pos++;
      return { kind: "embed", table: name, alias, hint, inner, items };
    }
    let cast: string | undefined;
    if (src[pos] === ":" && src[pos + 1] === ":") {
      pos += 2;
      cast = readIdent();
    }
    return { kind: "column", name, alias, cast };
  };

  const items = parseList();
  skipWs();
  if (pos < src.length) {
    throw new Error(`select の解析に失敗しました（${pos} 文字目付近）: ${src}`);
  }
  return items;
}
