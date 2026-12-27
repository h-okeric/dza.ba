-- ============================================================================
-- dza.ba — Initial Database Schema & Row Level Security (RLS)
-- Migration: 202612230001_initial_schema.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Tables created:
--   1. public.profiles         (Public individual & organization profiles)
--   2. public.profile_contacts (Authenticated-only direct contact channels)
--   3. public.listings         (Free goods & services needs/offers)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Shared helper trigger function: set_updated_at()
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. public.profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  account_type text not null default 'individual'
    check (account_type in ('individual', 'organization')),
  display_name text not null
    check (char_length(trim(display_name)) between 1 and 120),
  avatar_url text
    check (avatar_url is null or char_length(avatar_url) <= 500),
  default_region text
    check (
      default_region is null or default_region in (
        'una_sana',
        'posavina',
        'tuzla',
        'zenica_doboj',
        'bosnian_podrinje',
        'central_bosnia',
        'herzegovina_neretva',
        'west_herzegovina',
        'sarajevo',
        'canton_10',
        'republika_srpska',
        'brcko_district'
      )
    ),
  default_city text
    check (default_city is null or char_length(trim(default_city)) between 1 and 100),
  bio text
    check (bio is null or char_length(bio) <= 1000),
  org_type text
    check (
      org_type is null or org_type in (
        'ngo_charity',
        'local_initiative',
        'school_institution',
        'religious_community',
        'other'
      )
    ),
  website_url text
    check (website_url is null or char_length(website_url) <= 300),
  registration_number text
    check (registration_number is null or char_length(registration_number) <= 64),
  address text
    check (address is null or char_length(address) <= 300),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_verified_org_only
    check (not is_verified or account_type = 'organization')
);

drop trigger if exists trg_profiles_set_updated_at on public.profiles;
create trigger trg_profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Verification integrity trigger:
-- 1) Prevents authenticated/anon callers from directly modifying is_verified.
-- 2) Automatically resets is_verified = false if a verified organization switches
--    to 'individual' or modifies its registration_number.
create or replace function public.guard_profile_verification()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon')
     and new.is_verified is distinct from old.is_verified then
    raise exception 'is_verified can only be modified by an administrator';
  end if;

  if old.is_verified = true
     and (
       new.account_type = 'individual'
       or new.registration_number is distinct from old.registration_number
     ) then
    new.is_verified := false;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_verification on public.profiles;
create trigger trg_profiles_guard_verification
  before update on public.profiles
  for each row
  execute function public.guard_profile_verification();

-- Auto-create profile row when a new auth.users record is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account_type text;
  v_display_name text;
begin
  v_account_type := case
    when new.raw_user_meta_data->>'account_type' in ('individual', 'organization')
    then new.raw_user_meta_data->>'account_type'
    else 'individual'
  end;

  v_display_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
      'Community Member'
    ),
    120
  );

  insert into public.profiles (id, account_type, display_name, is_verified)
  values (new.id, v_account_type, v_display_name, false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Defense-in-depth table privileges (anon read-only; no direct DELETE for authenticated/anon)
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;

-- RLS for public.profiles
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles
  for select
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id and is_verified = false);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 3. public.profile_contacts (Logged-in-only direct contact details)
-- ----------------------------------------------------------------------------
create table if not exists public.profile_contacts (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  phone text
    check (phone is null or char_length(trim(phone)) <= 32),
  whatsapp text
    check (whatsapp is null or char_length(trim(whatsapp)) <= 32),
  viber text
    check (viber is null or char_length(trim(viber)) <= 32),
  contact_email text
    check (contact_email is null or char_length(trim(contact_email)) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profile_contacts_set_updated_at on public.profile_contacts;
create trigger trg_profile_contacts_set_updated_at
  before update on public.profile_contacts
  for each row
  execute function public.set_updated_at();

-- Defense-in-depth table privileges (strictly authenticated users only; anon denied)
revoke all on public.profile_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.profile_contacts to authenticated;

-- RLS for public.profile_contacts (strictly authenticated users only; anon denied)
alter table public.profile_contacts enable row level security;

drop policy if exists "profile_contacts_select_authenticated" on public.profile_contacts;
create policy "profile_contacts_select_authenticated"
  on public.profile_contacts
  for select
  to authenticated
  using (true);

drop policy if exists "profile_contacts_insert_own" on public.profile_contacts;
create policy "profile_contacts_insert_own"
  on public.profile_contacts
  for insert
  to authenticated
  with check (auth.uid() = profile_id);

drop policy if exists "profile_contacts_update_own" on public.profile_contacts;
create policy "profile_contacts_update_own"
  on public.profile_contacts
  for update
  to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

drop policy if exists "profile_contacts_delete_own" on public.profile_contacts;
create policy "profile_contacts_delete_own"
  on public.profile_contacts
  for delete
  to authenticated
  using (auth.uid() = profile_id);

-- ----------------------------------------------------------------------------
-- 4. public.listings
-- ----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null
    check (type in ('need', 'offer')),
  kind text not null
    check (kind in ('goods', 'service')),
  title text not null
    check (char_length(trim(title)) between 3 and 140),
  description text
    check (description is null or char_length(description) <= 3000),
  category text not null,
  condition text,
  is_remote boolean not null default false,
  region text
    check (
      region is null or region in (
        'una_sana',
        'posavina',
        'tuzla',
        'zenica_doboj',
        'bosnian_podrinje',
        'central_bosnia',
        'herzegovina_neretva',
        'west_herzegovina',
        'sarajevo',
        'canton_10',
        'republika_srpska',
        'brcko_district'
      )
    ),
  city text
    check (city is null or char_length(trim(city)) between 1 and 100),
  image_urls text[] not null default '{}'
    check (cardinality(image_urls) <= 4),
  share_phone boolean not null default false,
  share_whatsapp boolean not null default false,
  share_viber boolean not null default false,
  share_email boolean not null default false,
  status text not null default 'active'
    check (status in ('active', 'reserved', 'fulfilled', 'expired')),
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint listings_category_matches_kind check (
    (
      kind = 'goods' and category in (
        'clothing_footwear',
        'furniture_home',
        'electronics_appliances',
        'food_hygiene',
        'baby_kids',
        'school_books',
        'medical_mobility',
        'sports_hobby',
        'other_goods'
      )
    ) or (
      kind = 'service' and category in (
        'tutoring_education',
        'repairs_maintenance',
        'transport_moving',
        'legal_admin',
        'it_tech_support',
        'healthcare_caregiving',
        'translation_writing',
        'volunteering_general',
        'other_services'
      )
    )
  ),

  constraint listings_condition_goods_only check (
    condition is null or (
      kind = 'goods' and condition in ('new', 'like_new', 'used', 'needs_minor_repair')
    )
  ),

  constraint listings_remote_service_only check (
    not is_remote or kind = 'service'
  ),

  constraint listings_location_required_unless_remote check (
    is_remote = true or (region is not null and city is not null)
  )
);

drop trigger if exists trg_listings_set_updated_at on public.listings;
create trigger trg_listings_set_updated_at
  before update on public.listings
  for each row
  execute function public.set_updated_at();

-- Guard listings.expires_at against client spoofing:
-- 1) On INSERT by authenticated/anon callers, force expires_at = now() + 30 days.
-- 2) On UPDATE by authenticated/anon callers, block direct changes to expires_at
--    (must go through SECURITY DEFINER public.renew_listing).
create or replace function public.guard_listing_expires_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.expires_at := now() + interval '30 days';
    elsif tg_op = 'UPDATE' and new.expires_at is distinct from old.expires_at then
      raise exception 'expires_at can only be extended via renew_listing'
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_listing_expires_at() from public, anon, authenticated;

drop trigger if exists trg_listings_guard_expires_at on public.listings;
create trigger trg_listings_guard_expires_at
  before insert or update on public.listings
  for each row
  execute function public.guard_listing_expires_at();

-- Indexes for feed queries, filtering, and owner dashboard
create index if not exists idx_listings_feed_status_expiry
  on public.listings (status, expires_at desc, created_at desc);

create index if not exists idx_listings_type_kind_category
  on public.listings (type, kind, category);

create index if not exists idx_listings_region_city
  on public.listings (region, city);

create index if not exists idx_listings_is_remote
  on public.listings (is_remote)
  where is_remote = true;

create index if not exists idx_listings_user_created
  on public.listings (user_id, created_at desc);

-- Defense-in-depth table privileges (anon read-only; authenticated CRUD under RLS)
revoke all on public.listings from public, anon, authenticated;
grant select on public.listings to anon;
grant select, insert, update, delete on public.listings to authenticated;

-- RLS for public.listings
alter table public.listings enable row level security;

drop policy if exists "listings_select_visible_or_own" on public.listings;
create policy "listings_select_visible_or_own"
  on public.listings
  for select
  using (status in ('active', 'reserved', 'fulfilled') or auth.uid() = user_id);

drop policy if exists "listings_insert_own" on public.listings;
create policy "listings_insert_own"
  on public.listings
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "listings_update_own" on public.listings;
create policy "listings_update_own"
  on public.listings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "listings_delete_own" on public.listings;
create policy "listings_delete_own"
  on public.listings
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. One-click listing renewal RPC (security definer — explicitly scoped to
--    auth.uid() so it can extend expires_at past guard_listing_expires_at)
-- ----------------------------------------------------------------------------
create or replace function public.renew_listing(target_listing_id uuid)
returns public.listings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_listing public.listings;
begin
  v_uid := auth.uid();

  if v_uid is null then
    raise exception 'Authentication required'
      using errcode = 'insufficient_privilege';
  end if;

  update public.listings
  set
    status = 'active',
    expires_at = now() + interval '30 days'
  where id = target_listing_id
    and user_id = v_uid
  returning * into v_listing;

  if not found then
    raise exception 'Listing not found or permission denied';
  end if;

  return v_listing;
end;
$$;

revoke all on function public.renew_listing(uuid) from public, anon;
grant execute on function public.renew_listing(uuid) to authenticated;
