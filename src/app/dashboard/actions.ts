"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function createTenantAction(formData: FormData) {
  const tenantName = String(formData.get("tenantName") ?? "").trim();
  const rawSlug = String(formData.get("tenantSlug") ?? "").trim();
  const tenantSlug = normalizeSlug(rawSlug || tenantName);

  if (!tenantName || !tenantSlug) {
    redirect("/dashboard?error=invalid-tenant");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_tenant_for_current_user", {
    tenant_name: tenantName,
    tenant_slug: tenantSlug
  });

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function switchTenantAction(formData: FormData) {
  const tenantId = String(formData.get("tenantId") ?? "").trim();
  if (!tenantId) {
    redirect("/dashboard?error=invalid-tenant");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("users").update({ tenant_id: tenantId }).eq("id", (await supabase.auth.getUser()).data.user?.id);

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard");
}