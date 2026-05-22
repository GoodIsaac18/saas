"use client";

import React, { useMemo, useState } from "react";
import TemplateCard from "./TemplateCard";

type Template = { id: string; name: string; description?: string; category?: string; thumbnail_url?: string; is_public?: boolean; created_at?: string };

export default function ClientTemplates({ initialTemplates }: { initialTemplates: Template[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [onlyPublic, setOnlyPublic] = useState(false);
  const [sort, setSort] = useState<"newest" | "oldest" | "popular">("newest");
  const [page, setPage] = useState(1);
  const perPage = 12;

  const categories = useMemo(() => {
    const s = new Set<string>();
    initialTemplates.forEach((t) => { if (t.category) s.add(t.category); });
    return Array.from(s).sort();
  }, [initialTemplates]);

  const filtered = useMemo(() => {
    let res = initialTemplates;
    if (query.trim()) {
      const q = query.toLowerCase();
      res = res.filter((t) => (t.name || "").toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q));
    }
    if (category) {
      res = res.filter((t) => t.category === category);
    }
    if (onlyPublic) {
      // @ts-ignore
      res = res.filter((t) => Boolean((t as any).is_public));
    }

    if (sort === "newest") {
      res = res.slice().sort((a: any, b: any) => (b.created_at ? new Date(b.created_at).getTime() - (a.created_at ? new Date(a.created_at).getTime() : 0) : 0));
    } else if (sort === "oldest") {
      res = res.slice().sort((a: any, b: any) => (a.created_at ? new Date(a.created_at).getTime() - (b.created_at ? new Date(b.created_at).getTime() : 0) : 0));
    } else if (sort === "popular") {
      // popularity not available; keep stable order
    }
    return res;
  }, [initialTemplates, query, category]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const visible = filtered.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Buscar plantillas por nombre o descripción..."
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm placeholder:text-slate-400"
            />
            <button onClick={() => setQuery("")} className="absolute right-2 top-2 hidden rounded-md bg-slate-100 p-1 text-xs md:inline">Limpiar</button>
          </div>

          <div className="flex items-center gap-2">
            <select value={category ?? ""} onChange={(e) => { setCategory(e.target.value || null); setPage(1); }} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="">Todas las categorías</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={onlyPublic} onChange={(e) => setOnlyPublic(e.target.checked)} className="h-4 w-4 rounded" />
            Sólo públicas
          </label>

          <select value={sort} onChange={(e) => setSort(e.target.value as any)} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="newest">Más recientes</option>
            <option value="oldest">Más antiguas</option>
            <option value="popular">Popularidad</option>
          </select>

          <div className="text-sm text-slate-500 hidden sm:block">{total} plantillas</div>
          <a href="/dashboard/builder" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">Abrir editor</a>
        </div>
      </div>

      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((t) => (
          <TemplateCard key={t.id} template={t} />
        ))}
        {visible.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No se encontraron plantillas que coincidan.
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-500">Página {page} de {pages}</div>
        <div className="flex gap-2">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="rounded-md border border-slate-200 px-3 py-2 text-sm">Anterior</button>
          <button onClick={() => setPage(Math.min(pages, page + 1))} disabled={page >= pages} className="rounded-md border border-slate-200 px-3 py-2 text-sm">Siguiente</button>
        </div>
      </div>
    </div>
  );
}
