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
