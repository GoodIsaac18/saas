"use server";

import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseThemeDocument } from "@/lib/theme-builder";

export async function saveThemeAction(formData: FormData) {
  const { profile } = await getCurrentProfile();

  if (!profile?.tenant_id) {
    return { success: false, error: "No tenant found" };
  }

  const rawThemeJson = String(formData.get("themeJson") ?? "");

  let themeJson = parseThemeDocument(null);

  try {
    themeJson = parseThemeDocument(JSON.parse(rawThemeJson));
  } catch (err) {
    return { success: false, error: "Invalid theme JSON" };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existingTheme } = await supabase
    .from("store_themes")
    .select("id")
    .eq("tenant_id", profile.tenant_id)
    .eq("version", 1)
    .maybeSingle();

  if (existingTheme?.id) {
    const { error } = await supabase
      .from("store_themes")
      .update({ name: "Base inicial", theme_json: themeJson, is_active: true, updated_at: new Date().toISOString() })
      .eq("id", existingTheme.id)
      .eq("tenant_id", profile.tenant_id);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, message: "Tema actualizado" };
  } else {
    const { error } = await supabase.from("store_themes").insert({
      tenant_id: profile.tenant_id,
      name: "Base inicial",
      theme_json: themeJson,
      is_active: true,
      version: 1
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, message: "Tema creado" };
  }
}