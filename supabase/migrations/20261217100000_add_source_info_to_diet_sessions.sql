-- 会期に「出典（議会だより等）」と「傍聴案内」を持たせる。
-- 議会だよりは閉会の約2か月後に出るため、トップページは日付ではなく、
-- 管理画面で選んだ会期と、その出典・発行日を見せる。
alter table diet_sessions
  add column if not exists source_label text,
  add column if not exists source_published_on date,
  add column if not exists visitor_guide text;

comment on column diet_sessions.source_label is '出典の名前（例: なかやま議会だより No.39）';
comment on column diet_sessions.source_published_on is '出典の発行日';
comment on column diet_sessions.visitor_guide is '傍聴案内（次回の開催予定・問い合わせ先など）。改行はそのまま表示する';
