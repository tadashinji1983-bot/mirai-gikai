-- 議案の表示順（小さいほど先に表示）と、議会だより記事の「簡単な説明」を追加する。
alter table bills
  add column if not exists display_order integer not null default 1000;

-- すでに登録済みの中山町の議案は、議会だより（採決のページ）の並び順にそろえる。
-- 議第39号 → 10、議第40号 → 20、…（議案番号が大きいほど後ろ）
update bills
set display_order = (substring(slug from 'gi([0-9]+)$')::int - 38) * 10
where slug ~ '^r8-.*-gi[0-9]+$';

create index if not exists idx_bills_display_order
  on bills (diet_session_id, display_order);

alter table session_articles
  add column if not exists simple_content text;
