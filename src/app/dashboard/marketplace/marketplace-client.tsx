"use client";

import { useState, useMemo } from "react";
import { templates, type TemplateItem } from "@/lib/templates";
import Link from "next/link";

interface MarketplaceTemplate extends TemplateItem {
  downloads_count?: number;
  rating_average?: number;
  rating_count?: number;
  created_by?: string;
}

export default function MarketplaceClient() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<MarketplaceTemplate | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showDemoPreview, setShowDemoPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userRating, setUserRating] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const [previewActionMessage, setPreviewActionMessage] = useState<string | null>(null);

  // Obtener todas las categorías únicas
  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    templates.forEach((t) => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }, []);

  // Enriquecer templates con datos ficticios (simulando BD)
  const enrichedTemplates = useMemo(() => {
    return templates.filter((t) => t.is_public).map((template, idx) => ({
      ...template,
      downloads_count: Math.floor(Math.random() * 500) + 10,
      rating_average: Number((Math.random() * 2 + 3.5).toFixed(1)),
      rating_count: Math.floor(Math.random() * 100) + 5,
      created_by: ["Design Studio", "Web Creator", "Commerce Pro", "Template Master"][idx % 4],
    }));
  }, []);

  // Filtrar templates según búsqueda y categoría
  const filteredTemplates = useMemo(() => {
    return enrichedTemplates.filter((template) => {
      const matchesSearch =
        !searchQuery ||
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = !selectedCategory || template.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory, enrichedTemplates]);

  // Registrar descarga
  const handleDownloadTemplate = async (templateId: string) => {
    setLoading(true);
    try {
      await fetch("/api/marketplace/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, action: "download" }),
      });
    } catch {
      // No bloqueamos la navegación si el tracking falla
    } finally {
      setLoading(false);
    }
  };

  const openTemplatePreview = (template: MarketplaceTemplate) => {
    setSelectedTemplate(template);
    setShowPreview(true);
    setShowDemoPreview(false);
  };

  const handleTryTemplate = (template: MarketplaceTemplate) => {
    setSelectedTemplate(template);
    setShowDemoPreview(true);
    setShowPreview(false);
  };

  const handleUseTemplate = async (template: MarketplaceTemplate) => {
    await handleDownloadTemplate(template.id);
  };

  const handleSubmitRating = async () => {
    if (!selectedTemplate || userRating === 0) return;

    setSubmittingRating(true);
    try {
      await fetch("/api/marketplace/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selectedTemplate.id,
          action: "rate",
          rating: userRating,
          comment: ratingComment,
        }),
      });
      setUserRating(0);
      setRatingComment("");
      setPreviewActionMessage("Valoración enviada correctamente.");
    } catch {
      setPreviewActionMessage("No se pudo enviar la valoración.");
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Marketplace</p>
              <h1 className="text-2xl font-bold text-slate-950">Plantillas listas para usar</h1>
            </div>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_280px]">
            <div className="relative">
              <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por nombre, descripción o categoría"
                className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory(null);
              }}
              className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">Categorías</h2>
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className={`w-full rounded-2xl px-3 py-2 text-left text-sm transition ${selectedCategory === null ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
                >
                  Todas las categorías ({enrichedTemplates.length})
                </button>
                {allCategories.map((category) => {
                  const count = enrichedTemplates.filter((template) => template.category === category).length;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`w-full rounded-2xl px-3 py-2 text-left text-sm transition ${selectedCategory === category ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
                    >
                      {category} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-950 to-slate-800 p-5 text-white shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Tips</p>
              <p className="mt-3 text-sm leading-6 text-slate-200">
                Usa <span className="font-semibold text-white">Probar</span> para ver una demo visual antes de abrir la plantilla en el editor.
              </p>
            </div>
          </aside>

          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Mostrando <span className="font-semibold text-slate-900">{filteredTemplates.length}</span> plantilla{filteredTemplates.length === 1 ? "" : "s"}
              </p>
              <p className="text-sm text-slate-500">Marketplace tipo catálogo visual</p>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <h3 className="text-lg font-semibold text-slate-900">No se encontraron plantillas</h3>
                <p className="mt-2 text-sm text-slate-600">Prueba otro término o cambia de categoría.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTemplates.map((template) => (
                  <article key={template.id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative h-56 overflow-hidden bg-slate-100">
                      {template.thumbnail_url ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={template.thumbnail_url} alt={template.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
                        </>
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300">
                          <svg className="h-12 w-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleTryTemplate(template)}
                        className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-slate-900 shadow-lg transition hover:bg-white"
                      >
                        Probar
                      </button>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="line-clamp-1 text-lg font-bold text-slate-950">{template.name}</h3>
                          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{template.description}</p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {template.category ? (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{template.category}</span>
                        ) : null}
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                          ⭐ {template.rating_average.toFixed(1)} ({template.rating_count})
                        </span>
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">📥 {template.downloads_count}</span>
                      </div>

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => openTemplatePreview(template)}
                          className="flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Ver detalles
                        </button>
                        <Link
                          href={`/dashboard/builder?applyTemplate=${template.id}`}
                          onClick={() => handleDownloadTemplate(template.id)}
                          className="flex-1 rounded-2xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          Usar plantilla
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {showPreview && selectedTemplate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-[2rem] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Vista previa</p>
                <h2 className="text-2xl font-bold text-slate-950">{selectedTemplate.name}</h2>
              </div>
              <button type="button" onClick={() => setShowPreview(false)} className="rounded-full border border-slate-200 p-2 text-slate-500 hover:bg-slate-50">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-4">
                <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-100">
                  {selectedTemplate.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selectedTemplate.thumbnail_url} alt={selectedTemplate.name} className="h-96 w-full object-cover" />
                  ) : (
                    <div className="flex h-96 items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300">
                      <span className="text-sm text-slate-500">Sin preview disponible</span>
                    </div>
                  )}
                </div>

                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-semibold text-slate-900">Lo que incluye</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-white p-4 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Bloques</p>
                      <p className="mt-1 text-2xl font-bold text-slate-950">{selectedTemplate.theme.blocks.length}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-4 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Descargas</p>
                      <p className="mt-1 text-2xl font-bold text-slate-950">{selectedTemplate.downloads_count}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-4 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Rating</p>
                      <p className="mt-1 text-2xl font-bold text-slate-950">{(selectedTemplate.rating_average ?? 0).toFixed(1)}</p>
                    </div>
                  </div>
                </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => handleTryTemplate(selectedTemplate)}
                        className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        Abrir demo
                      </button>
                      <Link
                        href={`/dashboard/builder?applyTemplate=${selectedTemplate.id}`}
                        onClick={() => handleUseTemplate(selectedTemplate)}
                        className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        Usar esta plantilla
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                      <p className="text-sm font-semibold text-slate-900">Descripción</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{selectedTemplate.description}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{selectedTemplate.category ?? "General"}</span>
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">Creado por {selectedTemplate.created_by}</span>
                      </div>
                    </div>

                    <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                      <p className="text-sm font-semibold text-slate-900">Valorar plantilla</p>
                      <div className="mt-3 flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} type="button" onClick={() => setUserRating(star)} className="transition hover:scale-110">
                            <svg className={`h-6 w-6 ${userRating >= star ? "text-amber-500" : "text-slate-300"}`} fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={ratingComment}
                        onChange={(event) => setRatingComment(event.target.value)}
                        placeholder="Cuéntanos qué tan útil te parece..."
                        rows={3}
                        className="mt-3 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitRating}
                        disabled={submittingRating || userRating === 0}
                        className="mt-3 w-full rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        {submittingRating ? "Enviando..." : "Enviar valoración"}
                      </button>
                      {previewActionMessage ? <p className="mt-3 text-sm text-slate-600">{previewActionMessage}</p> : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {showDemoPreview && selectedTemplate ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
              <div className="max-h-[90vh] w-full max-w-6xl overflow-auto rounded-[2rem] bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Demo interactiva</p>
                    <h2 className="text-2xl font-bold text-slate-950">{selectedTemplate.name}</h2>
                  </div>
                  <button type="button" onClick={() => setShowDemoPreview(false)} className="rounded-full border border-slate-200 p-2 text-slate-500 hover:bg-slate-50">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 shadow-sm">
                    <div
                      className="flex h-72 items-center justify-center text-center text-white"
                      style={{
                        background: `linear-gradient(135deg, ${selectedTemplate.theme.globals?.palette?.primary ?? "#0f172a"} 0%, ${selectedTemplate.theme.globals?.palette?.accent ?? "#0ea5e9"} 100%)`,
                      }}
                    >
                      <div className="space-y-3 px-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">Vista previa</p>
                        <h3 className="text-4xl font-black">Tu tienda con esta plantilla</h3>
                        <p className="mx-auto max-w-2xl text-sm text-white/85">
                          Una simulación para evaluar si el diseño te sirve antes de abrirlo en el editor.
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-6 bg-slate-50 p-6 lg:grid-cols-3">
                      {[
                        { title: "Hero principal", price: "Banner de impacto" },
                        { title: "Bloque de productos", price: "Grid editable" },
                        { title: "Call to action", price: "Botones y conversión" },
                      ].map((item) => (
                        <div key={item.title} className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
                          <div className="h-40 bg-slate-100" />
                          <div className="p-4">
                            <h4 className="font-semibold text-slate-950">{item.title}</h4>
                            <p className="mt-1 text-sm text-slate-600">{item.price}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setShowDemoPreview(false)}
                      className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cerrar
                    </button>
                    <Link
                      href={`/dashboard/builder?applyTemplate=${selectedTemplate.id}`}
                      onClick={() => handleUseTemplate(selectedTemplate)}
                      className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      Usar esta plantilla
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      );
}

