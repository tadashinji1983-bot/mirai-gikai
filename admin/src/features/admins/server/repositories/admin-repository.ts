import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import { createUser, deleteUser } from "@mirai-gikai/supabase/credentials";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";

export async function findAdminUsers() {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("get_admin_users");

  if (error) {
    throw new Error(`Failed to fetch admin users: ${error.message}`);
  }
  return data;
}

export async function createAuthUser(params: {
  email: string;
  password: string;
}) {
  if (isCredentialsAuth) {
    await createUser({ ...params, roles: ["admin"] });
    return;
  }
  const supabase = createAdminClient();
  const { error } = await supabase.auth.admin.createUser({
    email: params.email,
    password: params.password,
    email_confirm: true,
    app_metadata: { roles: ["admin"] },
  });

  if (error) {
    throw error;
  }
}

export async function deleteAuthUser(userId: string) {
  if (isCredentialsAuth) {
    await deleteUser(userId);
    return;
  }
  const supabase = createAdminClient();
  const { error } = await supabase.auth.admin.deleteUser(userId);

  if (error) {
    throw error;
  }
}
