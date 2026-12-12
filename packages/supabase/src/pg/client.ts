/**
 * supabase-js の `from().select().eq()...` / `rpc()` と同じ書き方で、
 * 普通の PostgreSQL（Neon など）に直接つなぐクライアント。
 * 結果の形（{ data, error, count }）と PGRST116 などのエラーコードも合わせてある。
 */

import {
  type FilterNode,
  parseInList,
  parseOrString,
  splitColumnPath,
} from "./filter-parser";
import { createPgStorage } from "./storage";
import {
  type DbMetadata,
  type FunctionMeta,
  type Queryable,
  loadMetadata,
} from "./metadata";
import {
  type OrderSpec,
  SqlContext,
  buildSelectQuery,
  quoteIdent,
  renderFilters,
} from "./sql-builder";

export interface PgError {
  name: "PostgrestError";
  message: string;
  details: string | null;
  hint: string | null;
  code: string;
}

export interface PgResult {
  data: unknown;
  error: PgError | null;
  count: number | null;
  status: number;
  statusText: string;
}

const META_TTL_MS = 5 * 60 * 1000;

/** メタデータをキャッシュしつつ問い合わせを流す */
export class PgDb {
  private metaPromise?: Promise<DbMetadata>;
  private metaLoadedAt = 0;

  constructor(readonly pool: Queryable) {}

  query(text: string, values?: unknown[]) {
    return this.pool.query(text, values);
  }

  meta(): Promise<DbMetadata> {
    const now = Date.now();
    if (!this.metaPromise || now - this.metaLoadedAt > META_TTL_MS) {
      this.metaLoadedAt = now;
      this.metaPromise = loadMetadata(this.pool).catch((e) => {
        this.metaPromise = undefined;
        throw e;
      });
    }
    return this.metaPromise;
  }
}

class QueryError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details: string | null = null
  ) {
    super(message);
  }
}

function toPgError(e: unknown): PgError {
  if (e instanceof QueryError) {
    return {
      name: "PostgrestError",
      message: e.message,
      details: e.details,
      hint: null,
      code: e.code,
    };
  }
  const err = e as {
    message?: string;
    code?: string;
    detail?: string;
    hint?: string;
  };
  return {
    name: "PostgrestError",
    message: err?.message ?? String(e),
    details: err?.detail ?? null,
    hint: err?.hint ?? null,
    // SQLSTATE（23505 など）。pg 以外のエラーは PGRST000
    code: err?.code ?? "PGRST000",
  };
}

type Source =
  | { kind: "table"; table: string }
  | { kind: "rpc"; fn: string; args: Record<string, unknown> };

type Op = "select" | "insert" | "update" | "upsert" | "delete";

export class PgQueryBuilder implements PromiseLike<PgResult> {
  private op: Op = "select";
  private selectStr: string | undefined;
  private returning = false;
  private countMode: string | undefined;
  private head = false;
  private filters: FilterNode[] = [];
  private orders: OrderSpec[] = [];
  private limitN: number | undefined;
  private offsetN: number | undefined;
  private body: unknown;
  private upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  /** false のとき、行ごとに未指定の列は NULL ではなく DEFAULT にする */
  private defaultToNull = true;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private shouldThrow = false;

  constructor(
    private readonly db: PgDb,
    private readonly source: Source
  ) {}

  // ----- 操作 -----
  select(columns?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") {
      this.selectStr = columns;
      this.countMode = opts?.count;
      this.head = Boolean(opts?.head);
    } else {
      this.returning = true;
      this.selectStr = columns;
    }
    return this;
  }
  insert(values: unknown, opts?: { defaultToNull?: boolean }) {
    this.op = "insert";
    this.body = values;
    this.defaultToNull = opts?.defaultToNull ?? true;
    return this;
  }
  update(values: unknown) {
    this.op = "update";
    this.body = values;
    return this;
  }
  upsert(
    values: unknown,
    opts?: {
      onConflict?: string;
      ignoreDuplicates?: boolean;
      defaultToNull?: boolean;
    }
  ) {
    this.op = "upsert";
    this.body = values;
    this.upsertOpts = opts ?? {};
    this.defaultToNull = opts?.defaultToNull ?? true;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }

  // ----- フィルタ -----
  private addCond(column: string, op: string, value: unknown, negate = false) {
    const { path, col } = splitColumnPath(column);
    this.filters.push({ type: "cond", path, col, op, value, negate });
    return this;
  }
  eq(c: string, v: unknown) {
    return this.addCond(c, "eq", v);
  }
  neq(c: string, v: unknown) {
    return this.addCond(c, "neq", v);
  }
  gt(c: string, v: unknown) {
    return this.addCond(c, "gt", v);
  }
  gte(c: string, v: unknown) {
    return this.addCond(c, "gte", v);
  }
  lt(c: string, v: unknown) {
    return this.addCond(c, "lt", v);
  }
  lte(c: string, v: unknown) {
    return this.addCond(c, "lte", v);
  }
  like(c: string, v: unknown) {
    return this.addCond(c, "like", v);
  }
  ilike(c: string, v: unknown) {
    return this.addCond(c, "ilike", v);
  }
  is(c: string, v: unknown) {
    return this.addCond(c, "is", v);
  }
  in(c: string, v: unknown[]) {
    return this.addCond(c, "in", v);
  }
  not(c: string, op: string, v: unknown) {
    const value =
      op === "in" && typeof v === "string"
        ? parseInList(v)
        : op === "is" && typeof v === "string"
          ? ({ null: null, true: true, false: false } as Record<string, unknown>)[
              v.toLowerCase()
            ]
          : v;
    return this.addCond(c, op, value, true);
  }
  filter(c: string, op: string, v: unknown) {
    const value =
      op === "in" && typeof v === "string"
        ? parseInList(v)
        : op === "is" && typeof v === "string"
          ? ({ null: null, true: true, false: false } as Record<string, unknown>)[
              v.toLowerCase()
            ]
          : v;
    return this.addCond(c, op, value);
  }
  match(query: Record<string, unknown>) {
    for (const [k, v] of Object.entries(query)) this.eq(k, v);
    return this;
  }
  or(filters: string) {
    this.filters.push(parseOrString(filters));
    return this;
  }

  // ----- 修飾 -----
  order(
    column: string,
    opts?: {
      ascending?: boolean;
      nullsFirst?: boolean;
      referencedTable?: string;
      foreignTable?: string;
    }
  ) {
    const refTable = opts?.referencedTable ?? opts?.foreignTable;
    this.orders.push({
      col: column,
      ascending: opts?.ascending ?? true,
      nullsFirst: opts?.nullsFirst,
      path: refTable ? refTable.split(".") : [],
    });
    return this;
  }
  limit(n: number) {
    this.limitN = n;
    return this;
  }
  range(from: number, to: number) {
    this.offsetN = from;
    this.limitN = to - from + 1;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }
  throwOnError() {
    this.shouldThrow = true;
    return this;
  }
  returns() {
    return this;
  }
  abortSignal() {
    return this;
  }

  // ----- 実行 -----
  then<R1 = PgResult, R2 = never>(
    onfulfilled?: ((value: PgResult) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null
  ): PromiseLike<R1 | R2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<PgResult> {
    try {
      const result = await this.run();
      if (this.shouldThrow && result.error) {
        throw Object.assign(new Error(result.error.message), result.error);
      }
      return result;
    } catch (e) {
      if (this.shouldThrow) throw e;
      return {
        data: null,
        error: toPgError(e),
        count: null,
        status: 400,
        statusText: "Bad Request",
      };
    }
  }

  private ok(data: unknown, count: number | null, status = 200): PgResult {
    return { data, error: null, count, status, statusText: "OK" };
  }

  private shape(rows: unknown[], count: number | null): PgResult {
    if (this.mode === "many") return this.ok(rows, count);
    if (rows.length === 1) return this.ok(rows[0], count);
    if (rows.length === 0 && this.mode === "maybeSingle") {
      return this.ok(null, count);
    }
    throw new QueryError(
      "JSON object requested, multiple (or no) rows returned",
      "PGRST116",
      `The result contains ${rows.length} rows`
    );
  }

  private async run(): Promise<PgResult> {
    const meta = await this.db.meta();
    if (this.source.kind === "rpc") return this.runRpc(meta, this.source);
    const table = this.source.table;
    if (this.op === "select") {
      return this.runSelect(meta, `public.${quoteIdent(table)}`, table, []);
    }
    return this.runMutation(meta, table);
  }

  private async runSelect(
    meta: DbMetadata,
    source: string,
    table: string,
    initialValues: unknown[]
  ): Promise<PgResult> {
    const built = buildSelectQuery(meta, {
      source,
      table,
      select: this.selectStr,
      filters: this.filters,
      orders: this.orders,
      limit: this.limitN,
      offset: this.offsetN,
      initialValues,
    });
    const wantCount = this.countMode !== undefined;
    const [main, cnt] = await Promise.all([
      this.head ? null : this.db.query(built.text, built.values),
      wantCount ? this.db.query(built.countText, built.countValues) : null,
    ]);
    const count = cnt ? Number(cnt.rows[0].count) : null;
    if (!main) return this.ok(null, count);
    return this.shape(main.rows[0].data as unknown[], count);
  }

  private async runMutation(meta: DbMetadata, table: string): Promise<PgResult> {
    const target = `public.${quoteIdent(table)}`;
    const ctx = new SqlContext(meta);
    let stmt: string;
    // 複数グループの insert は、データ変更を含む CTE を最上位に並べる必要がある
    let leadingCtes: string[] = [];

    // トップレベルの条件は更新・削除の WHERE に、埋め込み側の条件は戻り値の整形に使う
    const embeddedFilters = this.filters.filter(
      (f) => f.type === "cond" && f.path.length > 0
    );
    const topFilters = this.filters.filter(
      (f) => !(f.type === "cond" && f.path.length > 0)
    );

    if (this.op === "insert" || this.op === "upsert") {
      const rows = (Array.isArray(this.body) ? this.body : [this.body]) as Record<
        string,
        unknown
      >[];
      if (rows.length === 0) return this.ok(this.returning ? [] : null, null);

      const conflict =
        this.op === "upsert"
          ? this.upsertOpts.onConflict
            ? this.upsertOpts.onConflict.split(",").map((s) => s.trim())
            : (meta.primaryKeys.get(table) ?? [])
          : [];
      if (this.op === "upsert" && conflict.length === 0) {
        throw new QueryError(
          `テーブル "${table}" に主キーがないため onConflict が必要です`,
          "PGRST102"
        );
      }

      const buildInsert = (group: Record<string, unknown>[], cols: string[]) => {
        if (cols.length === 0) {
          throw new QueryError("挿入する列がありません", "PGRST102");
        }
        const colList = cols.map(quoteIdent).join(", ");
        const p = ctx.rawParam(JSON.stringify(group));
        let sql =
          `insert into ${target} (${colList}) select ${colList} ` +
          `from json_populate_recordset(null::${target}, ${p}::json)`;
        if (this.op === "upsert") {
          const updatable = cols.filter((c) => !conflict.includes(c));
          sql += ` on conflict (${conflict.map(quoteIdent).join(", ")}) `;
          sql +=
            this.upsertOpts.ignoreDuplicates || updatable.length === 0
              ? "do nothing"
              : `do update set ${updatable
                  .map((c) => `${quoteIdent(c)} = excluded.${quoteIdent(c)}`)
                  .join(", ")}`;
        }
        return sql;
      };

      // 既定: 全行の列の和集合で 1 文（未指定の行は NULL）。
      // defaultToNull: false: 同じ列構成の連続した行ごとに分け、未指定の列は DEFAULT にする
      const groups: { rows: Record<string, unknown>[]; cols: string[] }[] = [];
      if (this.defaultToNull) {
        groups.push({
          rows,
          cols: [...new Set(rows.flatMap((r) => Object.keys(r)))],
        });
      } else {
        for (const row of rows) {
          const cols = Object.keys(row);
          const key = [...cols].sort().join("\u0000");
          const last = groups[groups.length - 1];
          if (last && [...last.cols].sort().join("\u0000") === key) {
            last.rows.push(row);
          } else {
            groups.push({ rows: [row], cols });
          }
        }
      }

      if (groups.length === 1) {
        stmt = buildInsert(groups[0].rows, groups[0].cols);
        if (this.returning) stmt += " returning *";
      } else {
        // 入力順を保つため、グループごとの CTE を順に UNION ALL する
        leadingCtes = groups.map(
          (g, i) => `_g${i} as (${buildInsert(g.rows, g.cols)} returning *)`
        );
        stmt = groups.map((_, i) => `select * from _g${i}`).join(" union all ");
      }
    } else if (this.op === "update") {
      const values = this.body as Record<string, unknown>;
      const cols = Object.keys(values ?? {});
      if (cols.length === 0) {
        throw new QueryError("更新する列がありません", "EMPTY_UPDATE");
      }
      const p = ctx.rawParam(JSON.stringify(values));
      const alias = ctx.nextAlias();
      const conds = renderFilters(ctx, topFilters, alias);
      stmt =
        `update ${target} ${alias} set ` +
        cols.map((c) => `${quoteIdent(c)} = _p.${quoteIdent(c)}`).join(", ") +
        ` from (select * from json_populate_record(null::${target}, ${p}::json)) _p` +
        (conds.length ? ` where ${conds.join(" and ")}` : "");
      if (this.returning) stmt += ` returning ${alias}.*`;
    } else {
      const alias = ctx.nextAlias();
      const conds = renderFilters(ctx, topFilters, alias);
      stmt =
        `delete from ${target} ${alias}` +
        (conds.length ? ` where ${conds.join(" and ")}` : "");
      if (this.returning) stmt += ` returning ${alias}.*`;
    }

    if (!this.returning) {
      await this.db.query(
        leadingCtes.length ? `with ${leadingCtes.join(", ")} select 1` : stmt,
        ctx.values
      );
      return this.ok(null, null, this.op === "insert" ? 201 : 204);
    }

    const built = buildSelectQuery(meta, {
      source: "_m",
      table,
      select: this.selectStr ?? "*",
      filters: embeddedFilters,
      orders: this.orders,
      limit: this.limitN,
      offset: this.offsetN,
      initialValues: ctx.values,
    });
    const ctes = [...leadingCtes, `_m as (${stmt})`].join(", ");
    const res = await this.db.query(`with ${ctes} ${built.text}`, built.values);
    return this.shape(res.rows[0].data as unknown[], null);
  }

  private async runRpc(
    meta: DbMetadata,
    src: Extract<Source, { kind: "rpc" }>
  ): Promise<PgResult> {
    const fn = meta.functions.get(src.fn);
    if (!fn) {
      throw new QueryError(
        `関数 public.${src.fn} が見つかりません`,
        "PGRST202"
      );
    }
    const ctx = new SqlContext(meta);
    const callArgs = buildRpcArgs(ctx, fn, src.args);
    const call = `public.${quoteIdent(fn.name)}(${callArgs})`;

    if (fn.returnKind === "void") {
      await this.db.query(`select ${call}`, ctx.values);
      return this.ok(null, null, 204);
    }
    if (fn.returnKind === "scalar" && !fn.returnsSet) {
      const res = await this.db.query(
        `select to_json(${call}) as data`,
        ctx.values
      );
      return this.ok(res.rows[0].data ?? null, null);
    }
    if (fn.returnKind === "scalar" && fn.returnsSet) {
      const res = await this.db.query(
        `select coalesce(json_agg(_x), '[]'::json) as data from (select ${call} as _x) _s`,
        ctx.values
      );
      return this.shape(res.rows[0].data as unknown[], null);
    }
    if (!fn.returnsSet) {
      const res = await this.db.query(
        `select row_to_json(_f) as data from ${call} _f`,
        ctx.values
      );
      return this.ok(res.rows[0]?.data ?? null, null);
    }
    return this.runSelect(meta, call, fn.name, ctx.values);
  }
}

function buildRpcArgs(
  ctx: SqlContext,
  fn: FunctionMeta,
  args: Record<string, unknown>
): string {
  const parts: string[] = [];
  for (const [name, value] of Object.entries(args ?? {})) {
    const idx = fn.argNames.indexOf(name);
    if (idx < 0) {
      throw new QueryError(
        `関数 public.${fn.name} に引数 "${name}" はありません`,
        "PGRST202"
      );
    }
    const type = fn.argTypes[idx];
    const isJson = type === "json" || type === "jsonb";
    const p =
      value === null || value === undefined
        ? ctx.rawParam(null)
        : isJson
          ? ctx.rawParam(JSON.stringify(value))
          : ctx.param(value);
    parts.push(`${quoteIdent(name)} := ${p}::${type}`);
  }
  return parts.join(", ");
}

export interface PgClient {
  storage: ReturnType<typeof createPgStorage>;
  from(table: string): PgQueryBuilder;
  rpc(
    fn: string,
    args?: Record<string, unknown>,
    options?: unknown
  ): PgQueryBuilder;
}

export function createPgClient(pool: Queryable): PgClient {
  const db = new PgDb(pool);
  return {
    storage: createPgStorage(pool),
    from: (table) => new PgQueryBuilder(db, { kind: "table", table }),
    rpc: (fn, args = {}) => new PgQueryBuilder(db, { kind: "rpc", fn, args }),
  };
}
