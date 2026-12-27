-- =====================================================================
-- 0004_application_requests.sql : public Study / Visit / Immigration forms
-- Visitors never touch this table directly. The server validates each form
-- and saves it with the service role. Case staff read and follow up.
-- =====================================================================

create type public.request_status as enum ('new', 'contacted', 'registered', 'closed');

create sequence public.application_request_seq start 1;

create table public.application_requests (
  id                uuid primary key default gen_random_uuid(),
  reference         text not null unique,
  category          public.app_category not null,
  full_name         text not null,
  phone             text not null,
  email             text not null,
  city              text not null,
  nationality       text not null,
  destination       text not null,
  service           text not null,
  passport_status   text not null check (passport_status in ('yes', 'applied', 'no')),
  previous_refusal  boolean not null,
  details           jsonb not null default '{}',   -- answers that belong to one category only
  message           text,
  consent_at        timestamptz not null,
  status            public.request_status not null default 'new',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index application_requests_status_idx on public.application_requests (status, created_at desc);
create trigger application_requests_updated before update on public.application_requests
  for each row execute function public.tg_set_updated_at();

create or replace function public.tg_application_request_ref()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.reference is null or new.reference = '' then
    new.reference := 'WC-REQ-' || to_char(now(), 'YYYY') || '-' ||
                     lpad(nextval('public.application_request_seq')::text, 5, '0');
  end if;
  return new;
end $$;
create trigger application_requests_ref before insert on public.application_requests
  for each row execute function public.tg_application_request_ref();

-- Staff changes are recorded in the audit log, like every other staff-managed table
create trigger application_requests_audit after update or delete on public.application_requests
  for each row execute function public.tg_audit();

alter table public.application_requests enable row level security;

-- Supabase grants new tables to every API role by default, so remove that first
revoke all on public.application_requests from anon, authenticated;
revoke all on sequence public.application_request_seq from anon, authenticated;
revoke all on function public.tg_application_request_ref() from anon, authenticated, public;

grant select, delete on public.application_requests to authenticated;
grant update (status) on public.application_requests to authenticated;
grant all on public.application_requests to service_role;
grant usage, select on sequence public.application_request_seq to service_role;

create policy requests_staff_read on public.application_requests for select to authenticated
  using (public.can_edit_cases());
create policy requests_staff_update on public.application_requests for update to authenticated
  using (public.can_edit_cases()) with check (public.can_edit_cases());
create policy requests_admin_delete on public.application_requests for delete to authenticated
  using (public.is_admin());
