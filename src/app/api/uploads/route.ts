import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";

export async function POST(req: Request) {
  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as any;
  if (!file || !file.name) return NextResponse.json({ error: "no_file" }, { status: 400 });

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const ext = file.name.split(".").pop();
  const key = `${profile.tenant_id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

  const bucket = "templates";

  try {
    const { error } = await supabaseAdmin.storage.from(bucket).upload(key, bytes, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(key);
    return NextResponse.json({ ok: true, url: data.publicUrl });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
