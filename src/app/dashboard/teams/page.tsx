import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function TeamsPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile?.tenant_id) {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const { data: memberships } = await supabase
    .from("tenant_memberships")
    .select("id, tenant_id, user_id, role, status, created_at")
    .eq("tenant_id", profile.tenant_id)
    .order("created_at", { ascending: true });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <section className="space-y-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Equipos</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Miembros del tenant</h1>
          <p className="text-sm leading-6 text-slate-600">La arquitectura ya soporta múltiples miembros por tenant a través de tenant_memberships.</p>
        </div>

        <a href="/dashboard" className="text-sm font-semibold text-slate-700 underline underline-offset-4">
          Volver al dashboard
        </a>

        <div className="grid gap-4">
          {memberships && memberships.length > 0 ? (
            memberships.map((membership) => (
              <article key={membership.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-950">{membership.user_id}</p>
                <p className="text-sm text-slate-600">Rol: {membership.role} · Estado: {membership.status}</p>
              </article>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
              No hay miembros cargados todavía.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}