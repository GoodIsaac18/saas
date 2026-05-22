import { redirect } from "next/navigation";
import { createTenantAction, signOutAction, switchTenantAction } from "./actions";
import { getCurrentProfile } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const resolvedSearchParams = await searchParams;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : null;
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center px-6 py-16">
        <section className="w-full rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft md:p-10">
          <div className="space-y-3">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Bootstrap del tenant</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Crea tu primer espacio de trabajo</h1>
            <p className="max-w-xl text-sm leading-6 text-slate-600">
              Este usuario todavía no pertenece a un tenant. Al crear el workspace, la RPC inserta tenant y perfil en la misma transacción lógica.
            </p>
          </div>

          {error ? <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

          <form action={createTenantAction} className="mt-8 space-y-4">
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Nombre de la tienda o marca</span>
              <input name="tenantName" type="text" required className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-accent-500" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Slug público</span>
              <input name="tenantSlug" type="text" placeholder="mi-tienda" className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-accent-500" />
            </label>
            <button type="submit" className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
              Crear tenant
            </button>
          </form>

          <form action={signOutAction} className="mt-4">
            <button type="submit" className="text-sm font-semibold text-slate-600 underline underline-offset-4">
              Cerrar sesión
            </button>
          </form>
        </section>
      </main>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, slug, name, plan, created_at")
    .eq("id", profile.tenant_id)
    .maybeSingle();
  const { data: memberships } = await supabase.from("tenant_memberships").select("tenant(id,slug,name)").eq("user_id", user.id);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-16">
      <section className="grid gap-8 md:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft md:p-10">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Dashboard privado</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Bienvenido, {profile.full_name ?? user.email}</h1>
            <p className="text-sm leading-6 text-slate-600">
              Esta base ya está protegida por RLS. Todo lo que construyas a partir de aquí puede crecer sin exponer datos entre clientes.
            </p>
          </div>

          {/* Tenant selector */}
          <div className="mt-4 flex items-center gap-4">
            <form action={switchTenantAction} className="flex items-center gap-2">
              <label className="text-xs text-slate-500">Tienda activa</label>
              <select name="tenantId" defaultValue={profile.tenant_id} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                {memberships?.map((m: any) => (
                  <option key={m.tenant.id} value={m.tenant.id}>{m.tenant.name}</option>
                ))}
              </select>
              <button type="submit" className="rounded-md bg-accent-600 px-3 py-2 text-sm font-semibold text-white">Cambiar</button>
            </form>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Tenant</p>
              <p className="mt-2 text-sm font-semibold text-slate-950">{tenant?.name ?? "N/A"}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Slug</p>
              <p className="mt-2 text-sm font-semibold text-slate-950">{tenant?.slug ?? "N/A"}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Rol</p>
              <p className="mt-2 text-sm font-semibold text-slate-950">{profile.role}</p>
            </article>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href="/dashboard/products" className="rounded-xl bg-accent-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-500">
              Ir a inventario
            </a>
            {/* enlace al editor removido */}
            <a href="/dashboard/teams" className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400">
              Equipos y miembros
            </a>
            {isSuperAdminEmail(user.email) ? (
              <a href="/super-admin" className="rounded-xl border border-slate-950 bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                Super admin
              </a>
            ) : null}
          </div>
        </div>

        <aside className="space-y-4 rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-white shadow-soft md:p-10">
          <h2 className="text-lg font-semibold">Siguiente paso recomendado</h2>
          <p className="text-sm leading-6 text-slate-300">
            La Fase 2 puede colgarse de este contrato: CRUD de productos, subida a R2 y políticas RLS ya alineadas con tenant_id.
          </p>
          <form action={signOutAction}>
            <button type="submit" className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100">
              Cerrar sesión
            </button>
          </form>
        </aside>
      </section>
    </main>
  );
}