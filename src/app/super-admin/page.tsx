import { redirect, notFound } from "next/navigation";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { getCurrentProfile } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/admin";

type TenantRow = {
  id: string;
  slug: string;
  name: string;
  plan: string;
  created_at: string;
  updated_at: string;
};

type MembershipRow = {
  id: string;
  tenant_id: string;
  user_id: string;
  role: string;
  status: string;
  created_at: string;
};

type SubscriptionRow = {
  id: string;
  tenant_id: string;
  provider: string;
  status: string;
  plan_key: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
};

type ProductRow = {
  id: string;
  tenant_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ThemeRow = {
  id: string;
  tenant_id: string;
  is_active: boolean;
  version: number;
  created_at: string;
};

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export default async function SuperAdminPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!isSuperAdminEmail(user.email)) {
    notFound();
  }

  const supabase = createSupabaseServiceClient();

  const [tenantsResult, membershipsResult, subscriptionsResult, productsResult, themesResult] = await Promise.all([
    supabase.from("tenants").select("id, slug, name, plan, created_at, updated_at").order("created_at", { ascending: false }),
    supabase.from("tenant_memberships").select("id, tenant_id, user_id, role, status, created_at").order("created_at", { ascending: false }),
    supabase.from("tenant_subscriptions").select("id, tenant_id, provider, status, plan_key, current_period_end, cancel_at_period_end, created_at, updated_at").order("updated_at", { ascending: false }),
    supabase.from("products").select("id, tenant_id, is_active, created_at, updated_at").order("updated_at", { ascending: false }),
    supabase.from("store_themes").select("id, tenant_id, is_active, version, created_at").order("created_at", { ascending: false })
  ]);

  if (tenantsResult.error || membershipsResult.error || subscriptionsResult.error || productsResult.error || themesResult.error) {
    throw new Error(
      tenantsResult.error?.message ?? membershipsResult.error?.message ?? subscriptionsResult.error?.message ?? productsResult.error?.message ?? themesResult.error?.message ?? "No se pudo cargar el panel global"
    );
  }

  const tenants = (tenantsResult.data ?? []) as TenantRow[];
  const memberships = (membershipsResult.data ?? []) as MembershipRow[];
  const subscriptions = (subscriptionsResult.data ?? []) as SubscriptionRow[];
  const products = (productsResult.data ?? []) as ProductRow[];
  const themes = (themesResult.data ?? []) as ThemeRow[];

  const activeMembers = memberships.filter((membership) => membership.status === "active");
  const activeSubscriptions = subscriptions.filter((subscription) => subscription.status === "active");
  const trialingSubscriptions = subscriptions.filter((subscription) => subscription.status === "trialing");
  const pausedSubscriptions = subscriptions.filter((subscription) => subscription.status === "paused" || subscription.status === "past_due");
  const activeProducts = products.filter((product) => product.is_active);
  const activeThemes = themes.filter((theme) => theme.is_active);

  const tenantsById = new Map(tenants.map((tenant) => [tenant.id, tenant]));

  const tenantHealth = tenants.slice(0, 8).map((tenant) => {
    const tenantMemberships = memberships.filter((membership) => membership.tenant_id === tenant.id);
    const tenantSubscriptions = subscriptions.filter((subscription) => subscription.tenant_id === tenant.id);
    const tenantProducts = products.filter((product) => product.tenant_id === tenant.id);
    const tenantThemes = themes.filter((theme) => theme.tenant_id === tenant.id);

    return {
      ...tenant,
      members: tenantMemberships.length,
      activeMembers: tenantMemberships.filter((membership) => membership.status === "active").length,
      products: tenantProducts.length,
      activeProducts: tenantProducts.filter((product) => product.is_active).length,
      themes: tenantThemes.length,
      activeThemes: tenantThemes.filter((theme) => theme.is_active).length,
      subscriptionStatus: tenantSubscriptions[0]?.status ?? "sin-suscripción",
      planKey: tenantSubscriptions[0]?.plan_key ?? tenant.plan,
      currentPeriodEnd: tenantSubscriptions[0]?.current_period_end ?? null
    };
  });

  const recentTenants = tenants.slice(0, 5);
  const recentSubscriptions = subscriptions.slice(0, 8);
  const recentActivity = [
    ...products.slice(0, 5).map((product) => ({ type: "Producto", tenant: tenantsById.get(product.tenant_id)?.name ?? "—", when: product.updated_at, detail: product.is_active ? "Activo" : "Inactivo" })),
    ...themes.slice(0, 5).map((theme) => ({ type: "Tema", tenant: tenantsById.get(theme.tenant_id)?.name ?? "—", when: theme.created_at, detail: `Versión ${theme.version}` })),
    ...subscriptions.slice(0, 5).map((subscription) => ({ type: "Suscripción", tenant: tenantsById.get(subscription.tenant_id)?.name ?? "—", when: subscription.updated_at, detail: subscription.status }))
  ]
    .sort((left, right) => new Date(right.when).getTime() - new Date(left.when).getTime())
    .slice(0, 10);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-16">
      <section className="space-y-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Super admin</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Centro de control global</h1>
            <p className="text-sm leading-6 text-slate-600">Visión completa de tenants, suscripciones, actividad y salud del sistema.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <a href="/dashboard" className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:border-slate-400">
              Volver al panel
            </a>
            <a href="/dashboard/products" className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:border-slate-400">
              Ver inventario
            </a>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-soft">
            <p className="text-xs uppercase tracking-[0.22em] text-white/60">Tenants</p>
            <p className="mt-2 text-3xl font-semibold">{tenants.length}</p>
            <p className="mt-2 text-sm text-slate-300">Espacios de trabajo activos en la plataforma</p>
          </article>
          <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Productos activos</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">{activeProducts.length}</p>
            <p className="mt-2 text-sm text-slate-600">Catálogo publicado por todos los clientes</p>
          </article>
          <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Suscripciones activas</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">{activeSubscriptions.length}</p>
            <p className="mt-2 text-sm text-slate-600">Planes cobrando correctamente</p>
          </article>
          <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Alertas</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">{pausedSubscriptions.length}</p>
            <p className="mt-2 text-sm text-slate-600">Suscripciones con riesgo o pausa</p>
          </article>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.35fr_0.95fr]">
          <section className="space-y-5 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">Tenants y salud</h2>
                <p className="mt-1 text-sm text-slate-600">Resumen operativo de cada cliente.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{activeMembers.length} miembros activos</div>
            </div>

            <div className="space-y-4">
              {tenantHealth.map((tenant) => (
                <article key={tenant.id} className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-950">{tenant.name}</h3>
                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">{tenant.plan}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">/{tenant.slug} · creado {formatDate(tenant.created_at)}</p>
                      <p className="mt-2 text-sm text-slate-600">
                        Membresías {tenant.members} · Activas {tenant.activeMembers} · Productos {tenant.products} · Temas {tenant.themes} · Suscripción {tenant.subscriptionStatus}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a href={`/dashboard?tenant=${tenant.slug}`} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                        Abrir dashboard
                      </a>
                      <a href={`/${tenant.slug}`} target="_blank" rel="noreferrer" className="rounded-xl bg-slate-950 px-3 py-2 text-xs font-semibold text-white">
                        Ver storefront
                      </a>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-4">
                    <div className="rounded-2xl bg-white p-3 text-sm">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Plan</p>
                      <p className="mt-1 font-semibold text-slate-950">{tenant.planKey}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-3 text-sm">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Productos activos</p>
                      <p className="mt-1 font-semibold text-slate-950">{tenant.activeProducts}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-3 text-sm">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Temas activos</p>
                      <p className="mt-1 font-semibold text-slate-950">{tenant.activeThemes}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-3 text-sm">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Fin período</p>
                      <p className="mt-1 font-semibold text-slate-950">{formatDate(tenant.currentPeriodEnd)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
              <h2 className="text-xl font-semibold text-slate-950">Estado del sistema</h2>
              <div className="mt-5 grid gap-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Membresías activas</p>
                  <p className="mt-1 text-lg font-semibold text-slate-950">{activeMembers.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Temas activos</p>
                  <p className="mt-1 text-lg font-semibold text-slate-950">{activeThemes.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Trialing</p>
                  <p className="mt-1 text-lg font-semibold text-slate-950">{trialingSubscriptions.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Pausadas / atrasadas</p>
                  <p className="mt-1 text-lg font-semibold text-slate-950">{pausedSubscriptions.length}</p>
                </div>
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
              <h2 className="text-xl font-semibold text-slate-950">Actividad reciente</h2>
              <div className="mt-4 space-y-3">
                {recentActivity.length > 0 ? (
                  recentActivity.map((item, index) => (
                    <article key={`${item.type}-${index}`} className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.type}</p>
                          <p className="mt-1 text-sm font-semibold text-slate-950">{item.tenant}</p>
                          <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                        </div>
                        <span className="text-xs text-slate-500">{formatDate(item.when)}</span>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="text-sm text-slate-600">Sin actividad aún.</p>
                )}
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
              <h2 className="text-xl font-semibold text-slate-950">Suscripciones recientes</h2>
              <div className="mt-4 space-y-3">
                {recentSubscriptions.map((subscription) => (
                  <article key={subscription.id} className="rounded-2xl bg-slate-50 p-4 text-sm">
                    <p className="font-semibold text-slate-950">{tenantsById.get(subscription.tenant_id)?.name ?? subscription.tenant_id}</p>
                    <p className="mt-1 text-slate-600">{subscription.plan_key} · {subscription.status}</p>
                    <p className="mt-1 text-slate-500">Actualizada {formatDate(subscription.updated_at)}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-white shadow-soft">
              <h2 className="text-xl font-semibold">Acciones de soporte</h2>
              <div className="mt-4 space-y-3 text-sm text-slate-300">
                <p>• Revisar webhooks de Stripe si una suscripción queda en past_due.</p>
                <p>• Verificar que cada tenant tenga al menos un tema activo y productos publicados.</p>
                <p>• Usar la sesión del super admin para soporte manual y diagnóstico.</p>
                <p>• Preparar impersonación segura como siguiente mejora.</p>
              </div>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
