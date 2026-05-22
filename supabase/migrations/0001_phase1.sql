create extension if not exists pgcrypto;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  plan text not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text,
  email text not null,
  role text not null default 'owner' check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'admin', 'editor', 'viewer')),
  status text not null default 'active' check (status in ('invited', 'active', 'suspended')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create table if not exists public.tenant_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  provider text not null default 'stripe',
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'canceled', 'paused')),
  plan_key text not null default 'free',
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, provider)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  price numeric(12,2) not null default 0,
  currency text not null default 'USD',
  sku text,
  stock integer not null default 0,
  image_url text,
  images jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table if not exists public.store_themes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null default 'default',
  theme_json jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, version)
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_tenants_updated_at on public.tenants;
create trigger touch_tenants_updated_at
before update on public.tenants
for each row execute function public.touch_updated_at();

drop trigger if exists touch_users_updated_at on public.users;
create trigger touch_users_updated_at
before update on public.users
for each row execute function public.touch_updated_at();

drop trigger if exists touch_tenant_memberships_updated_at on public.tenant_memberships;
create trigger touch_tenant_memberships_updated_at
before update on public.tenant_memberships
for each row execute function public.touch_updated_at();

drop trigger if exists touch_tenant_subscriptions_updated_at on public.tenant_subscriptions;
create trigger touch_tenant_subscriptions_updated_at
before update on public.tenant_subscriptions
for each row execute function public.touch_updated_at();

drop trigger if exists touch_products_updated_at on public.products;
create trigger touch_products_updated_at
before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists touch_store_themes_updated_at on public.store_themes;
create trigger touch_store_themes_updated_at
before update on public.store_themes
for each row execute function public.touch_updated_at();

create or replace function public.is_tenant_member(tenant_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_memberships m
    where m.user_id = auth.uid()
      and m.tenant_id = tenant_uuid
      and m.status = 'active'
  );
$$;

create or replace function public.is_tenant_editor(tenant_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_memberships m
    where m.user_id = auth.uid()
      and m.tenant_id = tenant_uuid
      and m.status = 'active'
      and m.role in ('owner', 'admin', 'editor')
  );
$$;

create or replace function public.is_tenant_admin(tenant_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_memberships m
    where m.user_id = auth.uid()
      and m.tenant_id = tenant_uuid
      and m.status = 'active'
      and m.role in ('owner', 'admin')
  );
$$;

create or replace function public.create_tenant_for_current_user(
  tenant_name text,
  tenant_slug text
)
returns table (tenant_id uuid, user_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  new_tenant_id uuid;
begin
  if current_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if exists (select 1 from public.users where id = current_user_id) then
    raise exception 'User already belongs to a tenant';
  end if;

  insert into public.tenants (name, slug)
  values (tenant_name, tenant_slug)
  returning id into new_tenant_id;

  insert into public.users (id, tenant_id, full_name, email, role)
  values (
    current_user_id,
    new_tenant_id,
    coalesce(nullif(auth.jwt() ->> 'name', ''), tenant_name),
    coalesce(auth.jwt() ->> 'email', ''),
    'owner'
  );

  insert into public.tenant_memberships (tenant_id, user_id, role, status)
  values (new_tenant_id, current_user_id, 'owner', 'active');

  insert into public.tenant_subscriptions (tenant_id, provider, status, plan_key)
  values (new_tenant_id, 'stripe', 'trialing', 'free');

  insert into public.store_themes (tenant_id, name, theme_json, is_active, version)
  values (
    new_tenant_id,
    'Base inicial',
    jsonb_build_object(
      'version', 1,
      'globals', jsonb_build_object(
        'palette', jsonb_build_object(
          'primary', '#0f172a',
          'accent', '#0f766e',
          'surface', '#ffffff',
          'muted', '#f8fafc'
        ),
        'typography', jsonb_build_object(
          'heading', 'Inter',
          'body', 'Inter'
        ),
        'radius', '1.5rem'
      ),
      'blocks', '[]'::jsonb
    ),
    true,
    1
  );

  return query select new_tenant_id, current_user_id;
end;
$$;

alter table public.tenants enable row level security;
alter table public.users enable row level security;
alter table public.tenant_memberships enable row level security;
alter table public.tenant_subscriptions enable row level security;
alter table public.products enable row level security;
alter table public.store_themes enable row level security;

drop policy if exists tenants_select_member on public.tenants;
create policy tenants_select_member
on public.tenants
for select
using (public.is_tenant_member(id));

drop policy if exists tenants_update_admin on public.tenants;
create policy tenants_update_admin
on public.tenants
for update
using (public.is_tenant_admin(id))
with check (public.is_tenant_admin(id));

drop policy if exists users_select_own_or_admin on public.users;
create policy users_select_own_or_admin
on public.users
for select
using (
  auth.uid() = id
  or public.is_tenant_admin(tenant_id)
);

drop policy if exists users_update_own_or_admin on public.users;
create policy users_update_own_or_admin
on public.users
for update
using (
  auth.uid() = id
  or public.is_tenant_admin(tenant_id)
)
with check (
  auth.uid() = id
  or public.is_tenant_admin(tenant_id)
);

drop policy if exists memberships_select_member on public.tenant_memberships;
create policy memberships_select_member
on public.tenant_memberships
for select
using (public.is_tenant_member(tenant_id));

drop policy if exists memberships_insert_admin on public.tenant_memberships;
create policy memberships_insert_admin
on public.tenant_memberships
for insert
with check (public.is_tenant_admin(tenant_id));

drop policy if exists memberships_update_admin on public.tenant_memberships;
create policy memberships_update_admin
on public.tenant_memberships
for update
using (public.is_tenant_admin(tenant_id))
with check (public.is_tenant_admin(tenant_id));

drop policy if exists memberships_delete_admin on public.tenant_memberships;
create policy memberships_delete_admin
on public.tenant_memberships
for delete
using (public.is_tenant_admin(tenant_id));

drop policy if exists subscriptions_select_admin on public.tenant_subscriptions;
create policy subscriptions_select_admin
on public.tenant_subscriptions
for select
using (public.is_tenant_admin(tenant_id));

drop policy if exists subscriptions_insert_admin on public.tenant_subscriptions;
create policy subscriptions_insert_admin
on public.tenant_subscriptions
for insert
with check (public.is_tenant_admin(tenant_id));

drop policy if exists subscriptions_update_admin on public.tenant_subscriptions;
create policy subscriptions_update_admin
on public.tenant_subscriptions
for update
using (public.is_tenant_admin(tenant_id))
with check (public.is_tenant_admin(tenant_id));

drop policy if exists subscriptions_delete_admin on public.tenant_subscriptions;
create policy subscriptions_delete_admin
on public.tenant_subscriptions
for delete
using (public.is_tenant_admin(tenant_id));

drop policy if exists products_select_member on public.products;
create policy products_select_member
on public.products
for select
using (public.is_tenant_member(tenant_id));

drop policy if exists products_insert_editor on public.products;
create policy products_insert_editor
on public.products
for insert
with check (public.is_tenant_editor(tenant_id));

drop policy if exists products_update_editor on public.products;
create policy products_update_editor
on public.products
for update
using (public.is_tenant_editor(tenant_id))
with check (public.is_tenant_editor(tenant_id));

drop policy if exists products_delete_admin on public.products;
create policy products_delete_admin
on public.products
for delete
using (public.is_tenant_admin(tenant_id));

drop policy if exists store_themes_select_member on public.store_themes;
create policy store_themes_select_member
on public.store_themes
for select
using (public.is_tenant_member(tenant_id));

drop policy if exists store_themes_insert_editor on public.store_themes;
create policy store_themes_insert_editor
on public.store_themes
for insert
with check (public.is_tenant_editor(tenant_id));

drop policy if exists store_themes_update_editor on public.store_themes;
create policy store_themes_update_editor
on public.store_themes
for update
using (public.is_tenant_editor(tenant_id))
with check (public.is_tenant_editor(tenant_id));

drop policy if exists store_themes_delete_admin on public.store_themes;
create policy store_themes_delete_admin
on public.store_themes
for delete
using (public.is_tenant_admin(tenant_id));

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.tenants, public.users, public.tenant_memberships, public.tenant_subscriptions, public.products, public.store_themes to authenticated, service_role;
grant execute on function public.create_tenant_for_current_user(text, text) to authenticated;