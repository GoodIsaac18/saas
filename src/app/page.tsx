import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
      <section className="grid w-full gap-10 rounded-[2rem] border border-slate-200/70 bg-white/80 p-8 shadow-soft backdrop-blur md:grid-cols-[1.3fr_0.7fr] md:p-12">
        <div className="space-y-6">
          <p className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-4 py-1 text-sm font-medium text-accent-600">
            Fase 1: base multitenant lista
          </p>
          <div className="space-y-4">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl">
              SaaS de catálogos no-code con aislamiento real por tenant.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
              Next.js para el SSR público, Supabase para auth y PostgreSQL con RLS para que cada cliente vea solo sus datos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800" href="/login">
              Entrar al dashboard
            </Link>
            <Link className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400" href="/dashboard">
              Ir al panel
            </Link>
          </div>
        </div>
        <aside className="space-y-4 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Arquitectura</h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li>Multitenant con tenant_id en tablas principales.</li>
            <li>RLS estricta en PostgreSQL.</li>
            <li>Bootstrap seguro del primer tenant desde RPC.</li>
            <li>SSR listo para catálogo público en fase 4.</li>
          </ul>
        </aside>
      </section>
    </main>
  );
}