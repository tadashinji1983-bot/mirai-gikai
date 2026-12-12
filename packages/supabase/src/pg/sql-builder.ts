/**
 * PostgREST 互換の問い合わせ（select / filter / order / embed）を SQL に変換する。
 * 結果は PostgREST と同じく JSON で受け取る（行は json_agg / row_to_json）。
 */

import type { FilterNode } from "./filter-parser";
import type { DbMetadata } from "./metadata";
import { type SelectItem, parseSelect } from "./select-parser";

export interface OrderSpec {
  col: string;
  ascending: boolean;
  nullsFirst?: boolean;
  /** 埋め込みテーブルの並び替え（例: "a.b"）。トップレベルは未指定 */
  path: string[];
}

export function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** 値を SQL パラメータに積み、$n を返す */
export class SqlContext {
  readonly values: unknown[];
  private aliasCounter = 0;

  constructor(
    readonly meta: DbMetadata,
    initialValues: unknown[] = []
  ) {
    this.values = [...initialValues];
  }

  param(value: unknown): string {
    this.values.push(normalizeValue(value));
    return `$${this.values.length}`;
  }

  /** 変換せずそのまま積む（JSON 文字列など） */
  rawParam(value: unknown): string {
    this.values.push(value);
    return `$${this.values.length}`;
  }

  nextAlias(): string {
    return `t${this.aliasCounter++}`;
  }
}

function normalizeValue(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(normalizeValue);
  if (v !== null && typeof v === "object") return JSON.stringify(v);
  return v;
}

// ---------- 埋め込みの計画 ----------

type EmbedItem = Extract<SelectItem, { kind: "embed" }>;

export interface EmbedPlan {
  item: EmbedItem;
  where: FilterNode[];
  orders: OrderSpec[];
  children: EmbedPlan[];
}

export function buildPlans(items: SelectItem[]): EmbedPlan[] {
  return items
    .filter((i): i is EmbedItem => i.kind === "embed")
    .map((item) => ({
      item,
      where: [],
      orders: [],
      children: buildPlans(item.items),
    }));
}

function findPlan(plans: EmbedPlan[], path: string[]): EmbedPlan | undefined {
  let level = plans;
  let found: EmbedPlan | undefined;
  for (const name of path) {
    found =
      level.find((p) => p.item.alias === name) ??
      level.find((p) => p.item.table === name);
    if (!found) return undefined;
    level = found.children;
  }
  return found;
}

/** パス付きフィルタ・並び替えを埋め込み側へ振り分け、トップレベル分を返す */
export function routeToEmbeds(
  plans: EmbedPlan[],
  filters: FilterNode[]
): FilterNode[] {
  const top: FilterNode[] = [];
  for (const f of filters) {
    if (f.type === "cond" && f.path.length > 0) {
      const plan = findPlan(plans, f.path);
      if (!plan) {
        throw new Error(
          `埋め込み "${f.path.join(".")}" が select に含まれていません`
        );
      }
      plan.where.push({ ...f, path: [] });
    } else {
      top.push(f);
    }
  }
  return top;
}

export function routeOrders(
  plans: EmbedPlan[],
  orders: OrderSpec[]
): OrderSpec[] {
  const top: OrderSpec[] = [];
  for (const o of orders) {
    if (o.path.length > 0) {
      const plan = findPlan(plans, o.path);
      if (!plan) {
        throw new Error(`並び替え対象の埋め込み "${o.path.join(".")}" がありません`);
      }
      plan.orders.push({ ...o, path: [] });
    } else {
      top.push(o);
    }
  }
  return top;
}

// ---------- 関係（外部キー）の解決 ----------

interface Relation {
  kind: "one" | "many";
  childTable: string;
  /** 親の別名・子の別名から結合条件を作る */
  join: (parentAlias: string, childAlias: string) => string[];
}

function resolveRelation(
  meta: DbMetadata,
  parentTable: string,
  embed: EmbedItem
): Relation {
  const child = embed.table;
  const hint = embed.hint;
  const matchesHint = (fk: { name: string; cols: string[] }) =>
    !hint || fk.name === hint || fk.cols.includes(hint);

  // 親が外部キーを持つ（多対一）
  const toOne = meta.fks.filter(
    (fk) => fk.table === parentTable && fk.refTable === child && matchesHint(fk)
  );
  // 子が外部キーを持つ（一対多／一対一）
  const toMany = meta.fks.filter(
    (fk) => fk.table === child && fk.refTable === parentTable && matchesHint(fk)
  );

  const candidates = toOne.length + toMany.length;
  if (candidates === 0) {
    throw new Error(
      `テーブル "${parentTable}" と "${child}" の間に関係（外部キー）が見つかりません`
    );
  }
  if (candidates > 1) {
    throw new Error(
      `テーブル "${parentTable}" と "${child}" の間に複数の関係があります。` +
        `select で !<外部キー列名> を指定してください`
    );
  }

  if (toOne.length === 1) {
    const fk = toOne[0];
    return {
      kind: "one",
      childTable: child,
      join: (p, c) =>
        fk.cols.map(
          (col, i) =>
            `${c}.${quoteIdent(fk.refCols[i])} = ${p}.${quoteIdent(col)}`
        ),
    };
  }

  const fk = toMany[0];
  const uniqueSets = meta.uniques.get(child) ?? [];
  const isUnique = uniqueSets.some(
    (u) => u.length === fk.cols.length && fk.cols.every((c) => u.includes(c))
  );
  return {
    kind: isUnique ? "one" : "many",
    childTable: child,
    join: (p, c) =>
      fk.cols.map(
        (col, i) =>
          `${c}.${quoteIdent(col)} = ${p}.${quoteIdent(fk.refCols[i])}`
      ),
  };
}

// ---------- フィルタ → SQL ----------

function renderCondition(
  ctx: SqlContext,
  node: Extract<FilterNode, { type: "cond" }>,
  alias: string
): string {
  const col = `${alias}.${quoteIdent(node.col)}`;
  const { op, value } = node;
  let sql: string;
  switch (op) {
    case "eq":
      sql = `${col} = ${ctx.param(value)}`;
      break;
    case "neq":
      sql = `${col} <> ${ctx.param(value)}`;
      break;
    case "gt":
      sql = `${col} > ${ctx.param(value)}`;
      break;
    case "gte":
      sql = `${col} >= ${ctx.param(value)}`;
      break;
    case "lt":
      sql = `${col} < ${ctx.param(value)}`;
      break;
    case "lte":
      sql = `${col} <= ${ctx.param(value)}`;
      break;
    case "like":
      sql = `${col} like ${ctx.param(value)}`;
      break;
    case "ilike":
      sql = `${col} ilike ${ctx.param(value)}`;
      break;
    case "is":
      if (value === null) sql = `${col} is null`;
      else if (value === true) sql = `${col} is true`;
      else if (value === false) sql = `${col} is false`;
      else throw new Error(`is の値が不正です: ${String(value)}`);
      break;
    case "in": {
      if (!Array.isArray(value)) throw new Error("in には配列を渡してください");
      sql = `${col} = any(${ctx.param(value)})`;
      break;
    }
    default:
      throw new Error(`未対応のフィルタ演算子です: ${op}`);
  }
  return node.negate ? `not (${sql})` : sql;
}

export function renderFilters(
  ctx: SqlContext,
  nodes: FilterNode[],
  alias: string
): string[] {
  return nodes.map((n) => renderFilterNode(ctx, n, alias));
}

function renderFilterNode(
  ctx: SqlContext,
  node: FilterNode,
  alias: string
): string {
  if (node.type === "cond") return renderCondition(ctx, node, alias);
  const parts = node.items.map((i) => renderFilterNode(ctx, i, alias));
  if (parts.length === 0) return node.negate ? "true" : "false";
  const joined = parts.join(node.mode === "or" ? " or " : " and ");
  return node.negate ? `not (${joined})` : `(${joined})`;
}

export function renderOrderBy(orders: OrderSpec[], alias: string): string {
  if (orders.length === 0) return "";
  const parts = orders.map((o) => {
    let s = `${alias}.${quoteIdent(o.col)} ${o.ascending ? "asc" : "desc"}`;
    if (o.nullsFirst === true) s += " nulls first";
    else if (o.nullsFirst === false) s += " nulls last";
    return s;
  });
  return ` order by ${parts.join(", ")}`;
}

// ---------- select リスト・埋め込み ----------

/** `!inner` の埋め込みごとの exists 条件（親の絞り込み用） */
function renderInnerConditions(
  ctx: SqlContext,
  plans: EmbedPlan[],
  table: string,
  alias: string
): string[] {
  const conds: string[] = [];
  for (const plan of plans) {
    if (!plan.item.inner) continue;
    const rel = resolveRelation(ctx.meta, table, plan.item);
    const cAlias = ctx.nextAlias();
    const where = [
      ...rel.join(alias, cAlias),
      ...renderFilters(ctx, plan.where, cAlias),
      ...renderInnerConditions(ctx, plan.children, rel.childTable, cAlias),
    ];
    conds.push(
      `exists (select 1 from public.${quoteIdent(rel.childTable)} ${cAlias} where ${where.join(" and ")})`
    );
  }
  return conds;
}

export function renderSelectList(
  ctx: SqlContext,
  items: SelectItem[],
  plans: EmbedPlan[],
  table: string,
  alias: string
): string {
  const exprs: string[] = [];
  let planIdx = 0;
  for (const item of items) {
    if (item.kind === "star") {
      exprs.push(`${alias}.*`);
    } else if (item.kind === "column") {
      const cast = item.cast ? `::${item.cast}` : "";
      exprs.push(
        `${alias}.${quoteIdent(item.name)}${cast} as ${quoteIdent(item.alias)}`
      );
    } else {
      const plan = plans[planIdx++];
      exprs.push(renderEmbed(ctx, plan, table, alias));
    }
  }
  return exprs.join(", ");
}

function renderEmbed(
  ctx: SqlContext,
  plan: EmbedPlan,
  parentTable: string,
  parentAlias: string
): string {
  const rel = resolveRelation(ctx.meta, parentTable, plan.item);
  const cAlias = ctx.nextAlias();
  const list = renderSelectList(
    ctx,
    plan.item.items,
    plan.children,
    rel.childTable,
    cAlias
  );
  const where = [
    ...rel.join(parentAlias, cAlias),
    ...renderFilters(ctx, plan.where, cAlias),
    ...renderInnerConditions(ctx, plan.children, rel.childTable, cAlias),
  ];
  const order = renderOrderBy(plan.orders, cAlias);
  const from = `from public.${quoteIdent(rel.childTable)} ${cAlias} where ${where.join(" and ")}${order}`;
  const key = quoteIdent(plan.item.alias);
  if (rel.kind === "one") {
    return `(select row_to_json(_e) from (select ${list} ${from} limit 1) _e) as ${key}`;
  }
  return `(select coalesce(json_agg(row_to_json(_e)), '[]'::json) from (select ${list} ${from}) _e) as ${key}`;
}

// ---------- select 文全体 ----------

export interface SelectQuerySpec {
  /** FROM に入れるソース SQL（例: `public."bills"` / `_m`）。別名は t0 を付ける */
  source: string;
  /** ソースのテーブル名（埋め込みの関係解決に使う） */
  table: string;
  select: string | undefined;
  filters: FilterNode[];
  orders: OrderSpec[];
  limit?: number;
  offset?: number;
  /** source の SQL が既に使っているパラメータ（$1..$n）の値 */
  initialValues?: unknown[];
}

export interface BuiltSelect {
  text: string;
  values: unknown[];
  countText: string;
  countValues: unknown[];
}

export function buildSelectQuery(
  meta: DbMetadata,
  spec: SelectQuerySpec
): BuiltSelect {
  const items = parseSelect(spec.select);
  const plans = buildPlans(items);
  const topFilters = routeToEmbeds(plans, spec.filters);
  const topOrders = routeOrders(plans, spec.orders);

  const build = (forCount: boolean) => {
    const ctx = new SqlContext(meta, spec.initialValues);
    const alias = ctx.nextAlias();
    const conds = [
      ...renderFilters(ctx, topFilters, alias),
      ...renderInnerConditions(ctx, plans, spec.table, alias),
    ];
    const where = conds.length ? ` where ${conds.join(" and ")}` : "";
    if (forCount) {
      return {
        text: `select count(*)::bigint as count from ${spec.source} ${alias}${where}`,
        values: ctx.values,
      };
    }
    const list = renderSelectList(ctx, items, plans, spec.table, alias);
    const order = renderOrderBy(topOrders, alias);
    const limit = spec.limit !== undefined ? ` limit ${Math.max(0, Math.floor(spec.limit))}` : "";
    const offset = spec.offset ? ` offset ${Math.max(0, Math.floor(spec.offset))}` : "";
    return {
      text:
        `select coalesce(json_agg(row_to_json(_t)), '[]'::json) as data from ` +
        `(select ${list} from ${spec.source} ${alias}${where}${order}${limit}${offset}) _t`,
      values: ctx.values,
    };
  };

  const main = build(false);
  const count = build(true);
  return {
    text: main.text,
    values: main.values,
    countText: count.text,
    countValues: count.values,
  };
}
