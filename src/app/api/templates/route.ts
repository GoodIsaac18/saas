import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

export async function POST(req: Request) {
  let action: any = undefined;
  let template: any = undefined;
  let templateId: any = undefined;

  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    ({ action, template, templateId } = await req.json().catch(() => ({})));
  } else {
    // handle form submits
    const form = await req.formData().catch(() => new FormData());
    action = form.get("action") as any;
    templateId = form.get("templateId") as any;
    const name = form.get("name");
    const description = form.get("description");
    const category = form.get("category");
    const theme = form.get("theme");
    if (action === "create") {
      template = { name: name ?? undefined, description: description ?? undefined, category: category ?? undefined, theme: theme ? JSON.parse(String(theme)) : undefined };
    }
  }

  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();

  try {
    if (action === "create") {
      const { name = "Plantilla" , description = "", category = "General", theme, thumbnail_url, is_public } = template ?? {};

      const payload: any = {
        tenant_id: profile.tenant_id,
        name,
        description,
        category,
        template_json: theme,
        created_by: profile.id,
        is_public: Boolean(is_public)
      };

      if (thumbnail_url) payload.thumbnail_url = thumbnail_url;

      const { error } = await supabase.from("store_templates").insert(payload);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      return NextResponse.json({ ok: true });
    }

    if (action === "duplicate") {
      if (!templateId) return NextResponse.json({ error: "missing_template_id" }, { status: 400 });

      const { data } = await supabase.from("store_templates").select("*").eq("id", templateId).maybeSingle();

      if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });

      const { error } = await supabase.from("store_templates").insert({
        tenant_id: profile.tenant_id,
        name: `${data.name} (Copia)`,
        description: data.description,
        category: data.category,
        template_json: data.template_json,
        created_by: profile.id
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const { profile } = await getCurrentProfile();
    if (!profile?.tenant_id) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("store_templates").select("id, name, description, category, thumbnail_url, is_public, created_at").eq("tenant_id", profile.tenant_id).order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { profile } = await getCurrentProfile();
    if (!profile?.tenant_id) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const templateId = body.templateId;
    if (!templateId) return NextResponse.json({ error: "missing_template_id" }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("store_templates").delete().eq("id", templateId).eq("tenant_id", profile.tenant_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await getCurrentProfile();
    if (!profile?.tenant_id) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const templateId = body.id;
    if (!templateId) return NextResponse.json({ error: "missing_template_id" }, { status: 400 });

    const updates: any = {};
    const allowed = ["name", "description", "category", "template_json", "thumbnail_url", "is_public"];
    for (const k of allowed) if (k in body) updates[k === "template_json" ? "template_json" : k] = body[k];

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("store_templates").update(updates).eq("id", templateId).eq("tenant_id", profile.tenant_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
