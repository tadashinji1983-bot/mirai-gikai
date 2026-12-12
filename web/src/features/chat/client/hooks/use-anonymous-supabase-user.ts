"use client";

import { createBrowserClient } from "@mirai-gikai/supabase";
import { useEffect, useState } from "react";

// Neon 直結のときは Supabase を使わず、訪問者IDのCookie（/api/anonymous-user）を使う
const usesVisitorCookie = process.env.NEXT_PUBLIC_AUTH_MODE === "credentials";

// Supabase のクライアントは使うときに作る（Neon 直結時は Supabase の環境変数が無い）
let supabaseClient: ReturnType<typeof createBrowserClient> | undefined;
function getSupabase() {
  supabaseClient ??= createBrowserClient();
  return supabaseClient;
}

async function ensureVisitorId(): Promise<string | undefined> {
  const res = await fetch("/api/anonymous-user");
  if (!res.ok) throw new Error(`visitor id request failed: ${res.status}`);
  return ((await res.json()) as { id?: string }).id;
}

async function ensureSupabaseAnonUser(): Promise<string | undefined> {
  const supabase = getSupabase();
  // Check if user already exists
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) return user.id;

  // No valid session -> sign in anonymously
  const { data, error: signInError } = await supabase.auth.signInAnonymously();

  if (signInError) {
    console.error("Error creating anonymous user:", signInError);
    return undefined;
  }
  return data.user?.id;
}

/**
 * Hook to ensure an anonymous user exists and return the user ID
 * This will automatically create an anonymous user if none exists
 */
export function useAnonymousSupabaseUser() {
  const [userId, setUserId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const ensureAnonUser = async () => {
      try {
        const id = usesVisitorCookie
          ? await ensureVisitorId()
          : await ensureSupabaseAnonUser();
        if (id) setUserId(id);
      } catch (err) {
        console.error("Error ensuring anonymous user:", err);
      }
    };

    ensureAnonUser();
  }, []);

  return userId;
}
