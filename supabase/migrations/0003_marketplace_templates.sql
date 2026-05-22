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
