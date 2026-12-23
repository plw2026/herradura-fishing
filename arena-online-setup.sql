-- Arena approved-family presence, pairing, and 30-second invites.
-- Run as the Supabase project owner in SQL Editor. Never put the service-role key in browser code.
create extension if not exists pgcrypto;

create table if not exists public.arena_families (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.arena_family_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.arena_families(id) on delete cascade,
  role text not null check (role in ('parent','member')),
  nickname text not null check (char_length(trim(nickname)) between 1 and 24),
  avatar text not null default 'Enzo' check (avatar in ('Enzo','Mathias')),
  created_at timestamptz not null default now()
);
create table if not exists public.arena_pairing_codes (
  code text primary key check (code ~ '^[A-F0-9]{8}$'),
  family_id uuid not null references public.arena_families(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.arena_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.arena_families(id) on delete cascade,
  status text not null default 'Available' check (status in ('Available','Invited','Choosing weapons','Ready','In match','Reconnecting')),
  updated_at timestamptz not null default now()
);
create table if not exists public.arena_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.arena_families(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  room_code text not null check (room_code ~ '^[A-Z0-9]{6}$'),
  match_id text not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  check (from_user <> to_user),
  check (expires_at > created_at)
);
create index if not exists arena_members_family_idx on public.arena_family_members(family_id);
create index if not exists arena_presence_family_idx on public.arena_presence(family_id,updated_at);
create index if not exists arena_invites_pending_idx on public.arena_invites(family_id,status,expires_at);
create index if not exists arena_invites_recipient_idx on public.arena_invites(to_user,status,expires_at);

create or replace function public.arena_member_of(target_family uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp set row_security = off as $$
  select exists(select 1 from public.arena_family_members where user_id=auth.uid() and family_id=target_family);
$$;
create or replace function public.arena_parent_of(target_family uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp set row_security = off as $$
  select exists(select 1 from public.arena_family_members where user_id=auth.uid() and family_id=target_family and role='parent');
$$;
create or replace function public.arena_shared_family(other_user uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp set row_security = off as $$
  select exists(
    select 1 from public.arena_family_members mine
    join public.arena_family_members theirs on theirs.family_id=mine.family_id
    where mine.user_id=auth.uid() and theirs.user_id=other_user
  );
$$;

create or replace function public.arena_bootstrap_family(parent_nickname text default 'Parent')
returns uuid language plpgsql security definer
set search_path = public, pg_temp set row_security = off as $$
declare new_family uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select family_id into new_family from public.arena_family_members where user_id=auth.uid();
  if new_family is not null then return new_family; end if;
  insert into public.arena_families(created_by) values(auth.uid()) returning id into new_family;
  insert into public.arena_family_members(user_id,family_id,role,nickname,avatar)
    values(auth.uid(),new_family,'parent',left(trim(coalesce(nullif(parent_nickname,''),'Parent')),24),'Enzo');
  return new_family;
end;
$$;
create or replace function public.arena_create_pairing_code()
returns table(code text,expires_at timestamptz) language plpgsql security definer
set search_path = public, pg_temp set row_security = off as $$
declare owner_family uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select family_id into owner_family from public.arena_family_members where user_id=auth.uid() and role='parent';
  if owner_family is null then raise exception 'A parent family owner is required'; end if;
  delete from public.arena_pairing_codes where family_id=owner_family and (expires_at<now() or used_at is not null);
  insert into public.arena_pairing_codes(code,family_id,created_by,expires_at)
    values(upper(substr(encode(gen_random_bytes(6),'hex'),1,8)),owner_family,auth.uid(),now()+interval '5 minutes')
    returning arena_pairing_codes.code,arena_pairing_codes.expires_at into code,expires_at;
  return next;
end;
$$;
create or replace function public.arena_redeem_pairing_code(pairing_code text)
returns uuid language plpgsql security definer
set search_path = public, pg_temp set row_security = off as $$
declare pair public.arena_pairing_codes%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists(select 1 from public.arena_family_members where user_id=auth.uid()) then raise exception 'This account is already paired'; end if;
  select * into pair from public.arena_pairing_codes
    where code=upper(trim(pairing_code)) and used_at is null and expires_at>now() for update;
  if not found then raise exception 'Pairing code is invalid, used, or expired'; end if;
  if pair.created_by=auth.uid() then raise exception 'Use a separate approved family account'; end if;
  insert into public.arena_family_members(user_id,family_id,role,nickname,avatar)
    values(auth.uid(),pair.family_id,'member','Family member','Mathias');
  update public.arena_pairing_codes set used_by=auth.uid(),used_at=now() where code=pair.code;
  return pair.family_id;
end;
$$;
create or replace function public.arena_respond_invite(invite_id uuid,response text)
returns public.arena_invites language plpgsql security definer
set search_path = public, pg_temp set row_security = off as $$
declare invite public.arena_invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if response not in ('accepted','declined','cancelled','expired') then raise exception 'Invalid response'; end if;
  select * into invite from public.arena_invites
    where id=invite_id and status='pending' and (from_user=auth.uid() or to_user=auth.uid()) for update;
  if not found then raise exception 'Invite is stale or already resolved'; end if;
  if invite.expires_at<=now() then response:='expired'; end if;
  if response='accepted' and invite.to_user<>auth.uid() then raise exception 'Only the recipient can accept'; end if;
  if response='declined' and invite.to_user<>auth.uid() then raise exception 'Only the recipient can decline'; end if;
  if response='cancelled' and invite.from_user<>auth.uid() then raise exception 'Only the sender can cancel'; end if;
  update public.arena_invites set status=response,accepted_at=case when response='accepted' then now() else null end
    where id=invite.id returning * into invite;
  return invite;
end;
$$;

revoke all on function public.arena_member_of(uuid) from public,anon;
revoke all on function public.arena_parent_of(uuid) from public,anon;
revoke all on function public.arena_shared_family(uuid) from public,anon;
revoke all on function public.arena_bootstrap_family(text) from public,anon;
revoke all on function public.arena_create_pairing_code() from public,anon;
revoke all on function public.arena_redeem_pairing_code(text) from public,anon;
revoke all on function public.arena_respond_invite(uuid,text) from public,anon;
grant execute on function public.arena_member_of(uuid) to authenticated;
grant execute on function public.arena_parent_of(uuid) to authenticated;
grant execute on function public.arena_shared_family(uuid) to authenticated;
grant execute on function public.arena_bootstrap_family(text) to authenticated;
grant execute on function public.arena_create_pairing_code() to authenticated;
grant execute on function public.arena_redeem_pairing_code(text) to authenticated;
grant execute on function public.arena_respond_invite(uuid,text) to authenticated;

alter table public.arena_families enable row level security;
alter table public.arena_family_members enable row level security;
alter table public.arena_pairing_codes enable row level security;
alter table public.arena_presence enable row level security;
alter table public.arena_invites enable row level security;

drop policy if exists arena_family_select on public.arena_families;
create policy arena_family_select on public.arena_families for select to authenticated using(public.arena_member_of(id));
drop policy if exists arena_members_select on public.arena_family_members;
create policy arena_members_select on public.arena_family_members for select to authenticated using(public.arena_member_of(family_id));
-- Pairing codes are deliberately not directly readable; creation/redemption uses the authorized RPCs above.
drop policy if exists arena_presence_select on public.arena_presence;
create policy arena_presence_select on public.arena_presence for select to authenticated using(public.arena_member_of(family_id));
drop policy if exists arena_presence_insert on public.arena_presence;
create policy arena_presence_insert on public.arena_presence for insert to authenticated
  with check(user_id=auth.uid() and public.arena_member_of(family_id) and status in ('Available','Invited','Choosing weapons','Ready','In match','Reconnecting'));
drop policy if exists arena_presence_update on public.arena_presence;
create policy arena_presence_update on public.arena_presence for update to authenticated
  using(user_id=auth.uid() and public.arena_member_of(family_id))
  with check(user_id=auth.uid() and public.arena_member_of(family_id) and status in ('Available','Invited','Choosing weapons','Ready','In match','Reconnecting'));
drop policy if exists arena_invites_select on public.arena_invites;
create policy arena_invites_select on public.arena_invites for select to authenticated
  using(public.arena_member_of(family_id) and (from_user=auth.uid() or to_user=auth.uid()));
drop policy if exists arena_invites_insert on public.arena_invites;
create policy arena_invites_insert on public.arena_invites for insert to authenticated
  with check(from_user=auth.uid() and public.arena_member_of(family_id) and public.arena_shared_family(to_user)
    and expires_at>now() and expires_at<=now()+interval '31 seconds');

revoke all on public.arena_families from anon;
revoke all on public.arena_family_members from anon;
revoke all on public.arena_pairing_codes from anon;
revoke all on public.arena_presence from anon;
revoke all on public.arena_invites from anon;
revoke insert,update,delete on public.arena_families from authenticated;
revoke insert,update,delete on public.arena_family_members from authenticated;
revoke all on public.arena_pairing_codes from authenticated;
grant select on public.arena_families,public.arena_family_members to authenticated;
grant select,insert,update on public.arena_presence to authenticated;
grant select,insert on public.arena_invites to authenticated;

-- Idempotent publication setup for postgres_changes.
do $$ begin
  alter publication supabase_realtime add table public.arena_presence;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.arena_invites;
exception when duplicate_object then null; end $$;
