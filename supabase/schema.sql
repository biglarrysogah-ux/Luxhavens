-- Luxhaven Realty — Complete Supabase Database, Storage & RLS Schema
-- Run this script in your Supabase Dashboard -> SQL Editor.

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Tables
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  price text not null,
  location text not null,
  description text not null,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_media (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  file_path text not null,
  media_type text not null check (media_type in ('image', 'video')),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_property_media_property_id
  on public.property_media(property_id, display_order asc);

create table if not exists public.site_assets (
  id uuid primary key default gen_random_uuid(),
  asset_type text not null unique check (asset_type in ('homepage_background_video', 'sell_with_me_profile')),
  file_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.authorized_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- 3. Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists trg_site_assets_updated_at on public.site_assets;
create trigger trg_site_assets_updated_at
  before update on public.site_assets
  for each row execute function public.set_updated_at();

-- 4. Owner Authorization Helper
create or replace function public.is_luxhaven_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.authorized_owners
    where user_id = auth.uid()
  );
$$;

-- 5. Enable Row Level Security (RLS)
alter table public.properties enable row level security;
alter table public.property_media enable row level security;
alter table public.site_assets enable row level security;
alter table public.authorized_owners enable row level security;

-- 6. Database RLS Policies
-- properties
drop policy if exists "Public can view published properties" on public.properties;
create policy "Public can view published properties"
  on public.properties for select
  using (published = true or public.is_luxhaven_owner());

drop policy if exists "Owner can insert properties" on public.properties;
create policy "Owner can insert properties"
  on public.properties for insert
  to authenticated
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can update properties" on public.properties;
create policy "Owner can update properties"
  on public.properties for update
  to authenticated
  using (public.is_luxhaven_owner())
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can delete properties" on public.properties;
create policy "Owner can delete properties"
  on public.properties for delete
  to authenticated
  using (public.is_luxhaven_owner());

-- property_media
drop policy if exists "Public can view media of published properties" on public.property_media;
create policy "Public can view media of published properties"
  on public.property_media for select
  using (
    public.is_luxhaven_owner()
    or exists (
      select 1 from public.properties p
      where p.id = property_id and p.published = true
    )
  );

drop policy if exists "Owner can insert property media" on public.property_media;
create policy "Owner can insert property media"
  on public.property_media for insert
  to authenticated
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can update property media" on public.property_media;
create policy "Owner can update property media"
  on public.property_media for update
  to authenticated
  using (public.is_luxhaven_owner())
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can delete property media" on public.property_media;
create policy "Owner can delete property media"
  on public.property_media for delete
  to authenticated
  using (public.is_luxhaven_owner());

-- site_assets
drop policy if exists "Public can view site assets" on public.site_assets;
create policy "Public can view site assets"
  on public.site_assets for select
  using (true);

drop policy if exists "Owner can insert site assets" on public.site_assets;
create policy "Owner can insert site assets"
  on public.site_assets for insert
  to authenticated
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can update site assets" on public.site_assets;
create policy "Owner can update site assets"
  on public.site_assets for update
  to authenticated
  using (public.is_luxhaven_owner())
  with check (public.is_luxhaven_owner());

drop policy if exists "Owner can delete site assets" on public.site_assets;
create policy "Owner can delete site assets"
  on public.site_assets for delete
  to authenticated
  using (public.is_luxhaven_owner());

-- authorized_owners (read-only self check; manage via SQL Editor or Service Role)
drop policy if exists "Owner can check own authorization" on public.authorized_owners;
create policy "Owner can check own authorization"
  on public.authorized_owners for select
  to authenticated
  using (auth.uid() = user_id);

-- 7. Supabase Storage Buckets
insert into storage.buckets (id, name, public)
values
  ('homepage-background', 'homepage-background', true),
  ('property-media', 'property-media', true),
  ('sell-with-me-profile', 'sell-with-me-profile', true)
on conflict (id) do update set public = true;

-- 8. Storage Object RLS Policies
drop policy if exists "Public read access for Luxhaven buckets" on storage.objects;
create policy "Public read access for Luxhaven buckets"
  on storage.objects for select
  using (bucket_id in ('homepage-background', 'property-media', 'sell-with-me-profile'));

drop policy if exists "Owner upload access for Luxhaven buckets" on storage.objects;
create policy "Owner upload access for Luxhaven buckets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('homepage-background', 'property-media', 'sell-with-me-profile')
    and public.is_luxhaven_owner()
  );

drop policy if exists "Owner update access for Luxhaven buckets" on storage.objects;
create policy "Owner update access for Luxhaven buckets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('homepage-background', 'property-media', 'sell-with-me-profile')
    and public.is_luxhaven_owner()
  )
  with check (
    bucket_id in ('homepage-background', 'property-media', 'sell-with-me-profile')
    and public.is_luxhaven_owner()
  );

drop policy if exists "Owner delete access for Luxhaven buckets" on storage.objects;
create policy "Owner delete access for Luxhaven buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('homepage-background', 'property-media', 'sell-with-me-profile')
    and public.is_luxhaven_owner()
  );

-- 9. IMPORTANT: Authorize your Owner Account after creating it in Supabase Auth -> Users
-- Run this statement replacing 'owner@luxhavenrealty.com' with your Supabase Auth user email:
--
-- insert into public.authorized_owners (user_id, email)
-- select id, email from auth.users where email = 'owner@luxhavenrealty.com'
-- on conflict (user_id) do nothing;
