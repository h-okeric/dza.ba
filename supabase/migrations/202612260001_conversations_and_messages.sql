-- ============================================================================
-- dza.ba — Conversations & Messages Schema, RLS, RPC & Realtime
-- Migration: 202612260001_conversations_and_messages.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Tables created:
--   1. public.conversations (Listing-scoped 1-to-1 threads between poster & inquirer)
--   2. public.messages      (Text-only chat messages, max 1,500 chars)
--
-- RPCs created:
--   - public.mark_conversation_read(p_conversation_id uuid)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. public.conversations
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  poster_id uuid not null references public.profiles(id) on delete cascade,
  inquirer_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint conversations_listing_inquirer_unique
    unique (listing_id, inquirer_id),

  constraint conversations_distinct_participants
    check (poster_id <> inquirer_id)
);

drop trigger if exists trg_conversations_set_updated_at on public.conversations;
create trigger trg_conversations_set_updated_at
  before update on public.conversations
  for each row
  execute function public.set_updated_at();

-- Validate conversation insert against the target listing's owner & status
create or replace function public.validate_conversation_insert()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_listing record;
begin
  select id, user_id, status, expires_at
  into v_listing
  from public.listings
  where id = new.listing_id;

  if not found then
    raise exception 'Listing not found or unavailable';
  end if;

  if new.poster_id <> v_listing.user_id then
    raise exception 'Conversation poster_id must match the listing owner';
  end if;

  if new.inquirer_id = v_listing.user_id then
    raise exception 'Cannot start a conversation on your own listing';
  end if;

  if v_listing.status not in ('active', 'reserved') or v_listing.expires_at <= now() then
    raise exception 'Conversations can only be started on active or reserved listings';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_conversations_validate_insert on public.conversations;
create trigger trg_conversations_validate_insert
  before insert on public.conversations
  for each row
  execute function public.validate_conversation_insert();

-- Indexes for inbox queries and listing lookup
create index if not exists idx_conversations_poster_last_msg
  on public.conversations (poster_id, last_message_at desc);

create index if not exists idx_conversations_inquirer_last_msg
  on public.conversations (inquirer_id, last_message_at desc);

create index if not exists idx_conversations_listing_id
  on public.conversations (listing_id);

-- Defense-in-depth table privileges (anon denied; authenticated SELECT & INSERT only;
-- last_message_at updates happen exclusively via SECURITY DEFINER trigger)
revoke all on public.conversations from public, anon, authenticated;
grant select, insert on public.conversations to authenticated;

-- RLS for public.conversations
alter table public.conversations enable row level security;

drop policy if exists "conversations_select_participants" on public.conversations;
create policy "conversations_select_participants"
  on public.conversations
  for select
  to authenticated
  using (auth.uid() = poster_id or auth.uid() = inquirer_id);

drop policy if exists "conversations_insert_inquirer" on public.conversations;
create policy "conversations_insert_inquirer"
  on public.conversations
  for insert
  to authenticated
  with check (auth.uid() = inquirer_id and poster_id <> inquirer_id);

-- Intentionally no UPDATE or DELETE policies for authenticated/anon users.

-- ----------------------------------------------------------------------------
-- 2. public.messages
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null
    check (char_length(trim(body)) between 1 and 1500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Keep parent conversation's last_message_at & updated_at fresh on new message
create or replace function public.bump_conversation_last_message_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set
    last_message_at = new.created_at,
    updated_at = new.created_at
  where id = new.conversation_id;

  return new;
end;
$$;

revoke all on function public.bump_conversation_last_message_at() from public, anon, authenticated;

drop trigger if exists trg_messages_bump_conversation on public.messages;
create trigger trg_messages_bump_conversation
  after insert on public.messages
  for each row
  execute function public.bump_conversation_last_message_at();

-- Guard message updates: only read_at may be set (never cleared or content mutated)
create or replace function public.guard_message_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    if new.id is distinct from old.id
       or new.conversation_id is distinct from old.conversation_id
       or new.sender_id is distinct from old.sender_id
       or new.body is distinct from old.body
       or new.created_at is distinct from old.created_at then
      raise exception 'Message content and metadata cannot be modified';
    end if;

    if old.read_at is not null and new.read_at is null then
      raise exception 'read_at cannot be cleared once set';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_messages_guard_update on public.messages;
create trigger trg_messages_guard_update
  before update on public.messages
  for each row
  execute function public.guard_message_update();

-- Indexes for message timeline and unread counts
create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

create index if not exists idx_messages_conversation_unread
  on public.messages (conversation_id, sender_id)
  where read_at is null;

-- Defense-in-depth table privileges (anon denied; authenticated SELECT, INSERT & UPDATE
-- for read_at only; no DELETE)
revoke all on public.messages from public, anon, authenticated;
grant select, insert, update on public.messages to authenticated;

-- RLS for public.messages
alter table public.messages enable row level security;

drop policy if exists "messages_select_participants" on public.messages;
create policy "messages_select_participants"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (c.poster_id = auth.uid() or c.inquirer_id = auth.uid())
    )
  );

drop policy if exists "messages_insert_participants_open_listing" on public.messages;
create policy "messages_insert_participants_open_listing"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and read_at is null
    and exists (
      select 1
      from public.conversations c
      join public.listings l on l.id = c.listing_id
      where c.id = messages.conversation_id
        and (c.poster_id = auth.uid() or c.inquirer_id = auth.uid())
        and l.status in ('active', 'reserved')
        and l.expires_at > now()
    )
  );

drop policy if exists "messages_update_mark_read" on public.messages;
create policy "messages_update_mark_read"
  on public.messages
  for update
  to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (c.poster_id = auth.uid() or c.inquirer_id = auth.uid())
    )
  )
  with check (
    sender_id <> auth.uid()
    and read_at is not null
  );

-- Intentionally no DELETE policy for authenticated/anon users.

-- ----------------------------------------------------------------------------
-- 3. RPC: mark_conversation_read(p_conversation_id uuid)
-- ----------------------------------------------------------------------------
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_updated_count integer;
begin
  v_uid := auth.uid();

  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.conversations c
    where c.id = p_conversation_id
      and (c.poster_id = v_uid or c.inquirer_id = v_uid)
  ) then
    raise exception 'Conversation not found or permission denied';
  end if;

  update public.messages
  set read_at = now()
  where conversation_id = p_conversation_id
    and sender_id <> v_uid
    and read_at is null;

  get diagnostics v_updated_count = row_count;
  return v_updated_count;
end;
$$;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Supabase Realtime Publication (idempotent)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'conversations'
    ) then
      alter publication supabase_realtime add table public.conversations;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;
  end if;
end;
$$;
