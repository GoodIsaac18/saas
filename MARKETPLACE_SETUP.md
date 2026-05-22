# 🚀 Setup del Marketplace - Guía Completa

## 📋 Paso 1: Crear las Tablas en Supabase

Copia y pega todo este SQL en el editor SQL de Supabase:

```sql
-- Tabla para templates compartidas en el marketplace
create table if not exists public.marketplace_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  category text,
  thumbnail_url text,
  theme_json jsonb not null,
  tags jsonb not null default '[]'::jsonb,
  downloads_count integer not null default 0,
  rating_average numeric(2,1) not null default 0,
  rating_count integer not null default 0,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tabla para ratings de templates
create table if not exists public.template_ratings (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.marketplace_templates(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (template_id, user_id)
);

-- Tabla para registrar descargas/usos de templates
create table if not exists public.template_downloads (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.marketplace_templates(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Índices para búsqueda y filtrado
create index if not exists idx_marketplace_templates_public on public.marketplace_templates(is_public);
create index if not exists idx_marketplace_templates_category on public.marketplace_templates(category);
create index if not exists idx_marketplace_templates_created on public.marketplace_templates(created_at desc);
create index if not exists idx_template_ratings_template_id on public.template_ratings(template_id);
create index if not exists idx_template_downloads_template_id on public.template_downloads(template_id);

-- Triggers para actualizar updated_at
drop trigger if exists touch_marketplace_templates_updated_at on public.marketplace_templates;
create trigger touch_marketplace_templates_updated_at
before update on public.marketplace_templates
for each row execute function public.touch_updated_at();

drop trigger if exists touch_template_ratings_updated_at on public.template_ratings;
create trigger touch_template_ratings_updated_at
before update on public.template_ratings
for each row execute function public.touch_updated_at();

-- Función para actualizar rating_average cuando hay cambios en ratings
create or replace function public.update_template_rating()
returns trigger
language plpgsql
as $$
begin
  update public.marketplace_templates
  set 
    rating_average = (
      select coalesce(avg(rating), 0)::numeric(2,1)
      from public.template_ratings
      where template_id = new.template_id
    ),
    rating_count = (
      select count(*)
      from public.template_ratings
      where template_id = new.template_id
    ),
    updated_at = now()
  where id = new.template_id;
  return new;
end;
$$;

drop trigger if exists update_template_rating_trigger on public.template_ratings;
create trigger update_template_rating_trigger
after insert or update or delete on public.template_ratings
for each row execute function public.update_template_rating();

-- Función para actualizar downloads_count
create or replace function public.update_template_downloads()
returns trigger
language plpgsql
as $$
begin
  update public.marketplace_templates
  set 
    downloads_count = (
      select count(*)
      from public.template_downloads
      where template_id = new.template_id
    ),
    updated_at = now()
  where id = new.template_id;
  return new;
end;
$$;

drop trigger if exists update_template_downloads_trigger on public.template_downloads;
create trigger update_template_downloads_trigger
after insert on public.template_downloads
for each row execute function public.update_template_downloads();
```

## ✅ Funcionalidades Implementadas

### 1️⃣ **Página de Marketplace Completa** (`/dashboard/marketplace`)
- 🔍 **Búsqueda en tiempo real** - Filtra templates por nombre y descripción
- 📂 **Filtros por categoría** - Categoriza templates con contador de items
- 📊 **Grid de plantillas** - Muestra: thumbnail, nombre, descripción, categoria, rating, descargas
- ⭐ **Ratings y votos** - Sistema de valoración de 1-5 estrellas
- 📥 **Contador de descargas** - Muestra cuántas veces se ha usado cada template

### 2️⃣ **Botón "Probar"** 🎯
- Abre un **modal de vista previa interactiva**
- Simula cómo se vería la tienda con esa plantilla
- Muestra hero section, productos de ejemplo, footer
- Usa los colores del template automáticamente

### 3️⃣ **Modal de Detalles** 
- Vista grande de la plantilla con toda la info
- **Sistema de valoración** con comentarios
- Información del creador
- Stats: rating, descargas, número de bloques
- Botones de "Usar Plantilla" y "Probar"

### 4️⃣ **Sección "Tienda" en el Editor**
- Muestra templates públicos en miniatura
- Botón para ver marketplace completo
- Acceso rápido a "Usar Plantilla" desde el editor

### 5️⃣ **API Endpoints**
- `POST /api/marketplace/actions` - Registra descargas y ratings
- `GET /api/marketplace/templates` - Obtiene templates con filtros

## 🎮 Cómo Usar

### Para los usuarios:
1. Ir a `/dashboard/marketplace`
2. Buscar y filtrar templates por categoría
3. Hacer click en **"Probar"** para ver una vista previa interactiva
4. Hacer click en **"Usar Plantilla"** para aplicar al editor
5. Dejar una valoración en el modal de detalles

### Para los administradores:
- Los templates en `/lib/templates.ts` con `is_public: true` aparecerán automáticamente
- El sistema soporta crear más templates en la BD para futuras expansiones

## 📊 Datos Ficticios

Por ahora, el marketplace muestra templates de `/lib/templates.ts` con:
- **Ratings**: Números aleatorios entre 3.5-5.5 (ficticios)
- **Descargas**: Números aleatorios entre 10-500 (ficticios)
- **Creador**: Nombres ficticios rotados

En producción, estos datos vendrán de `marketplace_templates` en la BD.

## 🔗 Rutas Disponibles

- `/dashboard/marketplace` - Página del marketplace
- `/dashboard/builder?applyTemplate={id}` - Abre editor con template aplicado
- `/dashboard/builder#tienda` - Sección tienda en el editor

## ✨ Features Opcionales Futuros

- [ ] Cargar templates desde la BD en lugar de ficticios
- [ ] Permitir que usuarios suban sus propias plantillas
- [ ] Sistema de "Me gusta" / Favoritos
- [ ] Compartir templates en redes sociales
- [ ] Filtros avanzados (por precio, popularidad, nuevos)
- [ ] Comentarios en templates
- [ ] Certificación de templates (Premium, Official, etc)

---

**¡Todo está listo para usar! 🚀**
