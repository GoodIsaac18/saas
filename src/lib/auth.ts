import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function getCurrentProfile() {
  const supabase = await createSupabaseServerClient();
  const user = await requireUser();

  const { data: profile } = await supabase
    .from("users")
    .select("id, tenant_id, full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile };
}

export async function getActiveTenantForUser() {
  const supabase = await createSupabaseServerClient();
  const user = await requireUser();

  const { data: membership } = await supabase
    .from("tenant_memberships")
    .select("tenant_id, role, status")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return { user, membership };
}