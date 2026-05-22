import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

export async function POST(request: Request) {
  const { templateId, action } = await request.json();
  const { user } = await getCurrentProfile();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();

  if (action === "download") {
    // Registrar descarga
    const { error } = await supabase.from("template_downloads").insert({
      template_id: templateId,
      user_id: user.id,
    });

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ success: true });
  }

  if (action === "rate") {
    const { rating, comment } = await request.json();

    const { data, error } = await supabase
      .from("template_ratings")
      .upsert(
        {
          template_id: templateId,
          user_id: user.id,
          rating,
          comment,
        },
        { onConflict: "template_id,user_id" }
      )
      .select()
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ success: true, rating: data });
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
}
