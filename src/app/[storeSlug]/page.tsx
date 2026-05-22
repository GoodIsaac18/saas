import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { createDefaultThemeDocument, parseThemeDocument, type ThemeBlock } from "@/lib/theme-builder";

type StorefrontPageProps = {
  params: Promise<{ storeSlug: string }>;
};

async function getStorefrontData(storeSlug: string) {
  const supabase = createSupabaseServiceClient();

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, slug, name, plan")
    .eq("slug", storeSlug)
    .maybeSingle();

  if (!tenant) {
    return null;
  }

  const [{ data: themeRow }, { data: products }] = await Promise.all([
    supabase
      .from("store_themes")
      .select("theme_json")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("products")
      .select("id, name, slug, description, price, currency, image_url, images, is_active")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
  ]);

  return {
    tenant,
    theme: parseThemeDocument(themeRow?.theme_json ?? createDefaultThemeDocument()),
    products: products ?? []
  };
}

function renderBlock(block: ThemeBlock, products: Array<{ id: string; name: string; slug: string; description: string | null; price: number; currency: string; image_url: string | null }>) {
  if (block.type === "hero") {
    return (
      <section key={block.id} className="rounded-[2rem] p-6 text-white md:p-10" style={{ backgroundColor: "var(--sf-primary)" }}>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/75">{block.settings.eyebrow}</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight md:text-5xl">{block.settings.title}</h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/85 md:text-base">{block.settings.description}</p>
        <div className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950">{block.settings.ctaLabel}</div>
      </section>
    );
  }

  if (block.type === "feature-grid") {
    return (
      <section key={block.id} className="space-y-4 rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-2xl font-semibold text-slate-950">{block.settings.title}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {[block.settings.item1, block.settings.item2, block.settings.item3, block.settings.item4].map((item, index) => (
            <div key={`${block.id}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (block.type === "banner") {
    return (
      <section key={block.id} className="rounded-[2rem] border border-slate-200 bg-white p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent-600">Banner</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">{block.settings.title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{block.settings.description}</p>
        <div className="mt-5 inline-flex rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">{block.settings.ctaLabel}</div>
      </section>
    );
  }

  return (
    <section key={block.id} className="space-y-4 rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-950">{block.settings.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{block.settings.description}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {products.slice(0, 8).map((product) => (
          <article key={product.id} className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
            <div className="aspect-square bg-slate-100">
              {product.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="space-y-1 p-4">
              <h3 className="text-sm font-semibold text-slate-950">{product.name}</h3>
              <p className="text-xs leading-5 text-slate-600">{product.description ?? "Sin descripción"}</p>
              <p className="pt-1 text-sm font-semibold text-slate-950">
                {product.currency} {Number(product.price).toFixed(2)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export async function generateMetadata({ params }: StorefrontPageProps): Promise<Metadata> {
  const { storeSlug } = await params;
  const data = await getStorefrontData(storeSlug);

  if (!data) {
    return { title: "Tienda no encontrada" };
  }

  return {
    title: `${data.tenant.name} | Catálogo online`,
    description: `Catálogo público de ${data.tenant.name}.`
  };
}

export default async function StorefrontPage({ params }: StorefrontPageProps) {
  const { storeSlug } = await params;
  const data = await getStorefrontData(storeSlug);

  if (!data) {
    notFound();
  }

  const blocks = data.theme.blocks.length > 0 ? data.theme.blocks : [{ id: "fallback-products", type: "product-grid", settings: { title: "Productos", description: "Listado de productos destacados" } } as ThemeBlock];

  return (
    <main
      className="min-h-screen"
      style={{
        backgroundColor: data.theme.globals.palette.muted,
        color: data.theme.globals.palette.primary,
        ["--sf-primary" as string]: data.theme.globals.palette.primary,
        ["--sf-accent" as string]: data.theme.globals.palette.accent,
        ["--sf-surface" as string]: data.theme.globals.palette.surface
      }}
    >
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-6 md:px-6 md:py-10">
        <header className="flex items-center justify-between rounded-[2rem] bg-white px-5 py-4 shadow-sm md:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent-600">{data.tenant.name}</p>
            <h1 className="mt-1 text-lg font-semibold text-slate-950">{data.tenant.slug}</h1>
          </div>
          <div className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Tienda pública</div>
        </header>

        <div className="space-y-6">
          {blocks.map((block) => renderBlock(block, data.products))}
        </div>
      </div>
    </main>
  );
}