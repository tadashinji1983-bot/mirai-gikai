-- 採決状況（議員ごとの賛否）。元データは議会だよりの「採決状況」の表。
--  session_members: 会期ごとの議員名簿（議長を含む）
--  bill_votes:      議案ごと・議員ごとの賛否
--  bills.vote_result: 議決の結果（可決・認定・同意など）

create table if not exists session_members (
  id uuid primary key default gen_random_uuid(),
  diet_session_id uuid not null references diet_sessions(id) on delete cascade,
  name text not null,
  is_speaker boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (diet_session_id, name)
);
create index if not exists idx_session_members_session
  on session_members (diet_session_id, sort_order);
alter table session_members enable row level security;

create table if not exists bill_votes (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills(id) on delete cascade,
  member_id uuid not null references session_members(id) on delete cascade,
  vote text not null check (vote in ('for', 'against', 'absent', 'recused')),
  created_at timestamptz not null default now(),
  unique (bill_id, member_id)
);
create index if not exists idx_bill_votes_bill on bill_votes (bill_id);
alter table bill_votes enable row level security;

alter table bills add column if not exists vote_result text;

-- 先に仮置きしていた、固定文章の「採決状況」記事は、採決状況のデータから自動で作る形に変えたので消す
delete from session_articles
where slug in ('votes-sept', 'votes-rinji4', 'votes-rinji5');
