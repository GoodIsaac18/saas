"use client";

import React, { useState } from "react";

export default function TemplateCard({ template }: { template: any }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function duplicate() {
    if (!confirm("¿Duplicar esta plantilla en tu cuenta?")) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "duplicate", templateId: template.id }) });
      const j = await res.json();
      if (!res.ok) {
        setMessage(String(j.error ?? "Error"));
      } else {
        setMessage("Plantilla duplicada correctamente");
      }
    } catch (e: any) {
      setMessage(String(e));
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  }

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md transition hover:shadow-lg flex flex-col">
      <div className="overflow-hidden rounded-t-2xl">
        {template.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={template.thumbnail_url} alt={template.name} className="h-48 w-full object-cover transition-transform duration-200 group-hover:scale-105" />
        ) : (
          <div className="h-48 w-full bg-slate-50" />
        )}
      </div>

      <div className="p-4 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-950 truncate">{template.name}</h3>
            <p className="mt-1 max-h-12 overflow-hidden text-sm text-slate-600">{template.description}</p>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{template.category ?? "General"}</span>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3">
          <a href={`/dashboard/builder?applyTemplate=${template.id}`} className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700">Abrir en el editor</a>
          <div className="flex items-center gap-2">
            <button onClick={duplicate} disabled={loading} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50">
              {loading ? "..." : "Duplicar"}
            </button>
          </div>
        </div>

        {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
      </div>
    </article>
  );
}
