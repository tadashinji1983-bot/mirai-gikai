/**
 * フィルタの木構造と、`.or("a.eq.1,and(b.gt.2,c.lt.3)")` 形式の文字列の解析。
 * 外部依存なしの純粋関数。
 */

export type FilterNode =
  | {
      type: "cond";
      /** 埋め込みテーブルへのパス（例: ["bills", "bill_contents"]）。トップレベルは [] */
      path: string[];
      col: string;
      op: string;
      value: unknown;
      negate: boolean;
    }
  | {
      type: "group";
      mode: "and" | "or";
      negate: boolean;
      items: FilterNode[];
    };

export const SIMPLE_OPS = [
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "like",
  "ilike",
  "is",
  "in",
] as const;

/** "a.b.col" を path=["a","b"], col="col" に分ける */
export function splitColumnPath(column: string): {
  path: string[];
  col: string;
} {
  const parts = column.split(".");
  const col = parts.pop() as string;
  return { path: parts, col };
}

/** トップレベルのカンマで分割（括弧・引用符の中は無視） */
function splitTopLevel(input: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inQuote = false;
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuote) {
      if (ch === "\\") i++;
      else if (ch === '"') inQuote = false;
      continue;
    }
    if (ch === '"') inQuote = true;
    else if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      out.push(input.slice(start, i));
      start = i + 1;
    }
  }
  const last = input.slice(start);
  if (last.trim() !== "") out.push(last);
  return out.map((s) => s.trim());
}

function unquote(raw: string): string {
  const v = raw.trim();
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) {
    return v.slice(1, -1).replace(/\\(.)/g, "$1");
  }
  return v;
}

/** `(a,b,"c d")` 形式のリストを配列にする */
export function parseInList(raw: string): string[] {
  const v = raw.trim();
  const inner = v.startsWith("(") && v.endsWith(")") ? v.slice(1, -1) : v;
  return splitTopLevel(inner).map(unquote);
}

/** is 演算子の右辺（文字列）を値にする */
function parseIsValue(raw: string): unknown {
  const v = raw.trim().toLowerCase();
  if (v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "unknown") return null;
  throw new Error(`is の値が不正です: ${raw}`);
}

function parseCondToken(token: string): FilterNode {
  const grp = token.match(/^(not\.)?(and|or)\(([\s\S]*)\)$/);
  if (grp) {
    return {
      type: "group",
      mode: grp[2] as "and" | "or",
      negate: Boolean(grp[1]),
      items: splitTopLevel(grp[3]).map(parseCondToken),
    };
  }
  const firstDot = token.indexOf(".");
  if (firstDot < 0) throw new Error(`or/and の条件が不正です: ${token}`);
  const column = token.slice(0, firstDot);
  let rest = token.slice(firstDot + 1);
  let negate = false;
  if (rest.startsWith("not.")) {
    negate = true;
    rest = rest.slice(4);
  }
  const opEnd = rest.indexOf(".");
  if (opEnd < 0) throw new Error(`or/and の条件が不正です: ${token}`);
  const op = rest.slice(0, opEnd);
  const rawValue = rest.slice(opEnd + 1);
  let value: unknown;
  if (op === "in") value = parseInList(rawValue);
  else if (op === "is") value = parseIsValue(rawValue);
  else value = unquote(rawValue);
  const { path, col } = splitColumnPath(column);
  return { type: "cond", path, col, op, value, negate };
}

/** `.or(...)` に渡される文字列を OR グループにする */
export function parseOrString(input: string): FilterNode {
  return {
    type: "group",
    mode: "or",
    negate: false,
    items: splitTopLevel(input).map(parseCondToken),
  };
}
