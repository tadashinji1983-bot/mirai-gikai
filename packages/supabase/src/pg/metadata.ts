/**
 * データベースの構造（外部キー・主キー/ユニーク・関数の引数と戻り値）を
 * 一度だけ読み込んで保持する。埋め込み取得（`tags(id,label)`）と RPC の
 * 型付き呼び出しに使う。
 */

export interface Queryable {
  query(
    text: string,
    params?: unknown[]
  ): Promise<{ rows: Record<string, unknown>[] }>;
}

export interface ForeignKey {
  name: string;
  table: string;
  cols: string[];
  refTable: string;
  refCols: string[];
}

export interface FunctionMeta {
  name: string;
  argNames: string[];
  argTypes: string[];
  returnsSet: boolean;
  /** void: 戻り値なし / scalar: 単一値 / composite: 行 */
  returnKind: "void" | "scalar" | "composite";
}

export interface DbMetadata {
  fks: ForeignKey[];
  /** テーブル名 → ユニーク（主キー含む）列集合の一覧 */
  uniques: Map<string, string[][]>;
  primaryKeys: Map<string, string[]>;
  functions: Map<string, FunctionMeta>;
}

const FK_SQL = `
select con.conname as name, rel.relname as tbl, frel.relname as ref_tbl,
  array(select a.attname::text from unnest(con.conkey) with ordinality k(n, o)
        join pg_attribute a on a.attrelid = con.conrelid and a.attnum = k.n
        order by k.o) as cols,
  array(select a.attname::text from unnest(con.confkey) with ordinality k(n, o)
        join pg_attribute a on a.attrelid = con.confrelid and a.attnum = k.n
        order by k.o) as ref_cols
from pg_constraint con
join pg_class rel on rel.oid = con.conrelid
join pg_class frel on frel.oid = con.confrelid
join pg_namespace n on n.oid = rel.relnamespace
where con.contype = 'f' and n.nspname = 'public'`;

const UNIQUE_SQL = `
select t.relname as tbl, i.indisprimary as is_primary,
  array(select a.attname::text from unnest(i.indkey::int2[]) with ordinality k(n, o)
        join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.n
        where k.n > 0 order by k.o) as cols
from pg_index i
join pg_class t on t.oid = i.indrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public' and i.indisunique and i.indpred is null`;

const FUNCTION_SQL = `
select p.proname as name, p.proargnames as arg_names, p.proargmodes::text[] as arg_modes,
  p.pronargs as n_args,
  array(select format_type(o, null) from unnest(p.proargtypes::oid[]) with ordinality u(o, ord)
        order by ord) as arg_types,
  p.proretset as returns_set, t.typtype as ret_typtype,
  (p.prorettype = 'void'::regtype) as is_void
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
join pg_type t on t.oid = p.prorettype
where n.nspname = 'public' and p.prokind = 'f'`;

export async function loadMetadata(db: Queryable): Promise<DbMetadata> {
  const [fkRes, uniqRes, fnRes] = await Promise.all([
    db.query(FK_SQL),
    db.query(UNIQUE_SQL),
    db.query(FUNCTION_SQL),
  ]);

  const fks: ForeignKey[] = fkRes.rows.map((r) => ({
    name: r.name as string,
    table: r.tbl as string,
    cols: r.cols as string[],
    refTable: r.ref_tbl as string,
    refCols: r.ref_cols as string[],
  }));

  const uniques = new Map<string, string[][]>();
  const primaryKeys = new Map<string, string[]>();
  for (const r of uniqRes.rows) {
    const tbl = r.tbl as string;
    const cols = r.cols as string[];
    uniques.set(tbl, [...(uniques.get(tbl) ?? []), cols]);
    if (r.is_primary) primaryKeys.set(tbl, cols);
  }

  const functions = new Map<string, FunctionMeta>();
  for (const r of fnRes.rows) {
    const modes = r.arg_modes as string[] | null;
    // 引数名は OUT／TABLE の列名も含むので、入力引数（i, b, v）だけに絞る
    const allNames = (r.arg_names as string[] | null) ?? [];
    const names = allNames.filter(
      (_, i) => !modes || ["i", "b", "v"].includes(modes[i])
    );
    // RETURNS TABLE(列) / OUT 引数がある関数は、列が1つでも「行」を返す
    // （PostgreSQL は列が1つだけだと戻り値の型をその列の型として記録する）
    const hasOutColumns = Boolean(modes?.some((m) => m === "t" || m === "o"));
    const typtype = r.ret_typtype as string;
    functions.set(r.name as string, {
      name: r.name as string,
      argNames: names,
      argTypes: r.arg_types as string[],
      returnsSet: Boolean(r.returns_set),
      returnKind: r.is_void
        ? "void"
        : hasOutColumns || typtype === "c" || typtype === "p"
          ? "composite"
          : "scalar",
    });
  }

  return { fks, uniques, primaryKeys, functions };
}
