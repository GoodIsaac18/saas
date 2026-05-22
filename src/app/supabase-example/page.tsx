import React from "react";
import { createClient } from "@/utils/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { cookies } from "next/headers";

export default async function Page() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore as any);
  try {
    // Use auth.getUser() to avoid redirects in server components
    const sb = await createSupabaseServerClient();
    const {
      data: { user }
    } = await sb.auth.getUser();

    if (!user) {
      return (
        <div className="p-6">
          <p className="mb-2">No estás autenticado.</p>
          <p className="text-sm text-slate-600">Inicia sesión en el dashboard para ver los productos reales de tu tenant.</p>
        </div>
      );
    }

    // Load profile row to get tenant_id
    const { data: profileRow } = await sb.from("users").select("tenant_id").eq("id", user.id).maybeSingle();

    if (!profileRow?.tenant_id) {
      return <div className="p-6">No se encontró tenant asociado al usuario.</div>;
    }

    const { data: products, error } = await sb
      .from("products")
      .select("id, name, slug, description, price, currency, image_url, is_active")
      .eq("tenant_id", profileRow.tenant_id)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) {
      return <div className="p-6">Error al leer productos: {String(error.message ?? error)}</div>;
    }

    if (!products || products.length === 0) {
      return <div className="p-6">No hay productos activos para este tenant.</div>;
    }

    return (
      <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p: any) => (
          <article key={p.id} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-semibold text-slate-900">{p.name}</h3>
            <p className="text-sm text-slate-600">{p.description}</p>
            <p className="mt-2 font-medium">{p.currency} {Number(p.price).toFixed(2)}</p>
            {p.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image_url} alt={p.name} className="mt-3 h-40 w-full object-cover rounded-md" />
            ) : null}
          </article>
        ))}
      </div>
    );
  } catch (e) {
    return <div className="p-6">Excepción al consultar Supabase: {String(e)}</div>;
  }
}
