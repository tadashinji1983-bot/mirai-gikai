-- フォーク（みらい議会＠中山町）では、team-mir.ai ドメインの Google ログインで
-- 自動的に admin ロールを付与する仕組みは使わない。管理者は運営者が明示的に作成する。
drop trigger if exists on_auth_user_created_set_admin_role on auth.users;
drop function if exists public.handle_google_workspace_admin_role();
drop function if exists public.apply_admin_role_if_eligible(uuid);
