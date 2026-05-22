import Link from "next/link";
import { signInAction, signUpAction } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const resolvedSearchParams = await searchParams;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : null;
  const message = typeof resolvedSearchParams.message === "string" ? resolvedSearchParams.message : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
      <section className="grid w-full gap-8 rounded-[2rem] border border-slate-200/70 bg-white/90 p-8 shadow-soft backdrop-blur md:grid-cols-2 md:p-12">
        <div className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Acceso privado</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Entrar o crear cuenta</h1>
          <p className="max-w-md text-sm leading-6 text-slate-600">
            La sesión se resuelve con Supabase y luego el dashboard decide si el usuario ya pertenece a un tenant.
          </p>
          <Link href="/" className="inline-block text-sm font-semibold text-slate-700 underline underline-offset-4">
            Volver al inicio
          </Link>
          {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
          {message === "check-email" ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Revisa tu correo para confirmar el acceso si tu proyecto tiene verificación activada.
            </p>
          ) : null}
        </div>

        <div className="grid gap-6">
          <form action={signInAction} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-lg font-semibold text-slate-950">Iniciar sesión</h2>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Email</span>
              <input name="email" type="email" required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none ring-0 transition focus:border-accent-500" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Contraseña</span>
              <input name="password" type="password" required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none ring-0 transition focus:border-accent-500" />
            </label>
            <button type="submit" className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
              Entrar
            </button>
          </form>

          <form action={signUpAction} className="space-y-4 rounded-2xl border border-teal-200 bg-teal-50 p-6">
            <h2 className="text-lg font-semibold text-slate-950">Crear cuenta</h2>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Email</span>
              <input name="email" type="email" required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none ring-0 transition focus:border-accent-500" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Contraseña</span>
              <input name="password" type="password" required minLength={8} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none ring-0 transition focus:border-accent-500" />
            </label>
            <button type="submit" className="w-full rounded-xl bg-accent-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-500">
              Registrarme
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}