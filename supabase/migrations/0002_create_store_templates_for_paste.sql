-- Migration: create store_templates table and RLS policies

create table if not exists public.store_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  category text,
  template_json jsonb not null default '{}'::jsonb,
  thumbnail_url text,
  created_by uuid references auth.users(id) on delete set null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, name)
);

-- trigger to auto-update updated_at (reuse existing function from 0001_phase1.sql)
-- If you don't have public.touch_updated_at in your DB, run the function from 0001_phase1.sql first.
drop trigger if exists touch_store_templates_updated_at on public.store_templates;
create trigger touch_store_templates_updated_at
before update on public.store_templates
for each row execute function public.touch_updated_at();

-- enable RLS
alter table public.store_templates enable row level security;

-- policies
-- allow selecting templates that belong to the tenant OR are public
drop policy if exists store_templates_select_member on public.store_templates;
create policy store_templates_select_member
on public.store_templates
for select
using (public.is_tenant_member(tenant_id) or is_public = true);

-- inserts/updates: require tenant editor role
drop policy if exists store_templates_insert_editor on public.store_templates;
create policy store_templates_insert_editor
on public.store_templates
for insert
with check (public.is_tenant_editor(tenant_id));

drop policy if exists store_templates_update_editor on public.store_templates;
create policy store_templates_update_editor
on public.store_templates
for update
using (public.is_tenant_editor(tenant_id))
with check (public.is_tenant_editor(tenant_id));

-- deletes: require tenant admin
drop policy if exists store_templates_delete_admin on public.store_templates;
create policy store_templates_delete_admin
on public.store_templates
for delete
using (public.is_tenant_admin(tenant_id));

-- grants
grant select, insert, update, delete on public.store_templates to authenticated, service_role;

-- done
