"use client";

import React, { useState } from "react";
import ImageUploader from "../builder/ImageUploader";

export default function ManageTemplatesClient({ initialTemplates }: { initialTemplates: any[] }) {
  const [templates, setTemplates] = useState(initialTemplates ?? []);
  const [editing, setEditing] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  async function remove(id: string) {
    if (!confirm("Eliminar plantilla? Esto es irreversible.")) return;
    setLoading(true);
    try {
      const res = await fetch("/api/templates", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ templateId: id }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "delete failed");
      setTemplates((t) => t.filter((x) => x.id !== id));
    } catch (e: any) {
      alert(String(e));
    } finally {
      setLoading(false);
    }
  }

  function startEdit(t: any) {
    setEditing({ ...t });
  }

  async function saveEdit() {
    if (!editing) return;
    setLoading(true);
    try {
      const body: any = { id: editing.id, name: editing.name, description: editing.description, category: editing.category, is_public: editing.is_public };
      const res = await fetch("/api/templates", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "update failed");
      setTemplates((t) => t.map((x) => (x.id === editing.id ? { ...x, ...editing } : x)));
      setEditing(null);
    } catch (e: any) {
      alert(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {t.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.thumbnail_url} alt={t.name} className="h-44 w-full object-cover rounded-md" />
            ) : (
              <div className="h-44 w-full rounded-md bg-slate-50" />
            )}

            <div className="mt-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-slate-900 truncate">{t.name}</h3>
                <p className="mt-1 max-h-12 overflow-hidden text-sm text-slate-600">{t.description}</p>
                <p className="mt-2 text-xs text-slate-500">{t.category} • {t.is_public ? "Pública" : "Privada"}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button onClick={() => startEdit(t)} className="rounded-md border border-slate-200 px-3 py-2 text-sm">Editar</button>
                <button onClick={() => remove(t.id)} disabled={loading} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">Eliminar</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold">Editar plantilla</h3>
            <div className="mt-4 grid gap-3">
              <label className="block text-sm font-medium text-slate-700">Nombre</label>
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2" />

              <label className="block text-sm font-medium text-slate-700">Descripción</label>
              <textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2" rows={3} />

              <label className="block text-sm font-medium text-slate-700">Categoría</label>
              <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2" />

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Miniatura</label>
                  <ImageUploader label="Cambiar miniatura" onUploaded={(url) => setEditing({ ...editing, thumbnail_url: url })} />
                </div>
                <div className="flex items-center gap-3">
                  <input id="is_public_edit" type="checkbox" checked={Boolean(editing.is_public)} onChange={(e) => setEditing({ ...editing, is_public: e.target.checked })} className="h-4 w-4" />
                  <label htmlFor="is_public_edit" className="text-sm text-slate-700">Hacer pública</label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button onClick={() => setEditing(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm">Cancelar</button>
              <button onClick={saveEdit} disabled={loading} className="rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white">{loading ? "Guardando..." : "Guardar cambios"}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
