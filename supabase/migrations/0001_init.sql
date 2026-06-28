-- =============================================================================
-- RAM Land Developers - initial schema
-- Run this in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
--
-- Column names intentionally match the API/app fields (camelCase + _id) so the
-- existing website and admin panel keep working without any changes.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Table: admins
-- -----------------------------------------------------------------------------
create table if not exists public.admins (
  "_id"        uuid primary key default gen_random_uuid(),
  "email"      text not null unique,
  "password"   text not null,          -- bcrypt hash
  "name"       text not null default 'Admin',
  "createdAt"  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Table: properties
-- -----------------------------------------------------------------------------
create table if not exists public.properties (
  "_id"             uuid primary key default gen_random_uuid(),
  "name"            text not null,
  "location"        text not null,
  "pricePerSqYard"  text not null,
  "totalPrice"      text not null,
  "size"            text not null,
  "type"            text not null,
  "category"        text not null,
  "phase"           text,
  "coordinates"     text,
  "images"          jsonb not null default '[]'::jsonb,
  "image"           text,
  "featured"        boolean not null default false,
  "isActive"        boolean not null default true,
  "createdAt"       timestamptz not null default now(),
  "updatedAt"       timestamptz not null default now()
);

create index if not exists properties_isactive_idx on public.properties ("isActive");
create index if not exists properties_featured_idx on public.properties ("featured");
create index if not exists properties_category_idx on public.properties ("category");

-- -----------------------------------------------------------------------------
-- Keep "updatedAt" fresh on every UPDATE to properties.
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new."updatedAt" = now();
  return new;
end;
$$;

drop trigger if exists set_properties_updated_at on public.properties;
create trigger set_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Row Level Security: locked down by default. The backend uses the service_role
-- key which bypasses RLS, so server-side CRUD keeps working. Do NOT add public
-- policies unless you intend to expose these tables to anon/publishable keys.
-- -----------------------------------------------------------------------------
alter table public.admins     enable row level security;
alter table public.properties enable row level security;
