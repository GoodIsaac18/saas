import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { createProductAction, deleteProductAction, updateProductAction } from "./actions";
import { ProductEditorForm } from "./product-editor-form";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const resolvedSearchParams = await searchParams;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : null;
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile?.tenant_id) {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const { data: products } = await supabase
    .from("products")
    .select("id, tenant_id, name, slug, description, price, currency, sku, stock, image_url, is_active, created_at")
    .eq("tenant_id", profile.tenant_id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-16">
      <section className="space-y-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-600">Inventario</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Productos del tenant</h1>
            <p className="text-sm leading-6 text-slate-600">
              CRUD multitenant con subida de imágenes a R2 y guardado directo en PostgreSQL bajo RLS.
            </p>
          </div>
          <a className="text-sm font-semibold text-slate-700 underline underline-offset-4" href="/dashboard">
            Volver al dashboard
          </a>
        </div>

        {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <ProductEditorForm title="Nuevo producto" submitLabel="Guardar producto" action={createProductAction} />

          <div className="space-y-4">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
              <h2 className="text-lg font-semibold text-slate-950">Listado</h2>
              <p className="mt-2 text-sm text-slate-600">El listado se filtra por tenant_id y queda aislado por RLS.</p>
            </div>

            <div className="grid gap-4">
              {products && products.length > 0 ? (
                products.map((product) => (
                  <article key={product.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-soft">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-slate-950">{product.name}</h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                            {product.is_active ? "Activo" : "Inactivo"}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{product.description || "Sin descripción"}</p>
                        <p className="text-sm text-slate-500">{product.slug} · {product.currency} {Number(product.price).toFixed(2)} · Stock {product.stock}</p>
                        {product.image_url ? (
                          <a href={product.image_url} target="_blank" rel="noreferrer" className="text-sm font-medium text-accent-600 underline underline-offset-4">
                            Ver imagen
                          </a>
                        ) : null}
                      </div>

                      <div className="grid gap-3 md:min-w-[280px]">
                        <ProductEditorForm
                          title="Editar producto"
                          submitLabel="Actualizar"
                          action={updateProductAction}
                          compact
                          initialValues={{
                            id: product.id,
                            name: product.name,
                            slug: product.slug,
                            description: product.description ?? "",
                            price: String(product.price),
                            currency: product.currency,
                            sku: product.sku ?? "",
                            stock: String(product.stock),
                            isActive: product.is_active,
                            imageUrl: product.image_url
                          }}
                        />

                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button type="submit" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">
                            Eliminar
                          </button>
                        </form>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600 shadow-soft">
                  Aún no hay productos en este tenant.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}