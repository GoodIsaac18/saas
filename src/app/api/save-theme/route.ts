import { getCurrentProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseThemeDocument } from "@/lib/theme-builder";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { profile } = await getCurrentProfile();

    if (!profile?.tenant_id) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const formData = await request.formData();
    const rawThemeJson = String(formData.get("themeJson") ?? "");

    let themeJson = parseThemeDocument(null);

    try {
      themeJson = parseThemeDocument(JSON.parse(rawThemeJson));
    } catch (err) {
      return NextResponse.json({ success: false, error: "Invalid theme JSON" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();

    // Find existing theme
    const { data: existingTheme } = await supabase
      .from("store_themes")
      .select("id")
      .eq("tenant_id", profile.tenant_id)
      .eq("version", 1)
      .maybeSingle();

    if (existingTheme?.id) {
      const { error } = await supabase
        .from("store_themes")
        .update({
          name: "Base inicial",
          theme_json: themeJson,
          is_active: true,
          updated_at: new Date().toISOString()
        })
        .eq("id", existingTheme.id)
        .eq("tenant_id", profile.tenant_id);

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }

      return NextResponse.json({ success: true, message: "Theme updated" });
    } else {
      const { error } = await supabase.from("store_themes").insert({
        tenant_id: profile.tenant_id,
        name: "Base inicial",
        theme_json: themeJson,
        is_active: true,
        version: 1
      });

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }

      return NextResponse.json({ success: true, message: "Theme created" });
    }
  } catch (error) {
    console.error("Error saving theme:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
