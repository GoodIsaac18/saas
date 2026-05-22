import React from "react";
import { getCurrentProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ManageTemplatesClient from "../ManageTemplatesClient";

export default async function MyTemplatesPage() {
  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) {
    return <div className="p-6">No hay tenant activo.</div>;
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("store_templates")
    .select("id, name, description, category, thumbnail_url, is_public, created_at")
    .eq("tenant_id", profile.tenant_id)
    .order("created_at", { ascending: false });

  const templates = data ?? [];

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Mis plantillas</h1>
            <p className="mt-1 text-sm text-slate-600">Gestiona las plantillas de tu cuenta.</p>
          </div>
        </div>

        {/* Client management component */}
        {/* @ts-ignore */}
        <ManageTemplatesClient initialTemplates={templates} />
      </div>
    </main>
  );
}
