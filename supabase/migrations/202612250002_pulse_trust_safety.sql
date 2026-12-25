-- PULSE trust, safety, consent and deletion-request foundations
-- Apply after 202612250001_pulse_community_counts.sql.
-- This migration stores requests; it does NOT delete auth users. Fulfilment requires
-- a trusted server-side process using a server-only Supabase service-role key.

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks(blocked_id, blocker_id);
alter table public.user_blocks enable row level security;

create or replace function public.users_blocked_between(user_a uuid, user_b uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = user_a and b.blocked_id = user_b)
       or (b.blocker_id = user_b and b.blocked_id = user_a)
  );
$$;
revoke all on function public.users_blocked_between(uuid, uuid) from public;
grant execute on function public.users_blocked_between(uuid, uuid) to authenticated;

drop policy if exists "members read own block list" on public.user_blocks;
create policy "members read own block list" on public.user_blocks
for select to authenticated using (blocker_id = auth.uid());
drop policy if exists "members block other accounts" on public.user_blocks;
create policy "members block other accounts" on public.user_blocks
for insert to authenticated with check (blocker_id = auth.uid() and blocked_id <> auth.uid());
drop policy if exists "members unblock own entries" on public.user_blocks;
create policy "members unblock own entries" on public.user_blocks
for delete to authenticated using (blocker_id = auth.uid());

create table if not exists public.terms_acceptances (
  user_id uuid not null references public.profiles(id) on delete cascade,
  terms_version text not null,
  accepted_at timestamptz not null default now(),
  primary key (user_id, terms_version)
);
alter table public.terms_acceptances enable row level security;
drop policy if exists "members read own terms acceptance" on public.terms_acceptances;
create policy "members read own terms acceptance" on public.terms_acceptances
for select to authenticated using (user_id = auth.uid());
drop policy if exists "members accept current terms" on public.terms_acceptances;
create policy "members accept current terms" on public.terms_acceptances
for insert to authenticated with check (user_id = auth.uid());

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open','reviewing','completed','cancelled')),
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists account_deletion_requests_queue_idx
  on public.account_deletion_requests(status, created_at desc);
alter table public.account_deletion_requests enable row level security;
drop policy if exists "members create own deletion requests" on public.account_deletion_requests;
create policy "members create own deletion requests" on public.account_deletion_requests
for insert to authenticated with check (user_id = auth.uid() and status = 'open');
drop policy if exists "members read own deletion requests and staff read queue" on public.account_deletion_requests;
create policy "members read own deletion requests and staff read queue" on public.account_deletion_requests
for select to authenticated using (user_id = auth.uid() or public.is_staff());
drop policy if exists "staff update deletion requests" on public.account_deletion_requests;
create policy "staff update deletion requests" on public.account_deletion_requests
for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Hide posts in either direction when a user has blocked or been blocked by the author.
drop policy if exists "posts visible in approved communities to members" on public.community_posts;
drop policy if exists "posts visible in approved communities to members" on public.community_posts;
create policy "posts visible in approved communities to members" on public.community_posts
for select to authenticated using (
  exists (
    select 1 from public.communities c
    where c.id = public.community_posts.community_id and c.status = 'approved'
  )
  and exists (
    select 1 from public.community_memberships m
    where m.community_id = public.community_posts.community_id and m.user_id = auth.uid()
  )
  and not public.users_blocked_between(auth.uid(), public.community_posts.author_id)
);

-- Reports are private to the reporter and moderation staff. Existing policies
-- from the foundation migration remain in place.
