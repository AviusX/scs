import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isWhitelistedAdminEmail } from "@/lib/auth/whitelist";

export async function getSessionUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

export async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;

  if (error || !user || !user.email || !isWhitelistedAdminEmail(user.email)) {
    redirect("/studio/login");
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();

  if (profile?.role !== "admin") {
    // Authenticated but not an admin. Redirecting to /studio/login would loop
    // (the proxy bounces signed-in users back to /studio), so send them home.
    redirect("/");
  }

  return user;
}
