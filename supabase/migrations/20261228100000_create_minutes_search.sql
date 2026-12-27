-- 会議録の資料検索。
-- 会議録（PDF）を発言ごとに区切り、検索用の数値（埋め込み、256個の数値）と一緒に保存する。
-- AIが質問に答えるとき、近い発言を探して根拠にする。
create table if not exists minutes_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date date,
  source_url text,
  page_count integer not null default 0,
  chunk_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists minutes_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references minutes_documents(id) on delete cascade,
  chunk_index integer not null,
  page integer not null,
  speaker text not null default '',
  content text not null,
  -- 長さ1にそろえた数値。内積が「近さ」になる
  embedding real[] not null
);

create index if not exists minutes_chunks_document_id_idx
  on minutes_chunks (document_id, chunk_index);

alter table minutes_documents enable row level security;
alter table minutes_chunks enable row level security;

-- 質問に近い発言を、近い順に返す。
-- query_embedding は、長さ1にそろえた数値の並び（JSON配列）。
create or replace function search_minutes_chunks(
  query_embedding jsonb,
  match_count integer default 6
)
returns table (
  id uuid,
  document_id uuid,
  title text,
  meeting_date date,
  source_url text,
  page integer,
  speaker text,
  content text,
  similarity double precision
)
language sql
stable
as $$
  with q as (
    select array_agg(v::real order by ord) as vec
    from jsonb_array_elements_text(query_embedding) with ordinality as t(v, ord)
  )
  select
    c.id,
    c.document_id,
    d.title,
    d.meeting_date,
    d.source_url,
    c.page,
    c.speaker,
    c.content,
    (
      select coalesce(sum(a * b), 0)::double precision
      from unnest(c.embedding, q.vec) as u(a, b)
    ) as similarity
  from minutes_chunks c
  join minutes_documents d on d.id = c.document_id
  cross join q
  order by similarity desc
  limit least(greatest(match_count, 1), 20)
$$;
