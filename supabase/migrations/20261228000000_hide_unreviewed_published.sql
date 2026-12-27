-- 「内容を確認しました」のチェックがないまま公開されている議案・記事を、下書きに戻す。
-- 以後は、チェックを入れて保存したときに公開される。
update bills
  set publish_status = 'draft'
  where publish_status = 'published' and is_review_completed = false;

update session_articles
  set publish_status = 'draft'
  where publish_status = 'published' and is_review_completed = false;
