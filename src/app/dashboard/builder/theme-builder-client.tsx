"use client";

import { useMemo, useState, useEffect, useRef } from "react";
// TipTap rich text editor
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
// CodeMirror
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { oneDark } from '@codemirror/theme-one-dark';
import { templates, type TemplateItem } from "@/lib/templates";
import { DndContext, DragEndEvent, DragStartEvent, PointerSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { blockCatalog, createBlock, fontOptions, getBlockFieldDefinitions, presets } from "@/lib/theme-builder";
import type { ThemeDocument, ThemeBlock, ThemeBlockType } from "@/lib/theme-builder";
import SaveTemplateButton from "./SaveTemplateButton";

function IconSpark(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={props.className} aria-hidden>
      <path d="M12 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 18v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.2 4.2l2.8 2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 14l2.8 2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Link],
    content: value || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    }
  });

  // keep content in sync when value prop changes
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if ((value || '') !== current) {
      editor.commands.setContent(value || '');
    }
  }, [value, editor]);

  return <div className="text-xs"><EditorContent editor={editor} /></div>;
}

type ThemeBuilderClientProps = {
  initialTheme: ThemeDocument;
  previewProducts: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    price: number;
    currency: string;
    image_url: string | null;
  }>;
  saveThemeAction: (formData: FormData) => void | Promise<void>;
  storeSlug?: string;
  storeName?: string;
};

function DraggablePaletteItem({ type, variant, label, description, themeGlobals }: { type: ThemeBlockType; variant?: string; label: string; description: string; themeGlobals?: any }) {
  const id = `palette-${type}-${variant ?? "default"}`;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id, data: { type, variant } });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Remove dynamic aria-describedby during SSR to avoid hydration mismatch
  let attributesForRender = mounted ? attributes : ({ ...attributes } as any);
  if (attributesForRender && (attributesForRender as any)["aria-describedby"]) {
    const copy = { ...(attributesForRender as any) } as any;
    delete copy["aria-describedby"];
    // ensure we don't pass undefined attrs
    for (const k of Object.keys(copy)) {
      if (copy[k] === undefined) delete copy[k];
    }
    // use the cleaned copy when not mounted
    if (!mounted) {
      attributesForRender = copy;
    }
  }

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributesForRender}
      type="button"
      className={`w-full rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm transition ${isDragging ? "scale-[0.98] opacity-60" : "hover:border-accent-500 hover:shadow-soft"}`}
      style={{ transform: CSS.Translate.toString(transform) }}
    >
      <div className="flex items-start gap-3">
        <div className="h-14 w-24 flex-none overflow-hidden rounded-lg bg-slate-50 border border-slate-100 p-2 relative flex items-center justify-center">
          {/* icono más grande para la paleta */}
          <div className="h-10 w-10 rounded-md flex items-center justify-center" style={{ background: themeGlobals?.palette.primary ?? '#111' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="8" fill="white" opacity="0.12" />
            </svg>
          </div>
        </div>

        <div className="flex-grow relative group">
          <div className="text-sm font-semibold text-slate-900">{label}</div>
          <div className="mt-1 text-xs leading-5 text-slate-500">{description}</div>
          <div className="pointer-events-auto absolute right-0 top-0 hidden w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-xl group-hover:block z-50">
            <div className="text-xs font-semibold text-slate-500">Vista previa</div>
            <div className="mt-2 rounded-lg overflow-hidden border" style={{ borderColor: '#eef2ff' }}>
              <div className="p-3" style={{ background: themeGlobals?.palette.surface ?? '#fff', borderRadius: themeGlobals?.radius }}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{label}</div>
                    <div className="text-xs text-slate-500 mt-1">{description}</div>
                  </div>
                  <div className="h-9 w-9 rounded-md flex items-center justify-center" style={{ background: themeGlobals?.palette.primary }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <circle cx="12" cy="12" r="6" fill="white" opacity="0.16" />
                    </svg>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-xs text-slate-600">Ejemplo rápido</div>
                  <div className="rounded-full bg-[var(--preview-primary,#111)] px-3 py-1 text-white text-xs font-semibold">Acción</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}

type SortableBlockCardProps = {
  block: ThemeBlock;
  isSelected: boolean;
  onRemove: (id: string) => void;
  onSelect: (id: string, shift?: boolean) => void;
  onUpdate?: (id:string,key:string,value:string)=>void;
  onContextMenu?: (e: React.MouseEvent, id:string)=>void;
  onDuplicate?: (id:string)=>void;
  onToggleResizable?: (id:string|null)=>void;
  resizable?: boolean;
  dark?: boolean;
  blockStyles?: React.CSSProperties;
};

function SortableBlockCard(props: SortableBlockCardProps) {
  const { block, isSelected, onRemove, onSelect, onUpdate, onContextMenu, onDuplicate, onToggleResizable, resizable, dark, blockStyles } = props;
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: block.id });
  const [mountedMove, setMountedMove] = useState(false);

  useEffect(() => {
    setMountedMove(true);
  }, []);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const isResizable = (() => { const v: any = block.settings?.resizable; return v === true || v === 'true' || v === '1' || v === 1; })();

  const [showStylePanel, setShowStylePanel] = useState(false);
  const resizeState = useRef<{ active: boolean; startX: number; startY: number; startW: number; startH: number; handle: string | null }>({ active: false, startX: 0, startY: 0, startW: 0, startH: 0, handle: null });
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onMove(e: any) {
      if (!resizeState.current.active) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - resizeState.current.startX;
      const dy = clientY - resizeState.current.startY;
      let newW = resizeState.current.startW;
      let newH = resizeState.current.startH;
      if (resizeState.current.handle === 'right' || resizeState.current.handle === 'bottom-right') {
        newW = Math.max(50, resizeState.current.startW + dx);
      }
      if (resizeState.current.handle === 'bottom' || resizeState.current.handle === 'bottom-right') {
        newH = Math.max(30, resizeState.current.startH + dy);
      }
      onUpdate?.(block.id, 'width', Math.round(newW).toString());
      onUpdate?.(block.id, 'height', Math.round(newH).toString());
    }

    function onUp() {
      resizeState.current.active = false;
      resizeState.current.handle = null;
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [onUpdate, block.id]);

  function startResize(handle: string, e: any) {
    e.stopPropagation();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = contentRef.current?.getBoundingClientRect();
    const startW = rect?.width ?? (block.settings?.width ? parseFloat(block.settings.width) : 300);
    const startH = rect?.height ?? (block.settings?.height ? parseFloat(block.settings.height) : 150);
    resizeState.current = { active: true, startX: clientX, startY: clientY, startW, startH, handle };
  }

  const containerClass = dark
    ? `group rounded-3xl border bg-slate-800 p-5 shadow-sm text-white ${isSelected ? "ring-2 ring-accent-500/20" : "border-slate-700"}`
    : `group rounded-3xl border bg-white p-5 shadow-sm ${isSelected ? "border-accent-500 ring-2 ring-accent-500/20" : "border-slate-200"}`;

  return (
    <article data-block-id={block.id} ref={setNodeRef} style={style} className={`${containerClass} relative`} onContextMenu={(e)=>{ onContextMenu?.(e, block.id); }} onClick={(e)=>{ const ev = e as unknown as React.MouseEvent; (onSelect as any)?.(block.id, ev.shiftKey); }}>
      <div className="absolute right-3 top-3 flex items-center gap-2 opacity-0 transition-all duration-150 transform translate-y-[-4px] group-hover:opacity-100 group-hover:translate-y-0">
        <button type="button" onClick={() => onSelect(block.id)} aria-label="Editar" className="h-8 w-8 rounded-md bg-white/8 text-white flex items-center justify-center text-xs hover:bg-white/12">✎</button>
        <button type="button" onClick={() => { /* duplicar placeholder */ }} aria-label="Duplicar" className="h-8 w-8 rounded-md bg-white/6 text-white flex items-center justify-center text-xs hover:bg-white/12">⧉</button>
        <button type="button" onClick={() => onRemove(block.id)} aria-label="Eliminar" className="h-8 w-8 rounded-md bg-rose-600 text-white flex items-center justify-center text-xs hover:bg-rose-700">×</button>
        {/* Color picker rápido */}
        <input
          title="Color de fondo"
          aria-label="Color de fondo"
          type="color"
          value={block.settings?.bgColor ?? (dark ? '#0f172a' : '#ffffff')}
          onChange={(e) => onUpdate?.(block.id, 'bgColor', e.currentTarget.value)}
          className="h-8 w-8 rounded-md border-0 p-0"
        />
        {/* Botón para abrir panel de estilos (por bloque) */}
        <div className="relative">
          <button onClick={(e)=>{ e.stopPropagation(); setShowStylePanel(!showStylePanel); }} className="ml-2 h-8 px-2 rounded-md border border-slate-200 bg-white/6 text-white text-xs">Estilos</button>
          {showStylePanel && (
            <div onClick={(e)=>e.stopPropagation()} className="absolute left-0 mt-2 w-56 rounded-lg bg-white/5 p-3 shadow-lg text-sm text-slate-900 z-50">
              <label className="block text-xs mb-1">Fondo</label>
              <input type="color" value={block.settings?.bgColor ?? ''} onChange={(e)=>onUpdate?.(block.id,'bgColor',e.currentTarget.value)} className="w-full h-8 mb-2" />
              <label className="block text-xs mb-1">Texto</label>
              <input type="color" value={block.settings?.textColor ?? ''} onChange={(e)=>onUpdate?.(block.id,'textColor',e.currentTarget.value)} className="w-full h-8 mb-2" />
              <label className="block text-xs mb-1">Borde (px)</label>
              <input type="number" min={0} value={block.settings?.borderWidth ?? ''} onChange={(e)=>onUpdate?.(block.id,'borderWidth',e.currentTarget.value)} className="w-full mb-2" />
              <label className="block text-xs mb-1">Color borde</label>
              <input type="color" value={block.settings?.borderColor ?? ''} onChange={(e)=>onUpdate?.(block.id,'borderColor',e.currentTarget.value)} className="w-full h-8 mb-2" />
              <label className="block text-xs mb-1">Padding (px)</label>
              <input type="number" min={0} value={block.settings?.padding ?? ''} onChange={(e)=>onUpdate?.(block.id,'padding',e.currentTarget.value)} className="w-full mb-2" />
              <label className="block text-xs mb-1">Fuente (px)</label>
              <input type="number" min={8} value={block.settings?.fontSize ?? ''} onChange={(e)=>onUpdate?.(block.id,'fontSize',e.currentTarget.value)} className="w-full mb-2" />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${dark ? 'text-slate-300' : 'text-slate-500'}`}>{block.type}</p>
          <h3
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => onUpdate?.(block.id, 'title', (e.currentTarget.textContent || '').trim())}
            className={`mt-2 ${dark ? 'text-lg text-white' : 'text-base text-slate-950'} font-semibold`}
          >{block.settings.title || "Bloque"}</h3>
          <p
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => onUpdate?.(block.id, 'description', (e.currentTarget.textContent || '').trim())}
            className="mt-1 text-xs text-slate-400"
          >{block.settings.description ?? ''}</p>
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onSelect(block.id)} className="rounded-md border border-slate-200 bg-white/6 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/8">
              Editar
            </button>
            <button {...(mountedMove ? attributes : (() => { const a = { ...attributes } as any; if (a && a['aria-describedby']) delete a['aria-describedby']; return a; })())} {...listeners} type="button" className="cursor-grab rounded-md border border-slate-200 bg-white/6 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/8">
              Mover
            </button>
            {/* Toggle resizable */}
            <button
              type="button"
              onClick={() => {
                const current = !!block.settings?.resizable;
                onUpdate?.(block.id, 'resizable', (!current).toString());
                onToggleResizable?.(!current ? block.id : null);
              }}
              title="Alternar redimensionable"
              className={`rounded-md border border-slate-200 bg-white/6 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-white/8`}
            >
              ⇳
            </button>
          </div>
        </div>
      </div>

      <div
        ref={contentRef}
        className={`mt-4 rounded-2xl p-4 text-sm ${dark ? 'text-slate-100 bg-slate-700' : 'text-slate-600 bg-slate-50'}`}
        style={{
          ...(blockStyles || {}),
          backgroundColor: block.settings?.bgColor ?? undefined,
          color: block.settings?.textColor ?? undefined,
          width: block.settings?.width ? `${block.settings.width}px` : undefined,
          height: block.settings?.height ? `${block.settings.height}px` : undefined,
          resize: isResizable ? 'both' : 'none',
          overflow: isResizable ? 'auto' : undefined,
          borderWidth: block.settings?.borderWidth ? `${block.settings.borderWidth}px` : undefined,
          borderColor: block.settings?.borderColor ?? undefined,
          padding: block.settings?.padding ? `${block.settings.padding}px` : undefined,
        }}
        onClick={(e)=>e.stopPropagation()}
      >
        {block.type === "hero" ? (
          <div className="space-y-2">
            <p contentEditable suppressContentEditableWarning onInput={(e)=>onUpdate?.(block.id,'eyebrow',(e.currentTarget.textContent||'').trim())} className={`text-xs font-semibold uppercase tracking-[0.2em] ${dark ? 'text-accent-300' : 'text-accent-600'}`}>{block.settings.eyebrow}</p>
            <h4 contentEditable suppressContentEditableWarning onInput={(e)=>onUpdate?.(block.id,'title',(e.currentTarget.textContent||'').trim())} className={`${dark ? 'text-2xl' : 'text-2xl'} font-bold ${dark ? 'text-white' : 'text-slate-950'}`}>{block.settings.title}</h4>
            <p contentEditable suppressContentEditableWarning onInput={(e)=>onUpdate?.(block.id,'description',(e.currentTarget.textContent||'').trim())} className={`text-sm ${dark ? 'text-slate-200' : 'text-slate-700'}`}>{block.settings.description}</p>
            <div className="mt-3">
              <button contentEditable={false} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${dark ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'}`}>{block.settings.ctaLabel ?? 'Comprar'}</button>
            </div>
          </div>
        ) : null}
        {block.type === "feature-grid" ? (
          <div className="grid gap-3 md:grid-cols-2">
            {[block.settings.item1, block.settings.item2, block.settings.item3, block.settings.item4].map((it, i) => (
              <div key={i} className={`flex items-start gap-3 rounded-xl p-3 ${dark ? 'bg-slate-800 text-slate-100' : 'bg-white'}`}>
                <div className={`h-9 w-9 flex-none rounded-md ${dark ? 'bg-slate-700' : 'bg-slate-50'} flex items-center justify-center text-sm font-semibold text-slate-500`}>✓</div>
                <div>
                  <div className="text-sm font-semibold">{it}</div>
                  <div className="text-xs text-slate-400">Descripción breve</div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {block.type === "banner" ? (
          <div className={`rounded-2xl border border-dashed ${dark ? 'border-slate-600' : 'border-slate-300'} ${dark ? 'bg-slate-800 text-white' : 'bg-white' } p-4`}>
            {block.settings.customHtml ? (
              <div dangerouslySetInnerHTML={{ __html: block.settings.customHtml }} />
            ) : (
              <>
                <p className={`font-semibold ${dark ? 'text-white' : 'text-slate-950'}`}>{block.settings.title}</p>
                <p className="mt-1">{block.settings.description}</p>
              </>
            )}
          </div>
        ) : null}
        {block.type === "product-grid" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={`${dark ? 'rounded-2xl bg-slate-800 text-white' : 'rounded-2xl bg-white'} p-3 shadow-sm flex items-center gap-3`}>
              <div className="h-12 w-12 rounded-md bg-slate-200" />
              <div className="flex-1">
                <div className="text-sm font-semibold">Producto ejemplo</div>
                <div className="text-xs text-slate-400">Precio</div>
              </div>
              <div className="text-sm font-semibold">$9.99</div>
            </div>
            <div className={`${dark ? 'rounded-2xl bg-slate-800 text-white' : 'rounded-2xl bg-white'} p-3 shadow-sm flex items-center gap-3`}>
              <div className="h-12 w-12 rounded-md bg-slate-200" />
              <div className="flex-1">
                <div className="text-sm font-semibold">Producto ejemplo</div>
                <div className="text-xs text-slate-400">Precio</div>
              </div>
              <div className="text-sm font-semibold">$9.99</div>
            </div>
            <div className={`${dark ? 'rounded-2xl bg-slate-800 text-white' : 'rounded-2xl bg-white'} p-3 shadow-sm flex items-center gap-3`}>
              <div className="h-12 w-12 rounded-md bg-slate-200" />
              <div className="flex-1">
                <div className="text-sm font-semibold">Producto ejemplo</div>
                <div className="text-xs text-slate-400">Precio</div>
              </div>
              <div className="text-sm font-semibold">$9.99</div>
            </div>
            <div className={`${dark ? 'rounded-2xl bg-slate-800 text-white' : 'rounded-2xl bg-white'} p-3 shadow-sm flex items-center gap-3`}>
              <div className="h-12 w-12 rounded-md bg-slate-200" />
              <div className="flex-1">
                <div className="text-sm font-semibold">Producto ejemplo</div>
                <div className="text-xs text-slate-400">Precio</div>
              </div>
              <div className="text-sm font-semibold">$9.99</div>
            </div>
          </div>
        ) : null}
      </div>
      {resizable && (
          <div
            className="absolute right-0 top-0 h-full w-2 cursor-ew-resize"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const canvasEl = document.querySelector('[data-canvas]') as HTMLElement | null;
              const canvasWidth = canvasEl ? canvasEl.offsetWidth : ((e.currentTarget.parentElement as HTMLElement)?.offsetWidth || 300);
              const startWidth = (e.currentTarget.parentElement as HTMLElement)?.offsetWidth || 300;
              function onMove(ev: MouseEvent) {
                const dx = ev.clientX - startX;
                const newW = Math.max(120, startWidth + dx);
                const pct = Math.round((newW / canvasWidth) * 100 / 5) * 5; // snap to 5%
                onUpdate?.(block.id, 'customWidthPercent', `${pct}`);
              }
              function onUp() {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
              }
              document.addEventListener('mousemove', onMove);
              document.addEventListener('mouseup', onUp);
            }}
          />
      )}
    </article>
  );
}

function CanvasDropZone({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas-dropzone" });

  return (
    <div ref={setNodeRef} className={`rounded-[2rem] border ${isOver ? "border-accent-500 bg-accent-50/40" : "border-slate-200 bg-slate-50"} p-4`}>
      {children}
    </div>
  );
}

function ThemePreview({ theme, previewProducts }: { theme: ThemeDocument; previewProducts: ThemeBuilderClientProps["previewProducts"] }) {
  return (
    <div
      className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm"
      style={{
        ["--preview-primary" as string]: theme.globals.palette.primary,
        ["--preview-accent" as string]: theme.globals.palette.accent,
        ["--preview-surface" as string]: theme.globals.palette.surface,
        ["--preview-muted" as string]: theme.globals.palette.muted,
        borderRadius: theme.globals.radius
      }}
    >
      <div className="border-b border-slate-200 bg-slate-950 px-4 py-3 text-xs font-semibold uppercase tracking-[0.24em] text-white/80">Vista previa</div>
      <div className="max-h-[760px] overflow-auto p-4" style={{ backgroundColor: theme.globals.palette.muted, color: theme.globals.palette.primary }}>
        <div className="space-y-4">
          <header className="rounded-[1.5rem] bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: theme.globals.palette.accent }}>
              Tienda pública
            </p>
            <h3 className="mt-1 text-lg font-semibold">Nombre de la tienda</h3>
          </header>

          {theme.blocks.map((block) => {
            if (block.type === "hero") {
              return (
                <section key={block.id} className="rounded-[1.75rem] p-8 text-white text-center" style={{ backgroundColor: theme.globals.palette.primary, minHeight: 160 }}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">{block.settings.eyebrow}</p>
                  <h4 className="mt-2 text-4xl font-bold tracking-tight">{block.settings.title}</h4>
                  <p className="mt-3 text-base leading-6 text-white/85">{block.settings.description}</p>
                  <div className="mt-6 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950">{block.settings.ctaLabel}</div>
                </section>
              );
            }

            if (block.type === "feature-grid") {
              return (
                <section key={block.id} className="rounded-[1.75rem] bg-white p-5 shadow-sm">
                  <h4 className="text-lg font-semibold text-slate-950">{block.settings.title}</h4>
                  <div className="mt-4 grid gap-3">
                    {[block.settings.item1, block.settings.item2, block.settings.item3, block.settings.item4].map((item, index) => (
                      <div key={`${block.id}-${index}`} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                        {item}
                      </div>
                    ))}
                  </div>
                </section>
              );
            }

            if (block.type === "banner") {
              return (
                <section key={block.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
                  {block.settings.customHtml ? (
                    <div dangerouslySetInnerHTML={{ __html: block.settings.customHtml }} />
                  ) : (
                    <>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: theme.globals.palette.accent }}>
                        Banner
                      </p>
                      <h4 className="mt-2 text-lg font-semibold text-slate-950">{block.settings.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{block.settings.description}</p>
                      <div className="mt-4 inline-flex rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">{block.settings.ctaLabel}</div>
                    </>
                  )}
                </section>
              );
            }

            return (
              <section key={block.id} className="space-y-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
                <div>
                  <h4 className="text-lg font-semibold text-slate-950">{block.settings.title}</h4>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{block.settings.description}</p>
                </div>
                <div className="grid gap-3">
                  {previewProducts.length > 0 ? (
                    previewProducts.map((product) => (
                      <article key={product.id} className="grid grid-cols-[72px_1fr] gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center justify-center overflow-hidden rounded-xl bg-slate-200 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                          {product.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            "Foto"
                          )}
                        </div>
                        <div>
                          <h5 className="text-sm font-semibold text-slate-950">{product.name}</h5>
                          <p className="text-xs text-slate-600">{product.description ?? "Sin descripción"}</p>
                          <p className="mt-1 text-sm font-semibold text-slate-950">
                            {product.currency} {Number(product.price).toFixed(2)}
                          </p>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
                      No hay productos activos aún para mostrar en la vista previa.
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          {theme.blocks.length === 0 ? (
            <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
              Todavía no hay bloques. Agrega uno para ver la vista previa.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ThemeBuilderClient({ initialTheme, previewProducts, saveThemeAction, storeSlug = "", storeName = "" }: ThemeBuilderClientProps) {
  const [theme, setTheme] = useState<ThemeDocument>(initialTheme);
  const [activePaletteType, setActivePaletteType] = useState<ThemeBlockType | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(initialTheme.blocks[0]?.id ?? null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Todos");
  const [showSidebar, setShowSidebar] = useState(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [showPreviewMenu, setShowPreviewMenu] = useState(false);
  const [previewLogs, setPreviewLogs] = useState<Array<{level:string;text:string;time:number}>>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [activeTab, setActiveTab] = useState<"bloques" | "ajustes" | "coding" | "tienda">("bloques");
  
  // Store information
  const storeSlugLocal = storeSlug || "";
  const storeNameLocal = storeName || "";
  
  // Auto-save states
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string>("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const themeJson = useMemo(() => JSON.stringify(theme), [theme]);
  const selectedBlock = theme.blocks.find((block) => block.id === selectedBlockId) ?? null;
  const [contextMenu, setContextMenu] = useState<{visible:boolean;x:number;y:number;blockId?:string}>({visible:false,x:0,y:0});
  const [resizableBlockId, setResizableBlockId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectMode, setInspectMode] = useState(false);
  const [overlayTargets, setOverlayTargets] = useState<Array<{id:string;blockId?:string;tag:string;rect:DOMRect}>>([]);

  function updateBlockSettings(blockId: string, key: string, value: string) {
    setTheme((current) => ({
      ...current,
      blocks: current.blocks.map((b) => (b.id === blockId ? { ...b, settings: { ...b.settings, [key]: value } } : b))
    }));
  }

  function duplicateBlock(blockId: string) {
    setTheme((current) => {
      const idx = current.blocks.findIndex(b => b.id === blockId);
      if (idx === -1) return current;
      const src = current.blocks[idx];
      const copy = { ...src, id: crypto.randomUUID() } as ThemeBlock;
      const next = [...current.blocks];
      next.splice(idx + 1, 0, copy);
      return { ...current, blocks: next };
    });
  }

  function duplicateBlockWithOffset(blockId: string, offsetPx = 16) {
    setTheme((current) => {
      const idx = current.blocks.findIndex(b => b.id === blockId);
      if (idx === -1) return current;
      const src = current.blocks[idx];
      const copy: ThemeBlock = { ...src, id: crypto.randomUUID(), settings: { ...src.settings } } as any;
      // bump a translateY or custom offset
      const prevY = parseInt(src.settings.translateY || '0') || 0;
      copy.settings.translateY = String(prevY + offsetPx);
      const next = [...current.blocks];
      next.splice(idx + 1, 0, copy);
      return { ...current, blocks: next };
    });
  }

  function exportBlock(blockId: string) {
    const b = theme.blocks.find(b => b.id === blockId);
    if (!b) return;
    const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${blockId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function convertHtmlToBlocks(blockId: string) {
    setTheme((current) => {
      const idx = current.blocks.findIndex(b => b.id === blockId);
      if (idx === -1) return current;
      const src = current.blocks[idx];
      const html = src.settings.customHtml || src.settings.html || '';
      if (!html) return current;
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const children = Array.from(doc.body.children);
        const newBlocks: ThemeBlock[] = children.map((child) => {
          const nb = createBlock('banner');
          nb.settings = { ...nb.settings, customHtml: child.outerHTML, title: (child.getAttribute('data-title') || child.tagName) } as any;
          return nb;
        });
        const next = [...current.blocks];
        next.splice(idx + 1, 0, ...newBlocks);
        return { ...current, blocks: next };
      } catch (err) {
        return current;
      }
    });
  }

  function handleContextMenu(e: React.MouseEvent, blockId: string) {
    e.preventDefault();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, blockId });
  }

  function closeContextMenu() { setContextMenu({ visible: false, x:0, y:0 }); }

  function handleSelect(blockId: string, shift?: boolean) {
    if (shift) {
      setSelectedIds((s) => {
        if (s.includes(blockId)) return s.filter(x => x !== blockId);
        return [...s, blockId];
      });
      setSelectedBlockId(blockId);
    } else {
      setSelectedIds([blockId]);
      setSelectedBlockId(blockId);
    }
  }

  // If URL contains ?applyTemplate=<id>, apply that template on mount
  useEffect(() => {
    try {
      const search = typeof window !== "undefined" ? window.location.search : "";
      if (!search) return;
      const params = new URLSearchParams(search);
      const id = params.get("applyTemplate");
      if (!id) return;
      // templates is a small local fallback; remote templates use different ids
      const tpl = (templates as any[]).find((t) => t.id === id);
      if (tpl) {
        setTheme(tpl.theme as any);
        setSelectedBlockId(tpl.theme.blocks[0]?.id ?? null);
      }
    } catch (err) {
      console.warn("applyTemplate failed:", err);
    }
  }, [setTheme]);

  // Load draft from localStorage if present
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      const raw = window.localStorage.getItem("builderThemeDraft");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        setTheme(parsed as ThemeDocument);
      }
    } catch (err) {
      // ignore
    }
  }, []);

  // Persist draft to localStorage on change
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      window.localStorage.setItem("builderThemeDraft", JSON.stringify(theme));
    } catch (err) {
      // ignore
    }
  }, [theme]);

  // Auto-save to database with debounce
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        setSaveStatus("saving");
        setSaveErrorMessage("");

        const formData = new FormData();
        formData.append("themeJson", JSON.stringify(theme));

        const response = await fetch("/api/save-theme", {
          method: "POST",
          body: formData
        });

        const result = await response.json();

        if (result.success) {
          setSaveStatus("saved");
          setLastSaved(new Date());
          // Reset to idle after 2 seconds
          setTimeout(() => setSaveStatus("idle"), 2000);
        } else {
          setSaveStatus("error");
          setSaveErrorMessage(result.error || "Error saving theme");
        }
      } catch (error) {
        setSaveStatus("error");
        setSaveErrorMessage(error instanceof Error ? error.message : "Unknown error");
      }
    }, 1000); // Wait 1 second after last change before saving

    return () => clearTimeout(timeoutId);
  }, [themeJson]);

  function removeBlock(blockId: string) {
    setTheme((current) => ({
      ...current,
      blocks: current.blocks.filter((block) => block.id !== blockId)
    }));

    setSelectedBlockId((current) => (current === blockId ? null : current));
  }

  function updateSelectedBlockSetting(key: string, value: string) {
    if (!selectedBlock) {
      return;
    }

    setTheme((current) => ({
      ...current,
      blocks: current.blocks.map((block) =>
        block.id === selectedBlock.id
          ? {
              ...block,
              settings: {
                ...block.settings,
                [key]: value
              }
            }
          : block
      )
    }));
  }

  function updateGlobalPalette(key: keyof ThemeDocument["globals"]["palette"], value: string) {
    setTheme((current) => ({
      ...current,
      globals: { ...current.globals, palette: { ...current.globals.palette, [key]: value } }
    }));
  }

  function updateGlobalTypography(key: keyof ThemeDocument["globals"]["typography"], value: string) {
    setTheme((current) => ({
      ...current,
      globals: { ...current.globals, typography: { ...current.globals.typography, [key]: value } }
    }));
  }

  function updateGlobalRadius(value: string) {
    setTheme((current) => ({
      ...current,
      globals: { ...current.globals, radius: value }
    }));
  }

  function handleDragStart(event: DragStartEvent) {
    const dataType = event.active.data.current?.type as ThemeBlockType | undefined;
    const dataVariant = event.active.data.current?.variant as string | undefined;
    setActivePaletteType(dataType ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over) {
      setActivePaletteType(null);
      return;
    }

    const activeType = active.data.current?.type as ThemeBlockType | undefined;
    const activeVariant = active.data.current?.variant as string | undefined;

    if (activeType) {
      setTheme((current) => {
        const newBlock = createBlock(activeType, activeVariant);
        const overIndex = current.blocks.findIndex((block) => block.id === over.id);
        const nextBlocks = [...current.blocks];

        if (over.id === "canvas-dropzone" || overIndex === -1) {
          nextBlocks.push(newBlock);
        } else {
          nextBlocks.splice(overIndex, 0, newBlock);
        }

        return {
          ...current,
          blocks: nextBlocks
        };
      });

      setActivePaletteType(null);
      return;
    }

    if (active.id !== over.id) {
      setTheme((current) => {
        const oldIndex = current.blocks.findIndex((block) => block.id === active.id);
        const newIndex = current.blocks.findIndex((block) => block.id === over.id);

        if (oldIndex < 0 || newIndex < 0) {
          return current;
        }

        return {
          ...current,
          blocks: arrayMove(current.blocks, oldIndex, newIndex)
        };
      });
    }

    setActivePaletteType(null);
  }

  // Helper function to convert block settings to CSS styles
  function getBlockStyles(block: ThemeBlock): React.CSSProperties {
    const s = block.settings;
    const filters = [];
    const transforms = [];

    if (s.blur) filters.push(`blur(${s.blur}px)`);
    if (s.brightness) filters.push(`brightness(${s.brightness}%)`);
    if (s.contrast) filters.push(`contrast(${s.contrast}%)`);
    if (s.sepia) filters.push(`sepia(${s.sepia}%)`);
    if (s.invert) filters.push(`invert(${s.invert}%)`);
    if (s.grayscale) filters.push(`grayscale(${s.grayscale}%)`);
    if (s.saturate) filters.push(`saturate(${s.saturate}%)`);
    if (s.hueRotate) filters.push(`hue-rotate(${s.hueRotate}deg)`);

    if (s.scale) transforms.push(`scale(${s.scale})`);
    if (s.rotate) transforms.push(`rotate(${s.rotate}deg)`);
    if (s.skewX) transforms.push(`skewX(${s.skewX}deg)`);
    if (s.skewY) transforms.push(`skewY(${s.skewY}deg)`);

    const shadowColor = s.shadowColor || '#000000';
    const shadowOpacity = parseInt(s.shadowOpacity || '10') / 100;
    const shadowBlur = s.shadowBlur || 8;
    const shadowOffset = s.shadowOffset || 4;

    let boxShadow = '';
    if (s.shadowType === 'sm') {
      boxShadow = `0 1px 2px 0 ${shadowColor}`;
    } else if (s.shadowType === 'md') {
      boxShadow = `0 4px 6px -1px ${shadowColor}`;
    } else if (s.shadowType === 'lg') {
      boxShadow = `0 10px 15px -3px ${shadowColor}`;
    } else if (s.shadowType === 'xl') {
      boxShadow = `0 20px 25px -5px ${shadowColor}`;
    }

    const transitionProps: string[] = [];
    if (s.transitionProperties?.includes('transform')) transitionProps.push('transform');
    if (s.transitionProperties?.includes('opacity')) transitionProps.push('opacity');
    if (s.transitionProperties?.includes('color')) transitionProps.push('color');
    if (s.transitionProperties?.includes('background')) transitionProps.push('background-color');
    if (s.transitionProperties?.includes('all')) transitionProps.push('all');

    const transitionDuration = s.transitionDuration || '300';
    const transitionTiming = s.transitionTiming || 'ease-in-out';

    let transition = '';
    if (transitionProps.length > 0) {
      transition = transitionProps.map(prop => `${prop} ${transitionDuration}ms ${transitionTiming}`).join(', ');
    }

    let animation = '';
    if (s.animationType) {
      const animationDuration = s.animationDuration || '1000';
      const animationTiming = s.animationTiming || 'ease-in-out';
      const animationDelay = s.animationDelay || '0';
      animation = `${s.animationType} ${animationDuration}ms ${animationTiming} ${animationDelay}ms infinite`;
    }

    const clipPath = s.clipPath ? `polygon(${s.clipPath})` : (s.clipPathType === 'circle' ? 'circle(50%)' : s.clipPathType === 'ellipse' ? 'ellipse(50% 30%)' : undefined);

    return {
      fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
      fontWeight: s.fontWeight as any,
      textAlign: s.textAlign as any,
      lineHeight: s.lineHeight ? parseFloat(s.lineHeight) : undefined,
      color: s.textColor,
      backgroundColor: s.bgColor,
      padding: s.padding ? `${s.padding}px` : undefined,
      marginBottom: s.marginBottom ? `${s.marginBottom}px` : undefined,
      borderWidth: s.borderWidth ? `${s.borderWidth}px` : undefined,
      borderStyle: s.borderStyle as any,
      borderColor: s.borderColor,
      borderRadius: s.borderRadius ? `${s.borderRadius}px` : undefined,
      opacity: s.opacity ? parseFloat(s.opacity) : undefined,
      visibility: s.visible === 'false' ? 'hidden' : 'visible',
      filter: filters.length > 0 ? filters.join(' ') : undefined,
      transform: transforms.length > 0 ? transforms.join(' ') : undefined,
      boxShadow: boxShadow || undefined,
      transition: transition || undefined,
      animation: animation || undefined,
      clipPath: clipPath,
      display: s.display as any,
      justifyContent: s.justifyContent as any,
      alignItems: s.alignItems as any,
      flexDirection: s.flexDirection as any,
      flexWrap: s.flexWrap as any,
      gap: s.gap ? `${s.gap}px` : undefined,
      gridTemplateColumns: s.gridTemplateColumns,
      gridTemplateRows: s.gridTemplateRows,
      width: s.customWidthPercent ? `${s.customWidthPercent}%` : (s.customWidth || undefined),
    };
  }

  // Helper for global effects on canvas
  function getCanvasStyles(): React.CSSProperties {
    const g = theme.globals;
    const filters = [];
    if (g.effects?.backdropBlur) filters.push(`blur(${g.effects.backdropBlur}px)`);
    if (g.effects?.brightness && g.effects.brightness !== 100) filters.push(`brightness(${g.effects.brightness}%)`);
    if (g.effects?.contrast && g.effects.contrast !== 100) filters.push(`contrast(${g.effects.contrast}%)`);

    return {
      filter: filters.length > 0 ? filters.join(' ') : undefined,
    };
  }

  // Detectar si un texto es HTML, CSS o JS (heurística simple)
  function detectCodeType(code: string): "html" | "css" | "js" {
    const t = (code || "").trim();
    if (!t) return "html";
    if (/<\s*html|<\s*[a-z]+\b[^>]*>/i.test(t)) return "html";
    if (/function\s+|=>|document\.|window\.|console\.|import\s|export\s|const\s|let\s|var\s/.test(t)) return "js";
    if (/^[\s\S]*\{[\s\S]*\}/.test(t) || /\.[a-zA-Z0-9_-]+\s*\{|#[a-zA-Z0-9_-]+\s*\{/.test(t)) return "css";
    if (/[<>]/.test(t)) return "html";
    if (/[{}:;]/.test(t)) return "css";
    return "js";
  }

  function handleSmartPaste(code: string) {
    const type = detectCodeType(code);
    if (type === "html") {
      setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, html: code } } }));
    } else if (type === "css") {
      setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, css: code } } }));
    } else {
      setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, js: code } } }));
    }
  }

  function openSelectedInCoding() {
    if (!selectedBlock) return;
    const title = selectedBlock.settings.title ?? "";
    const desc = selectedBlock.settings.description ?? "";
    const html = `<div id="${selectedBlock.id}">\n  <h3>${title}</h3>\n  <p>${desc}</p>\n</div>`;
    setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, html } } }));
    setActiveTab("coding");
  }

  const previewSrcDoc = useMemo(() => {
    const html = theme.globals?.customCode?.html || "";
    const css = theme.globals?.customCode?.css || "";
    const js = theme.globals?.customCode?.js || "";

    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1" /><style>${css}</style></head><body>${html}<script>try{${js}}catch(e){console.error(e)}</script></body></html>`;
  }, [theme.globals?.customCode?.html, theme.globals?.customCode?.css, theme.globals?.customCode?.js]);

  // Preview window reference for persistent instance
  const previewWindowRef = useRef<Window | null>(null);
  const [previewAutoUpdate, setPreviewAutoUpdate] = useState<boolean>(true);
  const [iframeHeight, setIframeHeight] = useState<number>(192);
  const [instanceWidth, setInstanceWidth] = useState<number>(1000);
  const [instanceHeight, setInstanceHeight] = useState<number>(800);
  const [previewLastUpdated, setPreviewLastUpdated] = useState<Date | null>(null);

  function openPreviewInstance() {
    try {
      // If already open and not closed, focus and update
      if (previewWindowRef.current && !previewWindowRef.current.closed) {
        previewWindowRef.current.focus();
        previewWindowRef.current.document.open();
        previewWindowRef.current.document.write(previewSrcDoc);
        previewWindowRef.current.document.close();
        return;
      }

      const features = `width=${instanceWidth},height=${instanceHeight},toolbar=no,menubar=no,location=no`;
      const w = window.open('', '_blank', features);
      if (!w) {
        alert('No se pudo abrir la ventana de preview. Comprueba que los pop-ups estén permitidos para este sitio.');
        return;
      }
      if (w) {
        previewWindowRef.current = w;
        w.document.open();
        // Build a decorated shell with toolbar and inner iframe for the preview
        const textColor = (theme && theme.globals && theme.globals.palette && theme.globals.palette.text) ? theme.globals.palette.text : '#111';
        // append a small script to the inner srcdoc so it posts console messages to the parent (instance)
        const captureScript = `\n<script>(function(){function safeString(v){try{return typeof v==='object'?JSON.stringify(v):String(v)}catch(e){return String(v)} }function send(level,args){try{parent.postMessage({source:'preview-instance',level:level,args:args.map(safeString)},'*')}catch(e){}}['log','info','warn','error'].forEach(function(l){var orig=console[l];console[l]=function(){send(l,Array.prototype.slice.call(arguments));if(orig)orig.apply(console,arguments);};});window.addEventListener('error',function(ev){send('error',[ev.message+" @ "+ev.filename+":"+ev.lineno+":"+ev.colno]);});})();</script>`;
        const innerSrc = previewSrcDoc + captureScript;
        const decorated = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1" /><style>:root{--preview-text:${textColor};} body{color:var(--preview-text) !important;margin:0;background:#fff;} .__preview_header{position:fixed;left:0;right:0;top:0;background:#0f172a;color:#fff;padding:8px 12px;z-index:9999;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial;display:flex;align-items:center;justify-content:space-between} .__preview_toolbar{position:fixed;top:44px;right:8px;z-index:9999;background:rgba(255,255,255,0.95);padding:8px;border-radius:6px;border:1px solid #e6e9ee;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial;} .__preview_body{padding-top:44px;height:100vh;overflow:auto;} .__preview_iframe{width:100%;height:calc(100vh - 44px);border:0;}</style></head><body><div class="__preview_header"><div>Instancia de Preview</div><div><button id="__close_preview" style="margin-left:12px;padding:4px 8px;">Cerrar</button></div></div><div class="__preview_toolbar" role="toolbar"><label style="font-size:12px;margin-right:6px">UA</label><select id="__ua_select" style="font-size:12px;margin-right:6px"><option value="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36">Desktop UA</option><option value="Mozilla/5.0 (Linux; Android 10; Pixel 3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Mobile Safari/537.36">Mobile UA</option></select><label style="font-size:12px;margin-right:6px">DPR</label><select id="__dpr_select" style="font-size:12px;margin-right:6px"><option value="1">1</option><option value="1.5">1.5</option><option value="2">2</option><option value="3">3</option></select><label style="font-size:12px;margin-right:6px">Escala</label><input id="__scale" type="range" min="0.3" max="1.6" step="0.05" value="1" style="vertical-align:middle;margin-right:6px"/><button id="__apply" style="font-size:12px;padding:4px 8px;margin-right:4px">Aplicar</button><button id="__reset" style="font-size:12px;padding:4px 8px">Reset</button></div><div class="__preview_body"><iframe id="__inner_frame" class="__preview_iframe"></iframe></div><script>const frame=document.getElementById('__inner_frame');const innerSrc=${JSON.stringify(innerSrc)};frame.srcdoc=innerSrc;document.getElementById('__close_preview')?.addEventListener('click',()=>window.close());function overrideDPR(dpr){try{Object.defineProperty(window,'devicePixelRatio',{get:()=>dpr});}catch(e){} }function overrideUA(ua){try{Object.defineProperty(navigator,'userAgent',{get:()=>ua});}catch(e){} }function applySettings(){const dpr=Number(document.getElementById('__dpr_select').value);const ua=document.getElementById('__ua_select').value;const scale=Number(document.getElementById('__scale').value);overrideDPR(dpr);overrideUA(ua);frame.style.transform='scale('+scale+')';frame.style.transformOrigin='top left';}document.getElementById('__apply').addEventListener('click',applySettings);document.getElementById('__reset').addEventListener('click',()=>{document.getElementById('__dpr_select').value='1';document.getElementById('__ua_select').selectedIndex=0;document.getElementById('__scale').value='1';overrideDPR(1);try{overrideUA(navigator.userAgent)}catch(e){};frame.style.transform='scale(1)';});</script></body></html>`;
        w.document.write(decorated);
        w.document.close();
      }
    } catch (err) {
      console.error('openPreviewInstance failed', err);
    }
  }

  // Update preview window when srcDoc changes
  useEffect(() => {
    setPreviewLastUpdated(new Date());
    const w = previewWindowRef.current;
    if (previewAutoUpdate && w && !w.closed) {
      try {
        w.document.open();
        w.document.write(previewSrcDoc);
        w.document.close();
      } catch (err) {
        // ignore cross-origin or timing errors
      }
    }
  }, [previewSrcDoc, previewAutoUpdate]);

  // Listen for messages from the preview instance (logs)
  useEffect(() => {
    function onMsg(e: MessageEvent) {
      const d = e.data as any;
      if (!d || d.source !== 'preview-instance') return;
      const level = d.level || 'log';
      const args = Array.isArray(d.args) ? d.args : [d.args];
      const text = args.map((a: any) => String(a)).join(' ');
      setPreviewLogs((l) => [...l, { level, text, time: Date.now() }]);
    }

    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  function manualReloadPreviewInstance() {
    const w = previewWindowRef.current;
    if (w && !w.closed) {
      try {
        w.document.open();
        w.document.write(previewSrcDoc);
        w.document.close();
        setPreviewLastUpdated(new Date());
      } catch (err) {
        console.error('manualReload failed', err);
      }
    } else {
      // open if not present
      openPreviewInstance();
    }
  }

  // Cleanup: close preview window when component unmounts
  useEffect(() => {
    return () => {
      try { if (previewWindowRef.current && !previewWindowRef.current.closed) previewWindowRef.current.close(); } catch (e) {}
    };
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+B toggles left sidebar, Ctrl/Cmd+I toggles right sidebar
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName ?? '';
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (active && active.isContentEditable)) return;

      const key = (e.key || '').toLowerCase();
      if (key === 'b') {
        e.preventDefault();
        setShowLeftSidebar(s => !s);
      }
      if (key === 'i') {
        e.preventDefault();
        setShowRightSidebar(s => !s);
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="relative flex w-full flex-col h-screen gap-0 bg-white pt-14">
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center font-bold text-sm">N</div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Editor de Temas</p>
              <h1 className="text-base font-bold text-slate-950">Mi Tienda</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
              {/* Auto-save status indicator */}
              <div className="flex items-center gap-2 text-xs">
                {saveStatus === "saving" && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
                    <span className="text-slate-600">Guardando...</span>
                  </div>
                )}
                {saveStatus === "saved" && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                    <span className="text-green-600 font-medium">Guardado</span>
                  </div>
                )}
                {saveStatus === "error" && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <div className="h-2 w-2 rounded-full bg-red-500"></div>
                    <span className="text-red-600 font-medium" title={saveErrorMessage}>Error</span>
                  </div>
                )}
                {lastSaved && saveStatus === "idle" && (
                  <span className="text-slate-500 text-xs">
                    {lastSaved.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </div>
              <div className="h-6 w-px bg-slate-200"></div>
              <button type="button" className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition">
                ↶ Deshacer
              </button>
            <button type="button" className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition">
              ↷ Rehacer
            </button>
              <button
                type="button"
                title="Alternar panel izquierdo"
                onClick={() => setShowLeftSidebar(s => !s)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
              >
                {showLeftSidebar ? '◄' : '►'} Panel
              </button>
              <button
                type="button"
                title="Alternar panel derecho"
                onClick={() => setShowRightSidebar(s => !s)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
              >
                Panel {showRightSidebar ? '►' : '◄'}
              </button>
            <button type="button" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition shadow-sm hover:shadow-md">
              💾 Guardar
            </button>
            <div className="relative">
              <button type="button" onClick={() => setShowPreviewMenu(s => !s)} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition">📱 Preview</button>
              {showPreviewMenu && (
                <div className="absolute right-0 mt-2 w-56 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-lg z-50 p-3 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setShowLogs(s => !s); setShowPreviewMenu(false); }} title="Consola" className="p-1 rounded bg-slate-100 text-slate-800 hover:bg-slate-200">
                        <span className="text-sm">📟</span>
                      </button>
                      <button onClick={() => { setShowLogs(true); setShowPreviewMenu(false); }} title="Errores" className="p-1 rounded bg-rose-100 text-rose-700 hover:bg-rose-200">
                        <span className="text-sm">❗</span>
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-500">Logs: {previewLogs.length}</div>
                  </div>
                  <div className="space-y-1">
                    <button onClick={() => { setInstanceWidth(1366); setInstanceHeight(768); openPreviewInstance(); setShowPreviewMenu(false); }} className="w-full text-left px-2 py-2 hover:bg-slate-50 rounded text-slate-800">💻 Desktop (1366x768)</button>
                    <button onClick={() => { setInstanceWidth(1024); setInstanceHeight(768); openPreviewInstance(); setShowPreviewMenu(false); }} className="w-full text-left px-2 py-2 hover:bg-slate-50 rounded text-slate-800">� tablet (1024x768)</button>
                    <button onClick={() => { setInstanceWidth(390); setInstanceHeight(844); openPreviewInstance(); setShowPreviewMenu(false); }} className="w-full text-left px-2 py-2 hover:bg-slate-50 rounded text-slate-800">📱 Mobile (390x844)</button>
                    <button onClick={() => { setInstanceWidth(window.innerWidth - 100); setInstanceHeight(window.innerHeight - 200); openPreviewInstance(); setShowPreviewMenu(false); }} className="w-full text-left px-2 py-2 hover:bg-slate-50 rounded text-slate-800">🔁 Responsive (ventana)</button>
                    <a href="#" onClick={(e)=>{e.preventDefault(); openPreviewInstance(); setShowPreviewMenu(false);}} className="w-full block text-left px-2 py-2 hover:bg-slate-50 rounded text-blue-600">Ir a instancia</a>
                  </div>
                </div>
              )}
            </div>
            <button type="button" className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Publicar</button>
          </div>
          <a href="/dashboard" className="hidden md:inline-flex rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Volver
          </a>
        </header>

        {/* Console Panel (shows logs from preview instance) */}
        {showLogs && (
          <div className="fixed right-6 top-16 z-50 w-96 max-h-[60vh] overflow-auto rounded-lg border bg-white shadow-lg p-3 text-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">Consola Preview</div>
              <div className="flex items-center gap-2">
                <button onClick={() => setPreviewLogs([])} className="px-2 py-1 rounded border text-xs">Limpiar</button>
                <button onClick={() => setShowLogs(false)} className="px-2 py-1 rounded border text-xs">Cerrar</button>
              </div>
            </div>
            <div className="space-y-2">
              {previewLogs.length === 0 ? (
                <div className="text-slate-500">Sin mensajes aún.</div>
              ) : (
                previewLogs.slice().reverse().map((l, i) => (
                  <div key={i} className={`rounded p-2 ${l.level === 'error' ? 'bg-rose-50 border border-rose-100 text-rose-800' : 'bg-slate-50 border border-slate-100 text-slate-700'}`}>
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-[11px]">{l.level}</div>
                      <div className="text-[10px] text-slate-400">{new Date(l.time).toLocaleTimeString()}</div>
                    </div>
                    <div className="mt-1 text-[12px]">{l.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Context Menu */}
        {contextMenu.visible && (
          <div style={{ position: 'fixed', left: contextMenu.x, top: contextMenu.y, zIndex: 2000 }}>
            <div className="rounded-md border bg-white shadow p-2 text-xs">
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50" onClick={() => { setActiveTab('ajustes'); setShowPreviewMenu(false); closeContextMenu(); }}>Editar</button>
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50" onClick={() => { duplicateBlock(contextMenu.blockId!); closeContextMenu(); }}>Duplicar</button>
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50" onClick={() => { duplicateBlockWithOffset(contextMenu.blockId!, 20); closeContextMenu(); }}>Duplicar con offset</button>
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50" onClick={() => { exportBlock(contextMenu.blockId!); closeContextMenu(); }}>Exportar bloque</button>
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50" onClick={() => { convertHtmlToBlocks(contextMenu.blockId!); closeContextMenu(); }}>Convertir HTML → bloques</button>
              <button className="w-full text-left px-2 py-1 hover:bg-slate-50 text-rose-600" onClick={() => { removeBlock(contextMenu.blockId!); closeContextMenu(); }}>Eliminar</button>
              <div className="border-t mt-2 pt-2">
                <label className="flex items-center gap-2"><input type="checkbox" checked={resizableBlockId === contextMenu.blockId} onChange={(e)=> { setResizableBlockId(e.target.checked ? contextMenu.blockId! : null); closeContextMenu(); }} /> Redimensionable</label>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-0 border-b border-slate-200 bg-white px-8">
          <button
            type="button"
            onClick={() => setActiveTab("bloques")}
            className={`py-4 px-5 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
              activeTab === "bloques"
                ? "border-blue-600 text-blue-600 bg-blue-50/30"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>🧩</span> Componentes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ajustes")}
            className={`py-4 px-5 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
              activeTab === "ajustes"
                ? "border-blue-600 text-blue-600 bg-blue-50/30"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>⚙️</span> Ajustes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("coding")}
            className={`py-4 px-5 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
              activeTab === "coding"
                ? "border-blue-600 text-blue-600 bg-blue-50/30"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <span>{"</>"}</span> Código
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tienda")}
            className={`py-4 px-5 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
              activeTab === "tienda"
                ? "border-blue-600 text-blue-600 bg-blue-50/30"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>🛍️</span> Tienda
          </button>
        </div>

        {/* Main Content Grid - 3 columns */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Sidebar - Bloques o Ajustes Globales */}
          {activeTab === "bloques" && showLeftSidebar && (
            <aside className="w-96 border-r border-slate-200 bg-white flex flex-col overflow-hidden">
              <div className="border-b border-slate-200 px-8 py-5 bg-gradient-to-r from-blue-50 to-indigo-50">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">Biblioteca de Bloques</p>
                <p className="mt-1 text-sm text-slate-600">Arrastra y suelta bloques al lienzo</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Quick Presets Section */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <IconSpark className="h-4 w-4 text-blue-600" />
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-700">Presets Rápidos</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {presets.map((p) => (
                      <button
                        key={p.id}
                        title={p.description}
                        type="button"
                        onClick={() => setTheme(p.theme)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition shadow-sm"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100"></div>

                {/* Block Catalog Section */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-700 mb-4">Bloques Disponibles</p>
                  <div className="space-y-2">
                    {blockCatalog.map((block) => (
                      <DraggablePaletteItem
                        key={`${block.type}-${block.variant ?? 'default'}`}
                        type={block.type}
                        variant={block.variant}
                        label={block.label}
                        description={block.description}
                        themeGlobals={theme.globals}
                      />
                    ))}
                  </div>
                </div>

                {/* Tip at bottom */}
                <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4 text-xs text-slate-600 mt-6">
                  <p className="font-semibold text-slate-700 mb-1">💡 Consejo</p>
                  {activePaletteType ? (
                    <p>Arrastrando: <span className="font-bold text-blue-600">{activePaletteType}</span></p>
                  ) : (
                    <p>Arrastra cualquier bloque al lienzo. También puedes reordenarlos haciendo clic y arrastrando dentro del lienzo.</p>
                  )}
                </div>
              </div>
            </aside>
          )}

          {activeTab === "ajustes" && showLeftSidebar && (
            <aside className="w-80 border-r border-slate-200 bg-white overflow-y-auto flex flex-col">
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Ajustes Globales</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* COLORES */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">🎨 PALETA DE COLORES</p>
                  <div className="space-y-3">
                    <label className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-md border" style={{ backgroundColor: theme.globals.palette.primary }} />
                      <span className="text-xs text-slate-600 flex-1">Primario</span>
                      <input type="color" value={theme.globals.palette.primary} onChange={(e) => updateGlobalPalette('primary', e.target.value)} className="cursor-pointer" />
                    </label>
                    <label className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-md border" style={{ backgroundColor: theme.globals.palette.accent }} />
                      <span className="text-xs text-slate-600 flex-1">Acento</span>
                      <input type="color" value={theme.globals.palette.accent} onChange={(e) => updateGlobalPalette('accent', e.target.value)} className="cursor-pointer" />
                    </label>
                    <label className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-md border" style={{ backgroundColor: theme.globals.palette.muted }} />
                      <span className="text-xs text-slate-600 flex-1">Neutro</span>
                      <input type="color" value={theme.globals.palette.muted} onChange={(e) => updateGlobalPalette('muted', e.target.value)} className="cursor-pointer" />
                    </label>
                    <label className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-md border" style={{ backgroundColor: theme.globals.palette?.background || '#ffffff' }} />
                      <span className="text-xs text-slate-600 flex-1">Fondo</span>
                      <input type="color" value={theme.globals.palette?.background || '#ffffff'} onChange={(e) => updateGlobalPalette('background', e.target.value)} className="cursor-pointer" />
                    </label>
                    <label className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-md border" style={{ backgroundColor: theme.globals.palette?.text || '#000000' }} />
                      <span className="text-xs text-slate-600 flex-1">Texto</span>
                      <input type="color" value={theme.globals.palette?.text || '#000000'} onChange={(e) => updateGlobalPalette('text', e.target.value)} className="cursor-pointer" />
                    </label>
                  </div>
                </div>

                {/* TIPOGRAFÍA */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">📝 TIPOGRAFÍA</p>
                  <div className="space-y-2">
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Fuente Títulos</span>
                      <select value={theme.globals.typography.heading} onChange={(e) => updateGlobalTypography('heading', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none">
                        {fontOptions.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Fuente Body</span>
                      <select value={theme.globals.typography.body} onChange={(e) => updateGlobalTypography('body', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none">
                        {fontOptions.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Tamaño base (px)</span>
                      <input type="number" value={theme.globals.typography?.baseSize || 16} onChange={(e) => updateGlobalTypography('baseSize', e.target.value)} className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs" min="10" max="24" />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Alto de línea</span>
                      <input type="number" value={theme.globals.typography?.lineHeight || 1.5} onChange={(e) => updateGlobalTypography('lineHeight', e.target.value)} className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs" step="0.1" min="1" max="3" />
                    </label>
                  </div>
                </div>

                {/* ESPACIADO GLOBAL */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">📏 ESPACIADO GLOBAL</p>
                  <div className="space-y-3">
                    <div>
                      <label className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-600">Padding bloques</span>
                        <span className="text-xs font-semibold text-slate-700">{theme.globals?.padding?.blocks || 20}px</span>
                      </label>
                      <input type="range" min="0" max="60" value={theme.globals?.padding?.blocks || 20} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, padding: { ...t.globals?.padding, blocks: parseInt(e.target.value) } } }))} className="w-full" />
                    </div>
                    <div>
                      <label className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-600">Gap entre bloques</span>
                        <span className="text-xs font-semibold text-slate-700">{theme.globals?.spacing?.gap || 16}px</span>
                      </label>
                      <input type="range" min="0" max="60" value={theme.globals?.spacing?.gap || 16} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, spacing: { ...t.globals?.spacing, gap: parseInt(e.target.value) } } }))} className="w-full" />
                    </div>
                    <div>
                      <label className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-600">Radio de bordes</span>
                        <span className="text-xs font-semibold text-slate-700">{theme.globals.radius || '12'}px</span>
                      </label>
                      <input type="range" min="0" max="48" value={parseInt(theme.globals.radius || '12')} onChange={(e) => updateGlobalRadius(e.target.value)} className="w-full" />
                    </div>
                  </div>
                </div>

                {/* SOMBRAS GLOBALES */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">🌑 SOMBRAS</p>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={theme.globals?.shadow?.enabled || false} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, shadow: { ...t.globals?.shadow, enabled: e.target.checked } } }))} className="rounded" />
                      <span className="text-xs text-slate-600">Habilitar sombra global</span>
                    </label>
                    {theme.globals?.shadow?.enabled && (
                      <>
                        <label className="block">
                          <span className="text-xs text-slate-600 block mb-1">Blur (px)</span>
                          <input type="number" value={theme.globals?.shadow?.blur || 8} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, shadow: { ...t.globals?.shadow, blur: parseInt(e.target.value) } } }))} className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs" />
                        </label>
                        <label className="block">
                          <span className="text-xs text-slate-600 block mb-1">Color</span>
                          <input type="color" value={theme.globals?.shadow?.color || '#000000'} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, shadow: { ...t.globals?.shadow, color: e.target.value } } }))} className="w-full rounded-lg cursor-pointer" />
                        </label>
                        <label className="block">
                          <span className="text-xs text-slate-600 block mb-1">Opacidad</span>
                          <input type="range" min="0" max="100" value={(theme.globals?.shadow?.opacity || 20).toString()} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, shadow: { ...t.globals?.shadow, opacity: parseInt(e.target.value) } } }))} className="w-full" />
                        </label>
                      </>
                    )}
                  </div>
                </div>

                {/* ANIMACIONES GLOBALES */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">⚡ ANIMACIONES GLOBALES</p>
                  <div className="space-y-2">
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Duración por defecto (ms)</span>
                      <input type="number" value={theme.globals?.animation?.duration || 300} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, animation: { ...t.globals?.animation, duration: parseInt(e.target.value) } } }))} className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs" min="100" step="50" />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600 block mb-1">Función de timing</span>
                      <select value={theme.globals?.animation?.timing || 'ease-in-out'} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, animation: { ...t.globals?.animation, timing: e.target.value } } }))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                        <option value="linear">Linear</option>
                        <option value="ease">Ease</option>
                        <option value="ease-in">Ease In</option>
                        <option value="ease-out">Ease Out</option>
                        <option value="ease-in-out">Ease In Out</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* EFECTOS GLOBALES */}
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-3">✨ EFECTOS GLOBALES</p>
                  <div className="space-y-2">
                    <label className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Blur de fondo</span>
                      <input type="number" value={theme.globals?.effects?.backdropBlur || 0} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, effects: { ...t.globals?.effects, backdropBlur: parseInt(e.target.value) } } }))} className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs" min="0" max="50" />
                    </label>
                    <label className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Brillo global</span>
                      <input type="number" value={theme.globals?.effects?.brightness || 100} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, effects: { ...t.globals?.effects, brightness: parseInt(e.target.value) } } }))} className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs" min="50" max="150" />
                    </label>
                    <label className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Contraste global</span>
                      <input type="number" value={theme.globals?.effects?.contrast || 100} onChange={(e) => setTheme(t => ({ ...t, globals: { ...t.globals, effects: { ...t.globals?.effects, contrast: parseInt(e.target.value) } } }))} className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs" min="50" max="150" />
                    </label>
                  </div>
                </div>

                {/* Código personalizado movido a pestaña Coding */}

                {/* GUARDAR */}
                <div className="sticky bottom-0 bg-white border-t border-slate-200 pt-4">
                  <button type="button" onClick={() => { setTheme((t)=> ({...t})); }} className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition">Guardar Ajustes</button>
                </div>
              </div>
            </aside>
          )}

          {activeTab === "coding" && showLeftSidebar && (
            <aside className="w-96 border-r border-slate-200 bg-white overflow-y-auto flex flex-col">
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Coding</p>
                <p className="mt-1 text-sm font-semibold text-slate-950">HTML / CSS / JS</p>
              </div>

              <div className="flex-1 p-6 space-y-4">
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-700 mb-2">Pegado inteligente (Smart Paste)</p>
                  <textarea
                    placeholder="Pega aquí tu fragmento de HTML/CSS/JS y el sistema detectará el tipo..."
                    className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs font-mono h-28 resize-none"
                    onPaste={(e) => {
                      const pasted = e.clipboardData?.getData('text') || '';
                      if (pasted) {
                        e.preventDefault();
                        handleSmartPaste(pasted);
                      }
                    }}
                  />
                  <div className="mt-2 text-xs text-slate-500">Pega HTML/CSS/JS y se llenarán los editores correspondientes.</div>
                </div>

                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">HTML</p>
                  <input type="file" accept=".html" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (evt) => {
                        const content = evt.target?.result as string;
                        setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, html: content } } }));
                      };
                      reader.readAsText(file);
                    }
                  }} className="text-xs" />
                  <div className="mt-2">
                    <CodeMirror
                      value={theme.globals?.customCode?.html || ''}
                      height="200px"
                      theme={oneDark}
                      extensions={[htmlLang()]}
                      onChange={(value) => setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, html: value } } }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">CSS</p>
                  <input type="file" accept=".css" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (evt) => {
                        const content = evt.target?.result as string;
                        setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, css: content } } }));
                      };
                      reader.readAsText(file);
                    }
                  }} className="text-xs" />
                  <div className="mt-2">
                    <CodeMirror
                      value={theme.globals?.customCode?.css || ''}
                      height="200px"
                      theme={oneDark}
                      extensions={[cssLang()]}
                      onChange={(value) => setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, css: value } } }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">JavaScript</p>
                  <input type="file" accept=".js" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (evt) => {
                        const content = evt.target?.result as string;
                        setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, js: content } } }));
                      };
                      reader.readAsText(file);
                    }
                  }} className="text-xs" />
                  <div className="mt-2">
                    <CodeMirror
                      value={theme.globals?.customCode?.js || ''}
                      height="200px"
                      theme={oneDark}
                      extensions={[javascript()]}
                      onChange={(value) => setTheme(t => ({ ...t, globals: { ...t.globals, customCode: { ...t.globals?.customCode, js: value } } }))}
                    />
                  </div>
                </div>

                <div className="sticky bottom-0 bg-white border-t border-slate-200 pt-4 space-y-2">
                  <button type="button" onClick={() => { setTheme((t)=> ({...t})); }} className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition">Guardar Código</button>
                  <button type="button" onClick={() => {
                    // crear un bloque banner con el HTML actual
                    const html = theme.globals?.customCode?.html || '';
                    const newBlock = createBlock('banner');
                    // asignar customHtml y título corto
                    newBlock.settings = { ...newBlock.settings, customHtml: html, title: 'Bloque HTML personalizado' } as any;
                    setTheme(t => ({ ...t, blocks: [...t.blocks, newBlock] }));
                    setSelectedBlockId(newBlock.id);
                    setActiveTab('bloques');
                  }} className="w-full rounded-lg bg-green-600 hover:bg-green-700 px-4 py-2 text-sm font-semibold text-white transition">Aplicar al lienzo</button>
                </div>
                
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50 mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Vista previa (sandboxed)</p>
                      <span className="text-[10px] text-slate-500">Scripts permitidos pero aislados</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setPreviewAutoUpdate(a => !a)} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50">{previewAutoUpdate ? 'Pausar auto-update' : 'Reanudar auto-update'}</button>
                      <button type="button" onClick={() => manualReloadPreviewInstance()} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50">Recargar instancia</button>
                      <button type="button" onClick={() => openPreviewInstance()} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50">Abrir instancia de preview</button>
                      <button type="button" onClick={() => {
                        try { navigator.clipboard.writeText(previewSrcDoc); } catch (e) { /* ignore */ }
                      }} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50">Copiar HTML</button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-slate-600">Altura preview:</label>
                      <input type="range" min={120} max={800} value={iframeHeight} onChange={(e) => setIframeHeight(Number(e.target.value))} className="w-full" />
                      <div className="text-xs text-slate-600 w-12 text-right">{iframeHeight}px</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-600">Instancia ancho</label>
                      <input type="number" value={instanceWidth} onChange={(e) => setInstanceWidth(Number(e.target.value) || 0)} className="w-20 rounded border px-2 py-1 text-xs" />
                      <label className="text-xs text-slate-600">alto</label>
                      <input type="number" value={instanceHeight} onChange={(e) => setInstanceHeight(Number(e.target.value) || 0)} className="w-20 rounded border px-2 py-1 text-xs" />
                      <button type="button" onClick={() => openPreviewInstance()} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50">Aplicar tamaño y abrir</button>
                    </div>

                    <div className="text-xs text-slate-500">Última actualización: {previewLastUpdated ? previewLastUpdated.toLocaleTimeString('es-ES') : '—'}</div>

                    <div>
                      <iframe
                        title="preview"
                        sandbox="allow-scripts"
                        srcDoc={previewSrcDoc}
                        style={{ width: '100%', height: `${iframeHeight}px` }}
                        className="border rounded-md"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          )}

          {activeTab === "tienda" && showLeftSidebar && (
            <aside className="w-96 border-r border-slate-200 bg-white overflow-y-auto flex flex-col">
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Marketplace</p>
                <p className="mt-1 text-sm font-semibold text-slate-950">Plantillas Compartidas</p>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {/* Banner informativo */}
                <div className="rounded-lg border border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50 p-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-shrink-0 pt-0.5">
                      <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-indigo-900">Plantillas Listas</p>
                      <p className="mt-0.5 text-xs text-indigo-700">Explora templates que otros usuarios compartieron</p>
                    </div>
                  </div>
                </div>

                {/* Grid de templates */}
                <div className="space-y-2">
                  {templates.filter((t) => t.is_public).length > 0 ? (
                    templates.filter((t) => t.is_public).map((template: TemplateItem) => (
                      <div key={template.id} className="rounded-lg border border-slate-200 bg-white hover:shadow-md transition overflow-hidden">
                        {/* Thumbnail */}
                        {template.thumbnail_url && (
                          <div className="h-24 w-full overflow-hidden bg-slate-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={template.thumbnail_url} alt={template.name} className="h-full w-full object-cover hover:scale-105 transition" />
                          </div>
                        )}
                        
                        {/* Content */}
                        <div className="p-3">
                          <h4 className="font-semibold text-sm text-slate-900">{template.name}</h4>
                          <p className="mt-1 text-xs text-slate-600 line-clamp-2">{template.description}</p>
                          
                          <div className="mt-3 flex items-center gap-2">
                            {template.category && (
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {template.category}
                              </span>
                            )}
                          </div>

                          {/* Botón usar template */}
                          <a
                            href={`/dashboard/builder?applyTemplate=${template.id}`}
                            className="mt-3 block w-full text-center rounded-md bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-xs font-semibold text-white transition"
                          >
                            Usar Esta Plantilla
                          </a>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
                      <p className="text-xs text-slate-600">No hay plantillas disponibles aún.</p>
                    </div>
                  )}
                </div>

                {/* Link a galería completa */}
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <a
                    href="/dashboard/marketplace"
                    className="flex items-center justify-center gap-2 w-full rounded-lg bg-slate-100 hover:bg-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Ver Marketplace Completo
                  </a>
                </div>
              </div>
            </aside>
          )}

          {/* Center Section - Canvas */}
          <section className="flex-1 flex flex-col border-r border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden">
            <div className="border-b border-slate-200 bg-white px-8 py-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Lienzo / Vista Previa</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{theme.blocks.length} bloque{theme.blocks.length !== 1 ? 's' : ''}</p>
                </div>
                <div className="text-xs text-slate-500 bg-slate-100 px-3 py-2 rounded-lg">v{theme.version || '1.0'}</div>
              </div>
            </div>
            <form action={saveThemeAction} className="flex-1 flex flex-col overflow-auto">
              <input type="hidden" name="themeJson" value={themeJson} />
              <div className="flex-1 overflow-auto p-8">
                <CanvasDropZone>
                  <div className="max-h-full flex justify-center">
                    <SortableContext items={theme.blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
                      <div className="w-[980px] max-w-full grid gap-4 auto-rows-max">
                        {theme.blocks.length > 0 ? (
                          theme.blocks.map((block) => (
                            <SortableBlockCard
                              key={block.id}
                              block={block}
                              isSelected={block.id === selectedBlockId || selectedIds.includes(block.id)}
                              onRemove={removeBlock}
                              onSelect={handleSelect}
                              onUpdate={updateBlockSettings}
                              onContextMenu={handleContextMenu}
                              onDuplicate={duplicateBlock}
                              onToggleResizable={setResizableBlockId as any}
                              resizable={resizableBlockId === block.id}
                              dark={true}
                              blockStyles={getBlockStyles(block)}
                            />
                          ))
                        ) : (
                          <div className="mx-auto w-full rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center max-w-[760px]">
                            <svg className="h-16 w-16 mx-auto mb-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-sm font-semibold text-slate-900">El lienzo está vacío</p>
                            <p className="mt-1 text-xs text-slate-600">Arrastra bloques desde la izquierda para comenzar a construir</p>
                          </div>
                        )}
                      </div>
                    </SortableContext>
                  </div>
                </CanvasDropZone>
              </div>
            </form>
          </section>

          {/* Right Sidebar - Inspector */}
          {showRightSidebar && (
            <aside className="w-96 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
            {/* Inspector Header */}
            <div className="border-b border-slate-200 px-8 py-5 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Inspector</p>
                  {selectedBlock && (
                    <h3 className="mt-1 text-sm font-semibold text-slate-950">{selectedBlock.settings.title || "Bloque"}</h3>
                  )}
                </div>
                {selectedBlock && (
                  <div className="text-right">
                    <button type="button" onClick={openSelectedInCoding} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Editar en Coding</button>
                  </div>
                )}
              </div>
            </div>

            {/* Inspector Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {selectedBlock ? (
                <div className="space-y-4">
                  {/* Block Header with Type Badge */}
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Tipo de Bloque</p>
                        <p className="mt-1 text-sm font-semibold text-slate-950 capitalize">{selectedBlock.type}</p>
                      </div>
                      <div className="inline-flex rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold text-accent-700">{selectedBlock.id.slice(0, 8)}</div>
                    </div>
                  </div>

                  {/* Main Content Section */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Contenido</p>
                    <div className="space-y-3">
                      {getBlockFieldDefinitions(selectedBlock.type).map((field) => (
                        <label key={field.key} className="block space-y-1">
                          <span className="text-xs font-semibold text-slate-700">{field.label}</span>
                          {field.type === "textarea" ? (
                            // WYSIWYG editor for textarea fields
                            <div>
                              <RichEditor value={selectedBlock.settings[field.key] ?? ''} onChange={(val) => updateSelectedBlockSetting(field.key, val)} />
                            </div>
                          ) : field.type === "select" ? (
                            <select
                              value={selectedBlock.settings[field.key] ?? (field.options ? field.options[0] : "")}
                              onChange={(event) => updateSelectedBlockSetting(field.key, event.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                            >
                              {field.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                          </select>
                        ) : field.type === "boolean" ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedBlock.settings[field.key] === "true"}
                              onChange={(e) => updateSelectedBlockSetting(field.key, e.target.checked ? "true" : "false")}
                            />
                            <span className="text-xs text-slate-600">{selectedBlock.settings[field.key] === "true" ? "Sí" : "No"}</span>
                          </div>
                        ) : (
                          <input
                            value={selectedBlock.settings[field.key] ?? ""}
                            onChange={(event) => updateSelectedBlockSetting(field.key, event.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none transition focus:ring-2 focus:ring-accent-500 focus:border-transparent"
                            placeholder={`Ingresa ${field.label.toLowerCase()}...`}
                          />
                        )}
                      </label>
                    ))}
                  </div>
                  </div>

                  {/* Typography Section */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Tipografía</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Tamaño de fuente (px)</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.fontSize ?? "16"}
                          onChange={(e) => updateSelectedBlockSetting("fontSize", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="8"
                          max="72"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Peso de fuente</span>
                        <select
                          value={selectedBlock.settings.fontWeight ?? "400"}
                          onChange={(e) => updateSelectedBlockSetting("fontWeight", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="300">Ligero</option>
                          <option value="400">Normal</option>
                          <option value="600">Semibold</option>
                          <option value="700">Bold</option>
                          <option value="800">Extrabold</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Alineación</span>
                        <div className="flex gap-2 mt-1">
                          {["left", "center", "right"].map((align) => (
                            <button
                              key={align}
                              type="button"
                              onClick={() => updateSelectedBlockSetting("textAlign", align)}
                              className={`flex-1 rounded-lg border p-2 text-xs font-semibold transition ${
                                selectedBlock.settings.textAlign === align
                                  ? "border-accent-500 bg-accent-50 text-accent-700"
                                  : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                              }`}
                            >
                              {align === "left" ? "⬅" : align === "center" ? "↔" : "➡"}
                            </button>
                          ))}
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Alto de línea</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.lineHeight ?? "1.5"}
                          onChange={(e) => updateSelectedBlockSetting("lineHeight", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="1"
                          max="3"
                          step="0.1"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Color & Background Section */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Colores</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Color de texto</span>
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-lg border-2" style={{ borderColor: selectedBlock.settings.textColor ?? "#111" }} />
                          <input
                            type="color"
                            value={selectedBlock.settings.textColor ?? "#111111"}
                            onChange={(e) => updateSelectedBlockSetting("textColor", e.target.value)}
                            className="flex-1"
                          />
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Fondo</span>
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-lg border-2" style={{ borderColor: selectedBlock.settings.bgColor ?? "#fff", backgroundColor: selectedBlock.settings.bgColor ?? "#fff" }} />
                          <input
                            type="color"
                            value={selectedBlock.settings.bgColor ?? "#ffffff"}
                            onChange={(e) => updateSelectedBlockSetting("bgColor", e.target.value)}
                            className="flex-1"
                          />
                        </div>
                      </label>
                      <label className="flex items-center gap-2 space-y-1">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.showBorder === "true"}
                          onChange={(e) => updateSelectedBlockSetting("showBorder", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Mostrar borde</span>
                      </label>
                    </div>
                  </div>

                  {/* Spacing Section */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Espaciado</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Padding (px)</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.padding ?? "16"}
                          onChange={(e) => updateSelectedBlockSetting("padding", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="0"
                          max="64"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Margen inferior (px)</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.marginBottom ?? "24"}
                          onChange={(e) => updateSelectedBlockSetting("marginBottom", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="0"
                          max="64"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Border Settings */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Borde</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Ancho (px)</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.borderWidth ?? "1"}
                          onChange={(e) => updateSelectedBlockSetting("borderWidth", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="0"
                          max="10"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Estilo</span>
                        <select
                          value={selectedBlock.settings.borderStyle ?? "solid"}
                          onChange={(e) => updateSelectedBlockSetting("borderStyle", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="solid">Sólido</option>
                          <option value="dashed">Punteado</option>
                          <option value="dotted">Punto</option>
                          <option value="double">Doble</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Color del borde</span>
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded border-2" style={{ borderColor: selectedBlock.settings.borderColor ?? "#ccc" }} />
                          <input
                            type="color"
                            value={selectedBlock.settings.borderColor ?? "#cccccc"}
                            onChange={(e) => updateSelectedBlockSetting("borderColor", e.target.value)}
                            className="flex-1"
                          />
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Radio de esquinas (px)</span>
                        <input
                          type="number"
                          value={selectedBlock.settings.borderRadius ?? "12"}
                          onChange={(e) => updateSelectedBlockSetting("borderRadius", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                          min="0"
                          max="48"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Opacidad</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={selectedBlock.settings.opacity ?? "100"}
                          onChange={(e) => updateSelectedBlockSetting("opacity", e.target.value)}
                          className="w-full"
                        />
                        <div className="text-right text-xs text-slate-600">{selectedBlock.settings.opacity ?? "100"}%</div>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.visible === "true"}
                          onChange={(e) => updateSelectedBlockSetting("visible", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Visible</span>
                      </label>
                    </div>
                  </div>

                  {/* Shadow Settings */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Sombra</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Tipo de sombra</span>
                        <select
                          value={selectedBlock.settings.shadowType ?? "none"}
                          onChange={(e) => updateSelectedBlockSetting("shadowType", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="none">Ninguna</option>
                          <option value="sm">Pequeña</option>
                          <option value="md">Mediana</option>
                          <option value="lg">Grande</option>
                          <option value="xl">Extra grande</option>
                          <option value="custom">Personalizada</option>
                        </select>
                      </label>
                      {selectedBlock.settings.shadowType === "custom" && (
                        <>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Desplazamiento X (px)</span>
                            <input type="number" value={selectedBlock.settings.shadowX ?? "0"} onChange={(e) => updateSelectedBlockSetting("shadowX", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Desplazamiento Y (px)</span>
                            <input type="number" value={selectedBlock.settings.shadowY ?? "4"} onChange={(e) => updateSelectedBlockSetting("shadowY", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Desenfoque (px)</span>
                            <input type="number" value={selectedBlock.settings.shadowBlur ?? "8"} onChange={(e) => updateSelectedBlockSetting("shadowBlur", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" />
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Transform Settings */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Transformación</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Escala</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0.5" max="2" step="0.1" value={selectedBlock.settings.scale ?? "1"} onChange={(e) => updateSelectedBlockSetting("scale", e.target.value)} className="flex-1" />
                          <span className="text-xs font-semibold text-slate-600 w-8">{(selectedBlock.settings.scale ?? "1")}x</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Rotación (deg)</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="-360" max="360" value={selectedBlock.settings.rotate ?? "0"} onChange={(e) => updateSelectedBlockSetting("rotate", e.target.value)} className="flex-1" />
                          <span className="text-xs font-semibold text-slate-600 w-8">{selectedBlock.settings.rotate ?? "0"}°</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Sesgo X</span>
                        <input type="range" min="-45" max="45" value={selectedBlock.settings.skewX ?? "0"} onChange={(e) => updateSelectedBlockSetting("skewX", e.target.value)} className="w-full" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Traslación Y (px)</span>
                        <input type="range" min="-50" max="50" value={selectedBlock.settings.translateY ?? "0"} onChange={(e) => updateSelectedBlockSetting("translateY", e.target.value)} className="w-full" />
                      </label>
                    </div>
                  </div>

                  {/* Filters & Effects */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Efectos Visuales</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Desenfoque</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="20" value={selectedBlock.settings.blur ?? "0"} onChange={(e) => updateSelectedBlockSetting("blur", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-8">{selectedBlock.settings.blur ?? "0"}px</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Brillo</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="50" max="150" value={selectedBlock.settings.brightness ?? "100"} onChange={(e) => updateSelectedBlockSetting("brightness", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.brightness ?? "100"}%</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Contraste</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="50" max="200" value={selectedBlock.settings.contrast ?? "100"} onChange={(e) => updateSelectedBlockSetting("contrast", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.contrast ?? "100"}%</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Saturación</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="200" value={selectedBlock.settings.saturate ?? "100"} onChange={(e) => updateSelectedBlockSetting("saturate", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.saturate ?? "100"}%</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Matiz (hue-rotate deg)</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="360" value={selectedBlock.settings.hueRotate ?? "0"} onChange={(e) => updateSelectedBlockSetting("hueRotate", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-8">{selectedBlock.settings.hueRotate ?? "0"}°</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Animations & Transitions */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Animación</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Tipo de animación</span>
                        <select
                          value={selectedBlock.settings.animationType ?? "none"}
                          onChange={(e) => updateSelectedBlockSetting("animationType", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="none">Ninguna</option>
                          <option value="fadeIn">Fade In</option>
                          <option value="slideIn">Slide In</option>
                          <option value="bounce">Bounce</option>
                          <option value="pulse">Pulse</option>
                          <option value="spin">Spin</option>
                          <option value="flip">Flip</option>
                        </select>
                      </label>
                      {selectedBlock.settings.animationType !== "none" && (
                        <>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Duración (ms)</span>
                            <input type="number" value={selectedBlock.settings.animationDuration ?? "300"} onChange={(e) => updateSelectedBlockSetting("animationDuration", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="100" max="3000" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Delay (ms)</span>
                            <input type="number" value={selectedBlock.settings.animationDelay ?? "0"} onChange={(e) => updateSelectedBlockSetting("animationDelay", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="0" max="2000" />
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Hover Effects */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Efecto al Pasar</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Escala al hover</span>
                        <input type="range" min="1" max="1.5" step="0.05" value={selectedBlock.settings.hoverScale ?? "1"} onChange={(e) => updateSelectedBlockSetting("hoverScale", e.target.value)} className="w-full" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Cambio de opacidad (%)</span>
                        <input type="range" min="50" max="100" value={selectedBlock.settings.hoverOpacity ?? "100"} onChange={(e) => updateSelectedBlockSetting("hoverOpacity", e.target.value)} className="w-full" />
                      </label>
                      <label className="flex items-center gap-2 space-y-1">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.hoverShadow === "true"}
                          onChange={(e) => updateSelectedBlockSetting("hoverShadow", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Aumentar sombra al hover</span>
                      </label>
                    </div>
                  </div>

                  {/* Advanced Display */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Display Avanzado</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Display</span>
                        <select
                          value={selectedBlock.settings.display ?? "block"}
                          onChange={(e) => updateSelectedBlockSetting("display", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="block">Block</option>
                          <option value="inline-block">Inline Block</option>
                          <option value="flex">Flex</option>
                          <option value="grid">Grid</option>
                          <option value="inline">Inline</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Z-Index</span>
                        <input type="number" value={selectedBlock.settings.zIndex ?? "0"} onChange={(e) => updateSelectedBlockSetting("zIndex", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="-1000" max="1000" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Position</span>
                        <select
                          value={selectedBlock.settings.position ?? "relative"}
                          onChange={(e) => updateSelectedBlockSetting("position", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="relative">Relativa</option>
                          <option value="absolute">Absoluta</option>
                          <option value="fixed">Fija</option>
                          <option value="sticky">Sticky</option>
                        </select>
                      </label>
                    </div>
                  </div>

                  {/* Text Effects */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Efectos de Texto</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Decoración</span>
                        <select
                          value={selectedBlock.settings.textDecoration ?? "none"}
                          onChange={(e) => updateSelectedBlockSetting("textDecoration", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="none">Ninguna</option>
                          <option value="underline">Subrayado</option>
                          <option value="overline">Línea arriba</option>
                          <option value="line-through">Tachado</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.textShadow === "true"}
                          onChange={(e) => updateSelectedBlockSetting("textShadow", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Sombra de texto</span>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Espaciado de letra (px)</span>
                        <input type="range" min="-2" max="10" step="0.1" value={selectedBlock.settings.letterSpacing ?? "0"} onChange={(e) => updateSelectedBlockSetting("letterSpacing", e.target.value)} className="w-full" />
                      </label>
                    </div>
                  </div>

                  {/* Gradient & Backdrop */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Gradientes</p>
                    <div className="space-y-3">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.useGradient === "true"}
                          onChange={(e) => updateSelectedBlockSetting("useGradient", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Usar gradiente</span>
                      </label>
                      {selectedBlock.settings.useGradient === "true" && (
                        <>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Dirección</span>
                            <select
                              value={selectedBlock.settings.gradientDirection ?? "to right"}
                              onChange={(e) => updateSelectedBlockSetting("gradientDirection", e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                            >
                              <option value="to right">De izq a der</option>
                              <option value="to bottom">De arriba a abajo</option>
                              <option value="135deg">Diagonal</option>
                              <option value="to bottom right">Esquina inferior</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Color 1</span>
                            <input type="color" value={selectedBlock.settings.gradientColor1 ?? "#000000"} onChange={(e) => updateSelectedBlockSetting("gradientColor1", e.target.value)} className="w-full" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Color 2</span>
                            <input type="color" value={selectedBlock.settings.gradientColor2 ?? "#ffffff"} onChange={(e) => updateSelectedBlockSetting("gradientColor2", e.target.value)} className="w-full" />
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Backdrop Filter */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Efecto Fondo</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Desenfoque de fondo (px)</span>
                        <input type="range" min="0" max="20" value={selectedBlock.settings.backdropBlur ?? "0"} onChange={(e) => updateSelectedBlockSetting("backdropBlur", e.target.value)} className="w-full" />
                      </label>
                    </div>
                  </div>

                  {/* Specific Filters */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Filtros Específicos</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Sepia</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="100" value={selectedBlock.settings.sepia ?? "0"} onChange={(e) => updateSelectedBlockSetting("sepia", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.sepia ?? "0"}%</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Invertir colores</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="100" value={selectedBlock.settings.invert ?? "0"} onChange={(e) => updateSelectedBlockSetting("invert", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.invert ?? "0"}%</span>
                        </div>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Escala de grises</span>
                        <div className="flex items-center gap-2">
                          <input type="range" min="0" max="100" value={selectedBlock.settings.grayscale ?? "0"} onChange={(e) => updateSelectedBlockSetting("grayscale", e.target.value)} className="flex-1" />
                          <span className="text-xs text-slate-600 w-10">{selectedBlock.settings.grayscale ?? "0"}%</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Transitions */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Transiciones</p>
                    <div className="space-y-3">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedBlock.settings.enableTransition === "true"}
                          onChange={(e) => updateSelectedBlockSetting("enableTransition", e.target.checked ? "true" : "false")}
                        />
                        <span className="text-xs font-semibold text-slate-700">Habilitar transiciones</span>
                      </label>
                      {selectedBlock.settings.enableTransition === "true" && (
                        <>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Duración (ms)</span>
                            <input type="number" value={selectedBlock.settings.transitionDuration ?? "300"} onChange={(e) => updateSelectedBlockSetting("transitionDuration", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="0" max="5000" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Función de timing</span>
                            <select
                              value={selectedBlock.settings.transitionTiming ?? "ease"}
                              onChange={(e) => updateSelectedBlockSetting("transitionTiming", e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                            >
                              <option value="ease">Ease</option>
                              <option value="ease-in">Ease In</option>
                              <option value="ease-out">Ease Out</option>
                              <option value="ease-in-out">Ease In Out</option>
                              <option value="linear">Linear</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Propiedades a transicionar</span>
                            <div className="space-y-2 mt-1">
                              {["all", "transform", "opacity", "color", "background"].map((prop) => (
                                <label key={prop} className="flex items-center gap-2 text-xs">
                                  <input
                                    type="checkbox"
                                    checked={(selectedBlock.settings.transitionProperties ?? "all").includes(prop)}
                                    onChange={(e) => {
                                      const current = (selectedBlock.settings.transitionProperties ?? "all").split(",").map(p => p.trim());
                                      if (e.target.checked) {
                                        updateSelectedBlockSetting("transitionProperties", [...current, prop].join(","));
                                      } else {
                                        updateSelectedBlockSetting("transitionProperties", current.filter(p => p !== prop).join(","));
                                      }
                                    }}
                                  />
                                  <span>{prop}</span>
                                </label>
                              ))}
                            </div>
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Clip Path */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Clip Path</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Forma</span>
                        <select
                          value={selectedBlock.settings.clipPath ?? "none"}
                          onChange={(e) => updateSelectedBlockSetting("clipPath", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="none">Ninguna</option>
                          <option value="circle">Círculo</option>
                          <option value="ellipse">Elipse</option>
                          <option value="polygon-triangle">Triángulo</option>
                          <option value="polygon-hexagon">Hexágono</option>
                          <option value="polygon-star">Estrella</option>
                          <option value="inset">Recorte interior</option>
                        </select>
                      </label>
                    </div>
                  </div>

                  {/* Flex Properties */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Propiedades Flex</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Dirección (flex-direction)</span>
                        <select
                          value={selectedBlock.settings.flexDirection ?? "row"}
                          onChange={(e) => updateSelectedBlockSetting("flexDirection", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="row">Fila</option>
                          <option value="column">Columna</option>
                          <option value="row-reverse">Fila inversa</option>
                          <option value="column-reverse">Columna inversa</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Alineación (justify-content)</span>
                        <select
                          value={selectedBlock.settings.justifyContent ?? "flex-start"}
                          onChange={(e) => updateSelectedBlockSetting("justifyContent", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="flex-start">Inicio</option>
                          <option value="center">Centro</option>
                          <option value="flex-end">Final</option>
                          <option value="space-between">Espacio entre</option>
                          <option value="space-around">Espacio alrededor</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Alineación vertical (align-items)</span>
                        <select
                          value={selectedBlock.settings.alignItems ?? "stretch"}
                          onChange={(e) => updateSelectedBlockSetting("alignItems", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="stretch">Estirar</option>
                          <option value="flex-start">Inicio</option>
                          <option value="center">Centro</option>
                          <option value="flex-end">Final</option>
                          <option value="baseline">Línea base</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Envolver (flex-wrap)</span>
                        <select
                          value={selectedBlock.settings.flexWrap ?? "nowrap"}
                          onChange={(e) => updateSelectedBlockSetting("flexWrap", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        >
                          <option value="nowrap">No envolver</option>
                          <option value="wrap">Envolver</option>
                          <option value="wrap-reverse">Envolver inverso</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Brecha (gap en px)</span>
                        <input type="number" value={selectedBlock.settings.gap ?? "0"} onChange={(e) => updateSelectedBlockSetting("gap", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="0" max="64" />
                      </label>
                    </div>
                  </div>

                  {/* Grid Properties */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Propiedades Grid</p>
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Columnas (grid-template-columns)</span>
                        <input
                          type="text"
                          value={selectedBlock.settings.gridTemplateColumns ?? "1fr 1fr"}
                          onChange={(e) => updateSelectedBlockSetting("gridTemplateColumns", e.target.value)}
                          placeholder="1fr 1fr 1fr"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Filas (grid-template-rows)</span>
                        <input
                          type="text"
                          value={selectedBlock.settings.gridTemplateRows ?? "auto"}
                          onChange={(e) => updateSelectedBlockSetting("gridTemplateRows", e.target.value)}
                          placeholder="auto"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">Brecha (gap en px)</span>
                        <input type="number" value={selectedBlock.settings.gridGap ?? "0"} onChange={(e) => updateSelectedBlockSetting("gridGap", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="0" max="64" />
                      </label>
                    </div>
                  </div>

                  {/* Responsive Media Queries */}
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Media Queries (Responsive)</p>
                    <div className="space-y-3">
                      <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
                        <p className="text-xs text-blue-700 font-semibold mb-2">Configuración para dispositivos pequeños (ancho menor a 640px)</p>
                        <div className="space-y-2">
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Tamaño de fuente móvil (px)</span>
                            <input type="number" value={selectedBlock.settings.mobilefontSize ?? "14"} onChange={(e) => updateSelectedBlockSetting("mobilefontSize", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="8" max="32" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Padding móvil (px)</span>
                            <input type="number" value={selectedBlock.settings.mobilePadding ?? "8"} onChange={(e) => updateSelectedBlockSetting("mobilePadding", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="0" max="32" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Display móvil</span>
                            <select
                              value={selectedBlock.settings.mobileDisplay ?? "block"}
                              onChange={(e) => updateSelectedBlockSetting("mobileDisplay", e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                            >
                              <option value="block">Block</option>
                              <option value="none">Oculto</option>
                              <option value="flex">Flex</option>
                              <option value="grid">Grid</option>
                            </select>
                          </label>
                        </div>
                      </div>

                      <div className="rounded-lg bg-purple-50 border border-purple-200 p-3">
                        <p className="text-xs text-purple-700 font-semibold mb-2">Configuración para tabletas (640px - 1024px)</p>
                        <div className="space-y-2">
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Tamaño de fuente tablet (px)</span>
                            <input type="number" value={selectedBlock.settings.tabletFontSize ?? "16"} onChange={(e) => updateSelectedBlockSetting("tabletFontSize", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="8" max="32" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Columnas en tablet</span>
                            <input type="number" value={selectedBlock.settings.tabletColumns ?? "2"} onChange={(e) => updateSelectedBlockSetting("tabletColumns", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="1" max="6" />
                          </label>
                        </div>
                      </div>

                      <div className="rounded-lg bg-green-50 border border-green-200 p-3">
                        <p className="text-xs text-green-700 font-semibold mb-2">Configuración para desktop (ancho mayor a 1024px)</p>
                        <div className="space-y-2">
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Tamaño de fuente desktop (px)</span>
                            <input type="number" value={selectedBlock.settings.desktopFontSize ?? "18"} onChange={(e) => updateSelectedBlockSetting("desktopFontSize", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="8" max="48" />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">Columnas en desktop</span>
                            <input type="number" value={selectedBlock.settings.desktopColumns ?? "4"} onChange={(e) => updateSelectedBlockSetting("desktopColumns", e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs" min="1" max="12" />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => removeBlock(selectedBlock.id)}
                    className="w-full mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
                  >
                    Eliminar Bloque
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-600">
                  Selecciona un bloque para ver y editar sus propiedades.
                </div>
              )}
            </div>

            {/* Theme Settings Section */}
            <div className="border-t border-slate-200 bg-slate-50 p-6 max-h-[40%] overflow-y-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Ajustes de Tema</p>
              
              <div className="space-y-3">
                {/* Color Squares */}
                <div className="flex items-center gap-2">
                  <div
                    className="h-6 w-6 rounded-md border border-slate-300 cursor-pointer"
                    style={{ backgroundColor: theme.globals.palette.primary }}
                    onClick={() => document.getElementById('color-primary')?.click()}
                  />
                  <input
                    id="color-primary"
                    type="color"
                    value={theme.globals.palette.primary}
                    onChange={(event) => updateGlobalPalette("primary", event.target.value)}
                    className="hidden"
                  />
                  <span className="text-xs text-slate-600">Primario</span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="h-6 w-6 rounded-md border border-slate-300 cursor-pointer"
                    style={{ backgroundColor: theme.globals.palette.accent }}
                    onClick={() => document.getElementById('color-accent')?.click()}
                  />
                  <input
                    id="color-accent"
                    type="color"
                    value={theme.globals.palette.accent}
                    onChange={(event) => updateGlobalPalette("accent", event.target.value)}
                    className="hidden"
                  />
                  <span className="text-xs text-slate-600">Acento</span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="h-6 w-6 rounded-md border border-slate-300 cursor-pointer"
                    style={{ backgroundColor: theme.globals.palette.muted }}
                    onClick={() => document.getElementById('color-muted')?.click()}
                  />
                  <input
                    id="color-muted"
                    type="color"
                    value={theme.globals.palette.muted}
                    onChange={(event) => updateGlobalPalette("muted", event.target.value)}
                    className="hidden"
                  />
                  <span className="text-xs text-slate-600">Neutro</span>
                </div>
              </div>

              {/* Typography */}
              <div className="mt-4 pt-4 border-t border-slate-300 space-y-3">
                <p className="text-xs font-semibold text-slate-600">Tipografía</p>
                
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Títulos</span>
                  <select value={theme.globals.typography.heading} onChange={(event) => updateGlobalTypography("heading", event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none">
                    {fontOptions.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Body</span>
                  <select value={theme.globals.typography.body} onChange={(event) => updateGlobalTypography("body", event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none">
                    {fontOptions.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            </aside>
          )}
        </div>
      </div>

      
    </DndContext>
  );
}
