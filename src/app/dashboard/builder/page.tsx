import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createDefaultThemeDocument, parseThemeDocument } from "@/lib/theme-builder";
import { templates } from "@/lib/templates";
import { saveThemeAction } from "./actions";
import { ThemeBuilderClient } from "./theme-builder-client";

type BuilderPreviewProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
};

export default async function BuilderPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const resolvedSearchParams = await searchParams;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : null;
  const saved = typeof resolvedSearchParams.saved === "string" ? resolvedSearchParams.saved : null;
  const applyTemplateId = typeof resolvedSearchParams.applyTemplate === "string" ? resolvedSearchParams.applyTemplate : null;
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile?.tenant_id) {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const { data: themeRow } = await supabase
    .from("store_themes")
    .select("id, tenant_id, name, theme_json, is_active, version")
    .eq("tenant_id", profile.tenant_id)
    .eq("version", 1)
    .maybeSingle();

  const { data: products } = await supabase
    .from("products")
    .select("id, name, slug, description, price, currency, image_url")
    .eq("tenant_id", profile.tenant_id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(4);

  const { data: tenant } = await supabase
    .from("tenants")
    .select("slug, name")
    .eq("id", profile.tenant_id)
    .maybeSingle();

  // Determinar el tema inicial: si hay applyTemplate, usar ese; si no, usar el guardado o el por defecto
  let initialTheme = parseThemeDocument(themeRow?.theme_json ?? createDefaultThemeDocument());
  
  if (applyTemplateId) {
    const template = templates.find((t) => t.id === applyTemplateId);
    if (template) {
      initialTheme = parseThemeDocument(template.theme);
    }
  }

  const previewProducts: BuilderPreviewProduct[] = (products ?? []).map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: Number(product.price),
    currency: product.currency,
    image_url: product.image_url
  }));

  return (
    <main className="min-h-screen w-full">
      <section className="space-y-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            {/* Título del editor ocultado según solicitud */}
          </div>
        </div>

        {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
        {saved ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Tema guardado correctamente.</p> : null}

        <ThemeBuilderClient initialTheme={initialTheme} previewProducts={previewProducts} saveThemeAction={saveThemeAction} storeSlug={tenant?.slug || ""} storeName={tenant?.name || ""} />
      </section>
    </main>
  );
}