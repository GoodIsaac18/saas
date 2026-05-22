"use client";

import { useEffect, useMemo, useState } from "react";

type ProductEditorFormProps = {
  title: string;
  submitLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  initialValues?: {
    id?: string;
    name?: string;
    slug?: string;
    description?: string;
    price?: string;
    currency?: string;
    sku?: string;
    stock?: string;
    isActive?: boolean;
    imageUrl?: string | null;
  };
  compact?: boolean;
};

export function ProductEditorForm({ title, submitLabel, action, initialValues, compact = false }: ProductEditorFormProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialValues?.imageUrl ?? null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  useEffect(() => {
    setPreviewUrl(initialValues?.imageUrl ?? null);
    setSelectedFileName(null);
  }, [initialValues?.imageUrl]);

  const accentClasses = useMemo(
    () =>
      compact
        ? "rounded-2xl border border-slate-200 bg-slate-50 p-4"
        : "space-y-4 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft",
    [compact]
  );

  return (
    <form action={action} className={accentClasses}>
      {initialValues?.id ? <input type="hidden" name="id" value={initialValues.id} /> : null}
      <h2 className={compact ? "text-base font-semibold text-slate-950" : "text-lg font-semibold text-slate-950"}>{title}</h2>

      <div className="grid gap-4">
        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>Nombre</span>
          <input
            name="name"
            defaultValue={initialValues?.name ?? ""}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
          />
        </label>

        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>Slug</span>
          <input
            name="slug"
            defaultValue={initialValues?.slug ?? ""}
            placeholder="producto-uno"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
          />
        </label>

        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>Descripción</span>
          <textarea
            name="description"
            rows={compact ? 3 : 4}
            defaultValue={initialValues?.description ?? ""}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            <span>Precio</span>
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initialValues?.price ?? "0"}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            <span>Moneda</span>
            <input
              name="currency"
              defaultValue={initialValues?.currency ?? "USD"}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
            />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            <span>SKU</span>
            <input
              name="sku"
              defaultValue={initialValues?.sku ?? ""}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            <span>Stock</span>
            <input
              name="stock"
              type="number"
              step="1"
              min="0"
              defaultValue={initialValues?.stock ?? "0"}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-accent-500"
            />
          </label>
        </div>

        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>Imagen</span>
          <input
            name="image"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              if (!file) {
                setSelectedFileName(null);
                setPreviewUrl(initialValues?.imageUrl ?? null);
                return;
              }

              setSelectedFileName(file.name);
              setPreviewUrl(URL.createObjectURL(file));
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent-500"
          />
        </label>

        <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
          <input name="isActive" type="checkbox" defaultChecked={initialValues?.isActive ?? true} value="true" className="h-4 w-4 rounded border-slate-300" />
          Producto activo
        </label>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Vista previa
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-[120px_1fr] md:items-center">
            <div className="flex h-28 w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-white">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Vista previa del producto" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs font-medium text-slate-400">Sin imagen</span>
              )}
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <p className="font-semibold text-slate-950">{initialValues?.name || "Nuevo producto"}</p>
              <p>{selectedFileName ? `Archivo seleccionado: ${selectedFileName}` : initialValues?.imageUrl ? "Usando imagen existente" : "Sube una imagen para verla aquí"}</p>
            </div>
          </div>
        </div>

        <button type="submit" className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}