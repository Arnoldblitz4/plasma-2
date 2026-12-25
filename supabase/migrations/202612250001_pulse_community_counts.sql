-- PULSE community interaction and safe public membership totals
-- Apply after 202612210001_plasma_foundation.sql in the dedicated PULSE Supabase project.

create or replace function public.get_community_member_counts()
returns table (community_id uuid, member_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, count(m.user_id)::bigint
  from public.communities c
  left join public.community_memberships m on m.community_id = c.id
  where c.status = 'approved'
  group by c.id;
$$;

revoke all on function public.get_community_member_counts() from public;
grant execute on function public.get_community_member_counts() to anon, authenticated;

-- Explicitly ensure only members can read approved-community posts, and only
-- joined members can create them (policies from the foundation migration).

-- Qualify the outer row in membership checks to avoid ambiguous self-comparisons.
drop policy if exists "posts visible in approved communities to members" on public.community_posts;
create policy "posts visible in approved communities to members" on public.community_posts
for select to authenticated using (
  exists (
    select 1 from public.communities c
    where c.id = public.community_posts.community_id and c.status = 'approved'
  )
  and exists (
    select 1 from public.community_memberships m
    where m.community_id = public.community_posts.community_id
      and m.user_id = auth.uid()
  )
);

drop policy if exists "members post in joined communities" on public.community_posts;
create policy "members post in joined communities" on public.community_posts
for insert to authenticated with check (
  author_id = auth.uid()
  and exists (
    select 1 from public.community_memberships m
    where m.community_id = public.community_posts.community_id
      and m.user_id = auth.uid()
  )
  and exists (
    select 1 from public.communities c
    where c.id = public.community_posts.community_id and c.status = 'approved'
  )
);
