import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const { user } = await getCurrentProfile();

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("marketplace_templates")
    .select(
      `
      id,
      name,
      description,
      category,
      thumbnail_url,
      theme_json,
      tags,
      downloads_count,
      rating_average,
      rating_count,
      created_at,
      tenant_id,
      user_id,
      users:user_id (full_name, email),
      tenants:tenant_id (name, slug)
      `
    )
    .eq("is_public", true);

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
  }

  const { data, error } = await query.order("downloads_count", { ascending: false });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ templates: data ?? [] });
}
