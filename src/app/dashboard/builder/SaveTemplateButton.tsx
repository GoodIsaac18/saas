"use client";

import React, { useState } from "react";
import ImageUploader from "./ImageUploader";

export default function SaveTemplateButton({ theme }: { theme: any }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("Nueva plantilla");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);

  async function save() {
    setLoading(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", template: { name, description, category, theme, thumbnail_url: thumbnailUrl, is_public: isPublic } })
      });
      const j = await res.json();
      if (!res.ok) {
        alert(`Error: ${j.error ?? res.status}`);
        return;
      }
      setOpen(false);
      alert("Plantilla guardada correctamente");
    } catch (e) {
      console.error(e);
      alert("Error inesperado al guardar plantilla.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className="rounded-xl border border-slate-300 bg-white/5 px-4 py-2 text-sm font-semibold text-white">Guardar como plantilla</button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold">Guardar plantilla</h3>
            <p className="mt-1 text-sm text-slate-600">Guarda esta configuración como una plantilla reutilizable.</p>

            <div className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-slate-700">Nombre</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-2" />

              <label className="block text-sm font-medium text-slate-700">Descripción</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-2" rows={3} />

              <label className="block text-sm font-medium text-slate-700">Categoría</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-2" />
              <div className="grid gap-3 md:grid-cols-2">
                <ImageUploader label="Miniatura" onUploaded={(url) => setThumbnailUrl(url)} />
                <div className="flex items-center gap-3">
                  <input id="is_public" type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-4 w-4" />
                  <label htmlFor="is_public" className="text-sm text-slate-700">Hacer plantilla pública</label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button onClick={() => setOpen(false)} className="rounded-md border border-slate-200 px-4 py-2 text-sm">Cancelar</button>
              <button onClick={save} disabled={loading} className="rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white">{loading ? "Guardando..." : "Guardar plantilla"}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
