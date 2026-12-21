-- PLASMA 2.0 foundation schema
-- Apply to a NEW, dedicated Supabase project. Do not run against the legacy PLASMA database.
create extension if not exists pgcrypto;

create type public.listing_status as enum ('pending','approved','rejected','paused');
create type public.community_status as enum ('pending','approved','rejected','archived');
create type public.enquiry_status as enum ('open','in_progress','closed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text not null default 'New member' check (char_length(display_name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_url text,
  account_type text not null default 'member' check (account_type in ('member','creator','business')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('moderator','admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.service_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.service_categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 20 and 3000),
  price_label text not null default 'Contact for details' check (char_length(price_label) <= 80),
  status public.listing_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.service_listings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(message) between 10 and 2000),
  status public.enquiry_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> provider_id)
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 70),
  description text not null check (char_length(description) between 20 and 1000),
  topic text not null default 'General' check (char_length(topic) <= 50),
  status public.community_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.community_memberships (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('listing','community','post','profile')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create index service_listings_public_idx on public.service_listings(status, category_id, created_at desc);
create index enquiries_sender_idx on public.enquiries(sender_id, created_at desc);
create index enquiries_provider_idx on public.enquiries(provider_id, created_at desc);
create index community_posts_feed_idx on public.community_posts(community_id, created_at desc);
create index reports_queue_idx on public.content_reports(status, created_at desc);

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.uid()) $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger listings_touch before update on public.service_listings for each row execute function public.touch_updated_at();
create trigger enquiries_touch before update on public.enquiries for each row execute function public.touch_updated_at();
create trigger communities_touch before update on public.communities for each row execute function public.touch_updated_at();

-- Create a basic profile for each newly registered auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name',''), 'New member'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.service_categories enable row level security;
alter table public.service_listings enable row level security;
alter table public.enquiries enable row level security;
alter table public.communities enable row level security;
alter table public.community_memberships enable row level security;
alter table public.community_posts enable row level security;
alter table public.content_reports enable row level security;

create policy "profiles visible to signed-in members" on public.profiles
for select to authenticated using (true);
create policy "members create own profile" on public.profiles
for insert to authenticated with check (id = auth.uid());
create policy "members update own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "staff can read roles" on public.user_roles
for select to authenticated using (public.is_staff());

create policy "categories readable" on public.service_categories
for select to anon, authenticated using (true);
create policy "approved listings public" on public.service_listings
for select to anon, authenticated using (status = 'approved' or owner_id = auth.uid() or public.is_staff());
create policy "owners submit listings" on public.service_listings
for insert to authenticated with check (owner_id = auth.uid() and status = 'pending');
create policy "owners edit own listings" on public.service_listings
for update to authenticated using (owner_id = auth.uid() and status in ('pending','approved','paused'))
with check (owner_id = auth.uid() and status in ('pending','approved','paused'));
create policy "staff manage listings" on public.service_listings
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "enquiry participants read" on public.enquiries
for select to authenticated using (sender_id = auth.uid() or provider_id = auth.uid() or public.is_staff());
create policy "members send enquiry to approved listing" on public.enquiries
for insert to authenticated with check (
 sender_id = auth.uid() and exists (
  select 1 from public.service_listings l
  where l.id = listing_id and l.owner_id = provider_id and l.status = 'approved'
 )
);
create policy "participants update enquiry" on public.enquiries
for update to authenticated using (sender_id = auth.uid() or provider_id = auth.uid() or public.is_staff())
with check (sender_id = auth.uid() or provider_id = auth.uid() or public.is_staff());

create policy "approved communities public" on public.communities
for select to anon, authenticated using (status = 'approved' or owner_id = auth.uid() or public.is_staff());
create policy "members submit communities" on public.communities
for insert to authenticated with check (owner_id = auth.uid() and status = 'pending');
create policy "owners edit own communities" on public.communities
for update to authenticated using (owner_id = auth.uid() and status = 'pending')
with check (owner_id = auth.uid() and status = 'pending');
create policy "staff manage communities" on public.communities
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "memberships visible to member or staff" on public.community_memberships
for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "join approved communities" on public.community_memberships
for insert to authenticated with check (user_id = auth.uid() and exists (
 select 1 from public.communities c where c.id = community_id and c.status = 'approved'
));
create policy "leave own community" on public.community_memberships
for delete to authenticated using (user_id = auth.uid());

create policy "posts visible in approved communities to members" on public.community_posts
for select to authenticated using (
 exists (select 1 from public.communities c where c.id = community_id and c.status = 'approved')
 and exists (select 1 from public.community_memberships m where m.community_id = community_id and m.user_id = auth.uid())
);
create policy "members post in joined communities" on public.community_posts
for insert to authenticated with check (
 author_id = auth.uid()
 and exists (select 1 from public.community_memberships m where m.community_id = community_id and m.user_id = auth.uid())
 and exists (select 1 from public.communities c where c.id = community_id and c.status = 'approved')
);
create policy "authors delete own posts or staff moderate" on public.community_posts
for delete to authenticated using (author_id = auth.uid() or public.is_staff());

create policy "reporters create reports" on public.content_reports
for insert to authenticated with check (reporter_id = auth.uid());
create policy "reporters see own reports; staff see queue" on public.content_reports
for select to authenticated using (reporter_id = auth.uid() or public.is_staff());
create policy "staff update reports" on public.content_reports
for update to authenticated using (public.is_staff()) with check (public.is_staff());

insert into public.service_categories(name,slug,description) values
('Design','design','Brand, graphic and product design'),
('Development','development','Web, software and technical services'),
('Creative','creative','Video, photography and creative production'),
('Business','business','Business support and professional services'),
('Education','education','Tutoring, training and learning'),
('Marketing','marketing','Marketing, content and communications'),
('Events','events','Event planning and production'),
('Other','other','Other services')
on conflict (slug) do nothing;

-- No payment, wallet, payout, or financial ledger tables are included in this foundation.


-- Prevent owners from approving their own submissions by editing status.
create or replace function public.guard_moderated_status()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status and not public.is_staff() then
    raise exception 'Only staff can change moderation status';
  end if;
  return new;
end $$;

create trigger listings_status_guard
before update on public.service_listings
for each row execute function public.guard_moderated_status();

create trigger communities_status_guard
before update on public.communities
for each row execute function public.guard_moderated_status();
