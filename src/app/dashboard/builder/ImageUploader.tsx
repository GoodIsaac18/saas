"use client";

import React, { useState } from "react";

export default function ImageUploader({ onUploaded, label = "Imagen" }: { onUploaded: (url: string) => void; label?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
  }

  async function upload() {
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "upload failed");
      onUploaded(j.url);
    } catch (e: any) {
      alert(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex items-center gap-3">
        <input type="file" accept="image/*" onChange={onFileChange} />
        <button type="button" onClick={upload} disabled={!file || loading} className="rounded-md border border-slate-200 px-3 py-2 text-sm">
          {loading ? "Subiendo..." : "Subir imagen"}
        </button>
      </div>
      {preview ? <img src={preview} alt="preview" className="mt-2 max-h-32 rounded-md object-cover" /> : null}
    </div>
  );
}
