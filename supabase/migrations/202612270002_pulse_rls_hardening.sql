-- PULSE marketplace authorization hardening
-- Apply after 202612270001_pulse_notifications.sql.
-- Listing owners may edit their own pending/paused listings but cannot self-approve.
drop policy if exists "owners edit own listings" on public.service_listings;
create policy "owners edit pending or pause own listings" on public.service_listings
for update to authenticated
using (owner_id = auth.uid() and status in ('pending','approved','paused'))
with check (owner_id = auth.uid() and status in ('pending','paused'));

-- Only the provider (or moderation staff) may update an enquiry.
drop policy if exists "participants update enquiry" on public.enquiries;
create policy "providers update enquiry" on public.enquiries
for update to authenticated
using (provider_id = auth.uid() or public.is_staff())
with check (provider_id = auth.uid() or public.is_staff());

-- A provider may change the enquiry status, but cannot rewrite its identity,
-- participants, message or creation timestamp.
create or replace function public.protect_enquiry_updates()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_staff() then
    if auth.uid() is distinct from old.provider_id then
      raise exception 'Only the assigned provider can update this enquiry';
    end if;
    if new.id is distinct from old.id
      or new.listing_id is distinct from old.listing_id
      or new.sender_id is distinct from old.sender_id
      or new.provider_id is distinct from old.provider_id
      or new.message is distinct from old.message
      or new.created_at is distinct from old.created_at then
      raise exception 'Enquiry details cannot be changed after submission';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists a_protect_enquiry_updates on public.enquiries;
create trigger a_protect_enquiry_updates
before update on public.enquiries
for each row execute function public.protect_enquiry_updates();
