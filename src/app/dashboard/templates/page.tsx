import React from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import ClientTemplates from "./ClientTemplates";
import { templates as localTemplates } from "@/lib/templates";

export default async function TemplatesPage() {
  let remoteTemplates = null;

  try {
    const { profile } = await getCurrentProfile();
    const supabase = await createSupabaseServerClient();
    const tenantFilter = profile?.tenant_id ? `,tenant_id` : "";
    const { data } = await supabase
      .from("store_templates")
      .select("id, name, description, category, thumbnail_url, is_public, created_at, tenant_id")
      .or(`is_public.eq.true,tenant_id.eq.${profile?.tenant_id ?? ""}`)
      .order("created_at", { ascending: false })
      .limit(100);

    remoteTemplates = data ?? null;
  } catch (e) {
    // ignore, we'll fall back to local templates
  }

  const list = remoteTemplates ?? localTemplates.map((t) => ({ id: t.id, name: t.name, description: t.description, category: t.category }));

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Marketplace de plantillas</h1>
            <p className="mt-1 text-sm text-slate-600">Elige una plantilla, filtra por categoría o busca por nombre.</p>
          </div>
          <div>
            <a href="/dashboard/builder" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">Abrir editor vacío</a>
          </div>
        </div>

        {/* Client-side gallery handles search/filters */}
        {/* @ts-ignore Server/Client boundary: pass data as prop */}
        <ClientTemplates initialTemplates={list} />
      </div>
    </main>
  );
}
