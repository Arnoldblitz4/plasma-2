-- PULSE in-app notifications
-- Apply after 202612250002_pulse_trust_safety.sql.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  notification_type text not null check (notification_type in ('new_enquiry','enquiry_status','community_post')),
  title text not null check (char_length(title) between 1 and 100),
  body text not null default '' check (char_length(body) <= 300),
  target_type text not null check (target_type in ('enquiry','community')),
  target_id uuid not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx
  on public.notifications(user_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications(user_id, created_at desc) where read_at is null;
alter table public.notifications enable row level security;
drop policy if exists "members read own notifications" on public.notifications;
create policy "members read own notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());
grant select on public.notifications to authenticated;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns void language sql security definer set search_path = public
as $$
  update public.notifications
  set read_at = now()
  where id = p_notification_id and user_id = auth.uid() and read_at is null;
$$;
revoke all on function public.mark_notification_read(uuid) from public;
grant execute on function public.mark_notification_read(uuid) to authenticated;

create or replace function public.mark_all_notifications_read()
returns void language sql security definer set search_path = public
as $$
  update public.notifications
  set read_at = now()
  where user_id = auth.uid() and read_at is null;
$$;
revoke all on function public.mark_all_notifications_read() from public;
grant execute on function public.mark_all_notifications_read() to authenticated;

create or replace function public.notify_new_enquiry()
returns trigger language plpgsql security definer set search_path = public
as $$
declare listing_title text;
begin
  select title into listing_title from public.service_listings where id = new.listing_id;
  insert into public.notifications(user_id, actor_id, notification_type, title, body, target_type, target_id)
  values (new.provider_id, new.sender_id, 'new_enquiry', 'New service enquiry',
    coalesce(listing_title, 'Someone contacted your service') || ': ' || left(new.message, 180),
    'enquiry', new.id);
  return new;
end;
$$;
drop trigger if exists enquiries_notify_provider on public.enquiries;
create trigger enquiries_notify_provider after insert on public.enquiries
for each row execute function public.notify_new_enquiry();

create or replace function public.notify_enquiry_status_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications(user_id, actor_id, notification_type, title, body, target_type, target_id)
    values (new.sender_id, new.provider_id, 'enquiry_status', 'Enquiry status updated',
      'Your service enquiry is now ' || replace(new.status::text, '_', ' ') || '.',
      'enquiry', new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists enquiries_notify_sender_status on public.enquiries;
create trigger enquiries_notify_sender_status after update of status on public.enquiries
for each row execute function public.notify_enquiry_status_change();

create or replace function public.notify_community_members_of_post()
returns trigger language plpgsql security definer set search_path = public
as $$
declare community_title text;
begin
  select name into community_title from public.communities where id = new.community_id;
  insert into public.notifications(user_id, actor_id, notification_type, title, body, target_type, target_id)
  select m.user_id, new.author_id, 'community_post', 'New community post',
    coalesce(community_title, 'A community you joined') || ': ' || left(new.body, 180),
    'community', new.community_id
  from public.community_memberships m
  where m.community_id = new.community_id
    and m.user_id <> new.author_id
    and not public.users_blocked_between(m.user_id, new.author_id);
  return new;
end;
$$;
drop trigger if exists community_posts_notify_members on public.community_posts;
create trigger community_posts_notify_members after insert on public.community_posts
for each row execute function public.notify_community_members_of_post();
