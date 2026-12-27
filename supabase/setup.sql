-- =====================================================================
-- WORDCARE PORTAL – COMPLETE DATABASE SETUP (run ONCE in Supabase SQL Editor)
-- Generated from supabase/migrations/0001-0004.
-- =====================================================================

-- >>> supabase/migrations/0001_schema.sql
-- =====================================================================
-- Wordcare Client & Student Application Tracking Portal
-- 0001_schema.sql : types, tables, indexes, core functions & triggers
-- Run in the Supabase SQL editor (or `supabase db push`).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------
create type public.app_category   as enum ('study', 'immigration', 'visit');
create type public.stage_status   as enum ('pending', 'in_progress', 'completed', 'action_required', 'on_hold', 'not_applicable', 'rejected');
create type public.app_status     as enum ('active', 'on_hold', 'approved', 'completed', 'refused', 'withdrawn', 'cancelled');
create type public.doc_status     as enum ('not_submitted', 'received', 'under_review', 'verified', 'rejected', 'resubmission_required', 'not_applicable');
create type public.attest_type    as enum ('ibcc', 'hec', 'mofa', 'embassy_legalization', 'notary', 'certified_translation', 'other');
create type public.attest_status  as enum ('not_required', 'pending', 'submitted', 'under_process', 'completed', 'rejected');
create type public.appt_type      as enum ('embassy', 'visa_biometrics', 'visa_interview', 'university_interview', 'medical', 'immigration', 'other');
create type public.appt_status    as enum ('scheduled', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'missed');
create type public.payment_status as enum ('pending', 'partially_paid', 'paid', 'refunded', 'cancelled');
create type public.staff_role     as enum ('super_admin', 'admin', 'application_manager', 'counsellor', 'finance', 'viewer');

-- ---------------------------------------------------------------------
-- Generic updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Staff (Wordcare employees). id = auth.users.id
-- ---------------------------------------------------------------------
create table public.staff (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  email       text not null unique,
  phone       text,
  role        public.staff_role not null default 'viewer',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger staff_updated before update on public.staff
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- Reference data: countries and subcategories (configurable by admins)
-- ---------------------------------------------------------------------
create table public.countries (
  code        text primary key check (code ~ '^[A-Z]{2}$'),
  name        text not null unique,
  is_active   boolean not null default true,
  sort_order  int not null default 100
);

create table public.subcategories (
  id          uuid primary key default gen_random_uuid(),
  category    public.app_category not null,
  name        text not null,
  is_active   boolean not null default true,
  sort_order  int not null default 100,
  unique (category, name)
);

-- ---------------------------------------------------------------------
-- Workflow templates (per category, optionally per subcategory/country)
-- ---------------------------------------------------------------------
create table public.workflow_templates (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  category        public.app_category not null,
  subcategory_id  uuid references public.subcategories (id) on delete set null,
  country_code    text references public.countries (code) on delete set null,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger workflow_templates_updated before update on public.workflow_templates
  for each row execute function public.tg_set_updated_at();

create table public.workflow_template_stages (
  id           uuid primary key default gen_random_uuid(),
  template_id  uuid not null references public.workflow_templates (id) on delete cascade,
  position     int  not null,
  title        text not null,
  weight       numeric(6,2) not null default 1 check (weight > 0),
  is_optional  boolean not null default false,
  description  text,
  unique (template_id, position)
);

-- Default document checklist per category
create table public.document_templates (
  id           uuid primary key default gen_random_uuid(),
  category     public.app_category not null,
  name         text not null,
  is_required  boolean not null default true,
  position     int not null default 100,
  unique (category, name)
);

-- ---------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------
create sequence public.client_code_seq start 1;

create table public.clients (
  id                  uuid primary key default gen_random_uuid(),
  client_code         text not null unique,
  auth_user_id        uuid unique references auth.users (id) on delete set null,
  full_name           text not null,
  email               text,
  phone               text,
  date_of_birth       date,
  nationality         text default 'Pakistani',
  city                text,
  address             text,
  -- Passport: only a keyed hash (for login lookup) and the last 4 characters
  passport_hash       text unique,
  passport_last4      text,
  passport_expiry     date,
  profile_photo_path  text,
  counsellor_id       uuid references public.staff (id) on delete set null,
  is_active           boolean not null default true,
  created_by          uuid references public.staff (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index clients_name_idx on public.clients using gin (to_tsvector('simple', full_name));
create trigger clients_updated before update on public.clients
  for each row execute function public.tg_set_updated_at();

create or replace function public.tg_client_code()
returns trigger language plpgsql as $$
begin
  if new.client_code is null or new.client_code = '' then
    new.client_code := 'WC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.client_code_seq')::text, 5, '0');
  end if;
  return new;
end $$;
create trigger clients_code before insert on public.clients
  for each row execute function public.tg_client_code();

-- Sensitive identity data, visible to case staff only (never to clients)
create table public.client_identity (
  client_id        uuid primary key references public.clients (id) on delete cascade,
  passport_number  text,
  cnic             text,
  updated_at       timestamptz not null default now()
);
create trigger client_identity_updated before update on public.client_identity
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------
create sequence public.application_ref_seq start 1;

create table public.applications (
  id               uuid primary key default gen_random_uuid(),
  application_ref  text not null unique,
  client_id        uuid not null references public.clients (id) on delete cascade,
  category         public.app_category not null,
  subcategory_id   uuid references public.subcategories (id) on delete set null,
  country_code     text references public.countries (code) on delete set null,
  institution      text,           -- university / employer / institution
  program          text,           -- program / job position / purpose
  intake_date      date,           -- intake / travel date
  manager_id       uuid references public.staff (id) on delete set null,
  counsellor_id    uuid references public.staff (id) on delete set null,
  status           public.app_status not null default 'active',
  status_note      text,
  created_by       uuid references public.staff (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index applications_client_idx on public.applications (client_id);
create index applications_category_idx on public.applications (category, status);
create trigger applications_updated before update on public.applications
  for each row execute function public.tg_set_updated_at();

create or replace function public.tg_application_ref()
returns trigger language plpgsql as $$
declare prefix text;
begin
  if new.application_ref is null or new.application_ref = '' then
    prefix := case new.category when 'study' then 'ST' when 'immigration' then 'IM' else 'VI' end;
    new.application_ref := 'WC-' || prefix || '-' || to_char(now(), 'YYYY') || '-' ||
                           lpad(nextval('public.application_ref_seq')::text, 5, '0');
  end if;
  return new;
end $$;
create trigger applications_ref before insert on public.applications
  for each row execute function public.tg_application_ref();

create table public.application_stages (
  id               uuid primary key default gen_random_uuid(),
  application_id   uuid not null references public.applications (id) on delete cascade,
  position         int not null,
  title            text not null,
  weight           numeric(6,2) not null default 1 check (weight > 0),
  status           public.stage_status not null default 'pending',
  client_remarks   text,
  started_at       timestamptz,
  completed_at     timestamptz,
  updated_by       uuid references public.staff (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (application_id, position)
);
create index application_stages_app_idx on public.application_stages (application_id, position);

-- Internal staff-only notes (never visible to clients)
create table public.application_notes (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references public.applications (id) on delete cascade,
  note            text not null,
  author_id       uuid references public.staff (id) on delete set null,
  created_at      timestamptz not null default now()
);

-- Chronological history of everything that happened on an application
create table public.application_events (
  id                 uuid primary key default gen_random_uuid(),
  application_id     uuid not null references public.applications (id) on delete cascade,
  stage_id           uuid references public.application_stages (id) on delete set null,
  event_type         text not null,
  title              text not null,
  details            text,
  visible_to_client  boolean not null default true,
  actor_id           uuid,
  created_at         timestamptz not null default now()
);
create index application_events_app_idx on public.application_events (application_id, created_at desc);

-- ---------------------------------------------------------------------
-- Documents & attestation
-- ---------------------------------------------------------------------
create table public.documents (
  id                     uuid primary key default gen_random_uuid(),
  application_id         uuid not null references public.applications (id) on delete cascade,
  name                   text not null,
  is_required            boolean not null default true,
  status                 public.doc_status not null default 'not_submitted',
  received_at            date,
  staff_remarks          text,
  client_upload_enabled  boolean not null default false,
  file_path              text,
  file_name              text,
  uploaded_by_client     boolean not null default false,
  position               int not null default 100,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index documents_app_idx on public.documents (application_id, position);
create trigger documents_updated before update on public.documents
  for each row execute function public.tg_set_updated_at();

create table public.document_attestations (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references public.applications (id) on delete cascade,
  document_id     uuid references public.documents (id) on delete set null,
  document_name   text not null,
  attest_type     public.attest_type not null,
  status          public.attest_status not null default 'pending',
  submitted_on    date,
  completed_on    date,
  remarks         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index attestations_app_idx on public.document_attestations (application_id);
create trigger attestations_updated before update on public.document_attestations
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------
create table public.appointments (
  id               uuid primary key default gen_random_uuid(),
  application_id   uuid not null references public.applications (id) on delete cascade,
  appt_type        public.appt_type not null,
  institution      text,           -- embassy / institution
  country_code     text references public.countries (code) on delete set null,
  centre           text,
  address          text,
  appt_date        date not null,
  appt_time        time,
  reference_no     text,
  status           public.appt_status not null default 'scheduled',
  instructions     text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index appointments_app_idx on public.appointments (application_id, appt_date);
create trigger appointments_updated before update on public.appointments
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------
create table public.payments (
  id                uuid primary key default gen_random_uuid(),
  application_id    uuid not null references public.applications (id) on delete cascade,
  invoice_no        text not null unique,
  description       text not null,
  currency          text not null default 'PKR',
  total_fee         numeric(12,2) not null default 0 check (total_fee >= 0),
  amount_paid       numeric(12,2) not null default 0 check (amount_paid >= 0),
  outstanding       numeric(12,2) generated always as (greatest(total_fee - amount_paid, 0)) stored,
  payment_date      date,
  payment_method    text,
  receipt_no        text,
  status            public.payment_status not null default 'pending',
  receipt_path      text,
  receipt_approved  boolean not null default false,
  created_by        uuid references public.staff (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index payments_app_idx on public.payments (application_id);
create trigger payments_updated before update on public.payments
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- Notifications (in-app). Channel columns prepared for email/WhatsApp.
-- ---------------------------------------------------------------------
create table public.notifications (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.clients (id) on delete cascade,
  application_id  uuid references public.applications (id) on delete cascade,
  title           text not null,
  body            text,
  is_read         boolean not null default false,
  email_status    text not null default 'not_configured',   -- future: queued / sent / failed
  whatsapp_status text not null default 'not_configured',   -- future: queued / sent / failed
  created_at      timestamptz not null default now()
);
create index notifications_client_idx on public.notifications (client_id, is_read, created_at desc);

-- ---------------------------------------------------------------------
-- Contact messages, audit log, login attempts
-- ---------------------------------------------------------------------
create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid references public.clients (id) on delete set null,
  name        text not null,
  email       text,
  phone       text,
  subject     text,
  message     text not null,
  is_handled  boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

-- Only the server (service role) reads/writes this table.
create table public.login_attempts (
  id          bigint generated always as identity primary key,
  key_hash    text not null,     -- hashed identifier (passport hash or email hash)
  ip_hash     text,
  success     boolean not null,
  created_at  timestamptz not null default now()
);
create index login_attempts_key_idx on public.login_attempts (key_hash, created_at desc);
create index login_attempts_ip_idx on public.login_attempts (ip_hash, created_at desc);

-- =====================================================================
-- Helper functions used by RLS policies and the app
-- =====================================================================
create or replace function public.current_staff_role()
returns public.staff_role language sql stable security definer set search_path = public as $$
  select role from public.staff where id = auth.uid() and is_active
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and is_active)
$$;

create or replace function public.has_staff_role(roles public.staff_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and is_active and role = any (roles))
$$;

-- Staff allowed to edit case files
create or replace function public.can_edit_cases()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_staff_role(array['super_admin','admin','application_manager','counsellor']::public.staff_role[])
$$;

create or replace function public.can_edit_finance()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_staff_role(array['super_admin','admin','finance']::public.staff_role[])
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_staff_role(array['super_admin','admin']::public.staff_role[])
$$;

create or replace function public.current_client_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.clients where auth_user_id = auth.uid() and is_active
$$;

create or replace function public.owns_application(app_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.applications a
    join public.clients c on c.id = a.client_id
    where a.id = app_id and c.auth_user_id = auth.uid() and c.is_active
  )
$$;

-- =====================================================================
-- Progress calculation (weighted, N/A excluded and normalised)
-- Employees cannot type a percentage: it is always derived from stages.
-- =====================================================================
create or replace view public.application_progress
with (security_invoker = true) as
select
  a.id as application_id,
  coalesce(sum(s.weight) filter (where s.status <> 'not_applicable'), 0)                 as total_weight,
  coalesce(sum(s.weight) filter (where s.status = 'completed'), 0)                       as completed_weight,
  count(s.*) filter (where s.status <> 'not_applicable')                                 as applicable_stages,
  count(s.*) filter (where s.status = 'completed')                                       as completed_stages,
  count(s.*) filter (where s.status = 'action_required')                                 as action_required_stages,
  case
    when coalesce(sum(s.weight) filter (where s.status <> 'not_applicable'), 0) = 0 then 0
    else round(
      100 * coalesce(sum(s.weight) filter (where s.status = 'completed'), 0)
          / sum(s.weight) filter (where s.status <> 'not_applicable')
    )::int
  end as percent
from public.applications a
left join public.application_stages s on s.application_id = a.id
group by a.id;

-- =====================================================================
-- Notification + history triggers
-- =====================================================================
create or replace function public.notify_client(p_application_id uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare v_client uuid;
begin
  select client_id into v_client from public.applications where id = p_application_id;
  if v_client is not null then
    insert into public.notifications (client_id, application_id, title, body)
    values (v_client, p_application_id, p_title, p_body);
  end if;
end $$;

create or replace function public.stage_status_label(s public.stage_status)
returns text language sql immutable as $$
  select case s
    when 'pending' then 'Pending'
    when 'in_progress' then 'In Progress'
    when 'completed' then 'Completed'
    when 'action_required' then 'Action Required'
    when 'on_hold' then 'On Hold'
    when 'not_applicable' then 'Not Applicable'
    when 'rejected' then 'Rejected'
  end
$$;

create or replace function public.tg_stage_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'in_progress' and new.started_at is null then
      new.started_at := now();
    end if;
    if new.status = 'completed' then
      new.completed_at := coalesce(new.completed_at, now());
    else
      new.completed_at := null;
    end if;
    new.updated_by := coalesce(auth.uid(), new.updated_by);

    insert into public.application_events (application_id, stage_id, event_type, title, details, visible_to_client, actor_id)
    values (new.application_id, new.id, 'stage_status',
            new.title || ': ' || public.stage_status_label(new.status),
            new.client_remarks, new.status <> 'not_applicable', auth.uid());

    if new.status in ('in_progress','completed','action_required','on_hold','rejected') then
      perform public.notify_client(
        new.application_id,
        case new.status
          when 'completed'       then new.title || ' completed'
          when 'in_progress'     then new.title || ' has started'
          when 'action_required' then 'Action required: ' || new.title
          when 'on_hold'         then new.title || ' is on hold'
          when 'rejected'        then new.title || ' was not successful'
        end,
        coalesce(new.client_remarks, 'Please check your application timeline for details.'));
    end if;
  elsif tg_op = 'UPDATE' and new.client_remarks is distinct from old.client_remarks and new.client_remarks is not null then
    insert into public.application_events (application_id, stage_id, event_type, title, details, visible_to_client, actor_id)
    values (new.application_id, new.id, 'stage_remark', new.title || ': update', new.client_remarks, true, auth.uid());
    perform public.notify_client(new.application_id, 'Update on ' || new.title, new.client_remarks);
  end if;
  return new;
end $$;
create trigger application_stages_changes before update on public.application_stages
  for each row execute function public.tg_stage_changes();

create or replace function public.doc_status_label(s public.doc_status)
returns text language sql immutable as $$
  select case s
    when 'not_submitted' then 'Not Submitted'
    when 'received' then 'Received'
    when 'under_review' then 'Under Review'
    when 'verified' then 'Verified'
    when 'rejected' then 'Rejected'
    when 'resubmission_required' then 'Resubmission Required'
    when 'not_applicable' then 'Not Applicable'
  end
$$;

create or replace function public.tg_document_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status not in ('not_submitted','not_applicable') then
    insert into public.application_events (application_id, event_type, title, details, visible_to_client, actor_id)
    values (new.application_id, 'document', new.name || ': ' || public.doc_status_label(new.status), new.staff_remarks, true, auth.uid());
    perform public.notify_client(
      new.application_id,
      case new.status
        when 'received'              then 'Your document has been received: ' || new.name
        when 'under_review'          then 'Your document is under verification: ' || new.name
        when 'verified'              then 'Document verified: ' || new.name
        when 'rejected'              then 'Document rejected: ' || new.name
        when 'resubmission_required' then 'An additional document is required: ' || new.name
        else new.name || ' updated'
      end,
      new.staff_remarks);
  end if;
  if new.status = 'received' and new.received_at is null then
    new.received_at := current_date;
  end if;
  return new;
end $$;
create trigger documents_changes before update on public.documents
  for each row execute function public.tg_document_changes();

create or replace function public.tg_attestation_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT' and new.status not in ('not_required'))
     or (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    insert into public.application_events (application_id, event_type, title, details, visible_to_client, actor_id)
    values (new.application_id, 'attestation',
            upper(replace(new.attest_type::text, '_', ' ')) || ' attestation (' || new.document_name || '): ' || replace(new.status::text, '_', ' '),
            new.remarks, true, auth.uid());
    perform public.notify_client(new.application_id,
      case when new.status = 'completed' then 'Attestation completed: ' || new.document_name
           else 'Your attestation process has been updated: ' || new.document_name end,
      new.remarks);
  end if;
  return new;
end $$;
create trigger attestations_changes after insert or update on public.document_attestations
  for each row execute function public.tg_attestation_changes();

create or replace function public.tg_appointment_changes()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_label text := initcap(replace(new.appt_type::text, '_', ' '));
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status
     or new.appt_date is distinct from old.appt_date or new.appt_time is distinct from old.appt_time then
    insert into public.application_events (application_id, event_type, title, details, visible_to_client, actor_id)
    values (new.application_id, 'appointment',
            v_label || ' ' || replace(new.status::text, '_', ' ') || ' for ' || to_char(new.appt_date, 'DD Mon YYYY'),
            new.instructions, true, auth.uid());
    perform public.notify_client(new.application_id,
      case when new.status = 'confirmed' then 'Your ' || lower(v_label) || ' appointment has been confirmed'
           when new.status = 'cancelled' then 'Your ' || lower(v_label) || ' appointment was cancelled'
           else 'Appointment update: ' || v_label end,
      'Date: ' || to_char(new.appt_date, 'DD Mon YYYY') || coalesce(' at ' || to_char(new.appt_time, 'HH24:MI'), ''));
  end if;
  return new;
end $$;
create trigger appointments_changes after insert or update on public.appointments
  for each row execute function public.tg_appointment_changes();

create or replace function public.tg_application_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.application_events (application_id, event_type, title, details, visible_to_client, actor_id)
    values (new.id, 'application_status', 'Application status: ' || initcap(replace(new.status::text, '_', ' ')),
            new.status_note, true, auth.uid());
    perform public.notify_client(new.id, 'Your application status is now: ' || initcap(replace(new.status::text, '_', ' ')),
            new.status_note);
  end if;
  return new;
end $$;
create trigger applications_status after update on public.applications
  for each row execute function public.tg_application_status();

-- =====================================================================
-- Audit log (generic trigger on staff-managed tables)
-- =====================================================================
create or replace function public.tg_audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_id text; v_details jsonb;
begin
  if tg_op = 'DELETE' then
    v_id := (to_jsonb(old) ->> 'id');
    v_details := jsonb_build_object('old', to_jsonb(old));
  else
    v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'client_id');
    if tg_op = 'UPDATE' then
      select jsonb_object_agg(n.key, n.value) into v_details
      from jsonb_each(to_jsonb(new)) n
      where n.key not in ('updated_at') and n.value is distinct from (to_jsonb(old) -> n.key);
      if v_details is null then return new; end if;
      v_details := jsonb_build_object('changed', v_details);
    else
      v_details := jsonb_build_object('new', to_jsonb(new));
    end if;
  end if;
  -- never copy passport numbers / CNIC into the audit trail
  if tg_table_name = 'client_identity' then
    v_details := jsonb_build_object('fields', 'identity data changed (values hidden)');
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, v_id, v_details);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['clients','client_identity','applications','application_stages','documents',
                           'document_attestations','appointments','payments','staff','workflow_templates',
                           'workflow_template_stages']
  loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.tg_audit()', t, t);
  end loop;
end $$;

-- =====================================================================
-- Create an application from a workflow template (atomic)
-- =====================================================================
create or replace function public.create_application(
  p_client_id uuid,
  p_category public.app_category,
  p_subcategory_id uuid,
  p_country_code text,
  p_institution text,
  p_program text,
  p_intake_date date,
  p_manager_id uuid,
  p_counsellor_id uuid,
  p_template_id uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_app uuid;
  v_template uuid := p_template_id;
begin
  if not public.can_edit_cases() then
    raise exception 'not authorised' using errcode = '42501';
  end if;

  if v_template is null then
    -- most specific active template wins: subcategory+country > subcategory > country > category default
    select t.id into v_template
    from public.workflow_templates t
    where t.is_active and t.category = p_category
      and (t.subcategory_id is null or t.subcategory_id = p_subcategory_id)
      and (t.country_code is null or t.country_code = p_country_code)
    order by (t.subcategory_id is not null)::int * 2 + (t.country_code is not null)::int desc, t.created_at
    limit 1;
  end if;

  insert into public.applications (client_id, category, subcategory_id, country_code, institution, program,
                                   intake_date, manager_id, counsellor_id, created_by)
  values (p_client_id, p_category, p_subcategory_id, p_country_code, p_institution, p_program,
          p_intake_date, p_manager_id, p_counsellor_id, auth.uid())
  returning id into v_app;

  if v_template is not null then
    insert into public.application_stages (application_id, position, title, weight, status)
    select v_app, s.position, s.title, s.weight, 'pending'
    from public.workflow_template_stages s where s.template_id = v_template;
  end if;

  insert into public.documents (application_id, name, is_required, position)
  select v_app, d.name, d.is_required, d.position
  from public.document_templates d where d.category = p_category;

  insert into public.application_events (application_id, event_type, title, visible_to_client, actor_id)
  values (v_app, 'created', 'Application opened', true, auth.uid());

  perform public.notify_client(v_app, 'A new application has been opened for you',
                               'You can now track its progress in your Wordcare portal.');
  return v_app;
end $$;

-- Client attaches an uploaded file to a requested document
create or replace function public.client_attach_document(p_document_id uuid, p_file_path text, p_file_name text)
returns void language plpgsql security definer set search_path = public as $$
declare v_client uuid := public.current_client_id(); v_ok boolean;
begin
  if v_client is null then raise exception 'not authorised' using errcode = '42501'; end if;
  select d.client_upload_enabled and a.client_id = v_client
         and split_part(p_file_path, '/', 1) = v_client::text
    into v_ok
  from public.documents d join public.applications a on a.id = d.application_id
  where d.id = p_document_id;
  if not coalesce(v_ok, false) then raise exception 'upload not allowed' using errcode = '42501'; end if;

  update public.documents
     set file_path = p_file_path, file_name = p_file_name, uploaded_by_client = true,
         status = 'received', received_at = current_date, client_upload_enabled = false
   where id = p_document_id;
end $$;

-- Client marks notifications as read (only their own)
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns void language sql security definer set search_path = public as $$
  update public.notifications set is_read = true
  where client_id = public.current_client_id()
    and (p_ids is null or id = any (p_ids));
$$;

-- Dashboard statistics for staff
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_staff() then raise exception 'not authorised' using errcode = '42501'; end if;
  select jsonb_build_object(
    'total_clients',       (select count(*) from clients),
    'total_applications',  (select count(*) from applications),
    'study',               (select count(*) from applications where category = 'study'),
    'immigration',         (select count(*) from applications where category = 'immigration'),
    'visit',               (select count(*) from applications where category = 'visit'),
    'active',              (select count(*) from applications where status in ('active','on_hold')),
    'completed',           (select count(*) from applications where status in ('completed','approved')),
    'approved',            (select count(*) from applications where status = 'approved'),
    'refused',             (select count(*) from applications where status = 'refused'),
    'pending_documents',   (select count(*) from documents d join applications a on a.id = d.application_id
                             where a.status in ('active','on_hold') and d.is_required
                               and d.status in ('not_submitted','resubmission_required')),
    'action_required',     (select count(distinct application_id) from application_stages where status = 'action_required'),
    'upcoming_appointments',(select count(*) from appointments where appt_date >= current_date and status in ('scheduled','confirmed','rescheduled')),
    'by_country',          (select coalesce(jsonb_agg(x order by x.count desc), '[]') from (
                              select coalesce(c.name, 'Not set') as name, count(*) as count
                              from applications a left join countries c on c.code = a.country_code
                              group by 1 order by 2 desc limit 10) x),
    'by_status',           (select coalesce(jsonb_agg(x), '[]') from (
                              select status::text as name, count(*) as count from applications group by 1) x),
    'monthly',             (select coalesce(jsonb_agg(x order by x.month), '[]') from (
                              select to_char(m, 'YYYY-MM') as month,
                                     (select count(*) from clients where date_trunc('month', created_at) = m) as clients,
                                     (select count(*) from applications where date_trunc('month', created_at) = m) as applications
                              from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m) x)
  ) into r;
  return r;
end $$;

-- Staff names only (no email/phone/role) so clients can see who handles their case
create or replace function public.get_staff_names(p_ids uuid[])
returns table (id uuid, full_name text)
language sql stable security definer set search_path = public as $$
  select s.id, s.full_name from public.staff s
  where s.id = any (p_ids) and auth.uid() is not null
$$;

-- >>> supabase/migrations/0002_security.sql
-- =====================================================================
-- 0002_security.sql : Row Level Security, grants and storage policies
-- Clients can only ever read their own records. Staff permissions
-- depend on their role. The server (service role) bypasses RLS and is
-- used only inside trusted server code.
-- =====================================================================

-- Lock everything down first
alter table public.staff                    enable row level security;
alter table public.countries                enable row level security;
alter table public.subcategories            enable row level security;
alter table public.workflow_templates       enable row level security;
alter table public.workflow_template_stages enable row level security;
alter table public.document_templates       enable row level security;
alter table public.clients                  enable row level security;
alter table public.client_identity          enable row level security;
alter table public.applications             enable row level security;
alter table public.application_stages       enable row level security;
alter table public.application_notes        enable row level security;
alter table public.application_events       enable row level security;
alter table public.documents                enable row level security;
alter table public.document_attestations    enable row level security;
alter table public.appointments             enable row level security;
alter table public.payments                 enable row level security;
alter table public.notifications            enable row level security;
alter table public.contact_messages         enable row level security;
alter table public.audit_log                enable row level security;
alter table public.login_attempts           enable row level security;  -- no policies: server only

-- Anonymous visitors get nothing except the contact form insert
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on public.login_attempts from authenticated;
revoke insert, update, delete on public.audit_log from authenticated;
revoke insert, update, delete on public.application_events from authenticated;
revoke insert, update, delete on public.notifications from authenticated;

grant insert on public.contact_messages to anon;

-- Functions callable by signed-in users (each one checks permissions itself)
grant execute on function public.current_staff_role()                to authenticated;
grant execute on function public.is_staff()                          to authenticated;
grant execute on function public.has_staff_role(public.staff_role[]) to authenticated;
grant execute on function public.can_edit_cases()                    to authenticated;
grant execute on function public.can_edit_finance()                  to authenticated;
grant execute on function public.is_admin()                          to authenticated;
grant execute on function public.current_client_id()                 to authenticated;
grant execute on function public.owns_application(uuid)              to authenticated;
grant execute on function public.stage_status_label(public.stage_status) to authenticated;
grant execute on function public.doc_status_label(public.doc_status)     to authenticated;
grant execute on function public.create_application(uuid, public.app_category, uuid, text, text, text, date, uuid, uuid, uuid) to authenticated;
grant execute on function public.client_attach_document(uuid, text, text) to authenticated;
grant execute on function public.mark_notifications_read(uuid[])     to authenticated;
grant execute on function public.admin_stats()                       to authenticated;
grant execute on function public.get_staff_names(uuid[])            to authenticated;
-- trigger functions and notify_client stay non-callable from the API
revoke execute on function public.notify_client(uuid, text, text) from authenticated;

grant select on public.application_progress to authenticated;

-- ---------------------------------------------------------------------
-- Staff
-- ---------------------------------------------------------------------
create policy staff_read on public.staff for select to authenticated
  using (public.is_staff());
create policy staff_admin_write on public.staff for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Reference data: readable by everyone signed in, editable by admins
-- ---------------------------------------------------------------------
create policy countries_read on public.countries for select to authenticated using (true);
create policy countries_write on public.countries for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy subcategories_read on public.subcategories for select to authenticated using (true);
create policy subcategories_write on public.subcategories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy wt_read on public.workflow_templates for select to authenticated using (public.is_staff());
create policy wt_write on public.workflow_templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy wts_read on public.workflow_template_stages for select to authenticated using (public.is_staff());
create policy wts_write on public.workflow_template_stages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy dt_read on public.document_templates for select to authenticated using (public.is_staff());
create policy dt_write on public.document_templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------
create policy clients_self_read on public.clients for select to authenticated
  using (auth_user_id = auth.uid() and is_active);
create policy clients_staff_read on public.clients for select to authenticated
  using (public.is_staff());
create policy clients_staff_insert on public.clients for insert to authenticated
  with check (public.can_edit_cases());
create policy clients_staff_update on public.clients for update to authenticated
  using (public.can_edit_cases()) with check (public.can_edit_cases());
create policy clients_admin_delete on public.clients for delete to authenticated
  using (public.is_admin());

-- Passport number / CNIC: case staff only, never clients
create policy identity_staff on public.client_identity for all to authenticated
  using (public.can_edit_cases()) with check (public.can_edit_cases());

-- ---------------------------------------------------------------------
-- Applications and everything hanging off them
-- ---------------------------------------------------------------------
create policy apps_client_read on public.applications for select to authenticated
  using (public.owns_application(id));
create policy apps_staff_read on public.applications for select to authenticated
  using (public.is_staff());
create policy apps_staff_insert on public.applications for insert to authenticated
  with check (public.can_edit_cases());
create policy apps_staff_update on public.applications for update to authenticated
  using (public.can_edit_cases()) with check (public.can_edit_cases());
create policy apps_admin_delete on public.applications for delete to authenticated
  using (public.is_admin());

-- Shared pattern for child tables: client reads own, staff read all, case staff write
do $$
declare t text;
begin
  foreach t in array array['application_stages','documents','document_attestations','appointments']
  loop
    execute format('create policy %1$s_client_read on public.%1$s for select to authenticated using (public.owns_application(application_id))', t);
    execute format('create policy %1$s_staff_read on public.%1$s for select to authenticated using (public.is_staff())', t);
    execute format('create policy %1$s_staff_insert on public.%1$s for insert to authenticated with check (public.can_edit_cases())', t);
    execute format('create policy %1$s_staff_update on public.%1$s for update to authenticated using (public.can_edit_cases()) with check (public.can_edit_cases())', t);
    execute format('create policy %1$s_staff_delete on public.%1$s for delete to authenticated using (public.can_edit_cases())', t);
  end loop;
end $$;

-- Internal notes: staff only
create policy notes_staff_read on public.application_notes for select to authenticated using (public.is_staff());
create policy notes_staff_write on public.application_notes for insert to authenticated
  with check (public.can_edit_cases() and author_id = auth.uid());
create policy notes_admin_delete on public.application_notes for delete to authenticated using (public.is_admin());

-- History: written only by triggers. Clients see client-visible events.
create policy events_client_read on public.application_events for select to authenticated
  using (visible_to_client and public.owns_application(application_id));
create policy events_staff_read on public.application_events for select to authenticated
  using (public.is_staff());

-- Payments: clients read own, finance roles write
create policy payments_client_read on public.payments for select to authenticated
  using (public.owns_application(application_id));
create policy payments_staff_read on public.payments for select to authenticated
  using (public.is_staff());
create policy payments_finance_write on public.payments for all to authenticated
  using (public.can_edit_finance()) with check (public.can_edit_finance());

-- Notifications: clients read own; marked read through mark_notifications_read()
create policy notifications_client_read on public.notifications for select to authenticated
  using (client_id = public.current_client_id());
create policy notifications_staff_read on public.notifications for select to authenticated
  using (public.is_staff());

-- Contact messages: anyone may send; staff read and handle
create policy contact_insert_anon on public.contact_messages for insert to anon
  with check (client_id is null and is_handled = false);
create policy contact_insert_auth on public.contact_messages for insert to authenticated
  with check (is_handled = false and (client_id is null or client_id = public.current_client_id()));
create policy contact_staff_read on public.contact_messages for select to authenticated using (public.is_staff());
create policy contact_staff_update on public.contact_messages for update to authenticated
  using (public.can_edit_cases()) with check (public.can_edit_cases());

-- Audit log: admins read only
create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());

-- =====================================================================
-- Storage: two PRIVATE buckets. Files are only served via short-lived
-- signed URLs created on the server after a permission check.
--   documents/<client_id>/<application_id>/<uuid>-<filename>
--   avatars/<client_id>/<uuid>.<ext>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('documents', 'documents', false, 10485760,
   array['application/pdf','image/jpeg','image/png','image/webp',
         'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "documents: staff full access" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.can_edit_cases())
  with check (bucket_id = 'documents' and public.can_edit_cases());

create policy "documents: finance receipts" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.can_edit_finance() and (storage.foldername(name))[3] = 'receipts')
  with check (bucket_id = 'documents' and public.can_edit_finance() and (storage.foldername(name))[3] = 'receipts');

create policy "documents: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_staff());

create policy "documents: client reads own folder" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = public.current_client_id()::text);

create policy "documents: client uploads to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = public.current_client_id()::text);

create policy "avatars: staff full access" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and public.can_edit_cases())
  with check (bucket_id = 'avatars' and public.can_edit_cases());

create policy "avatars: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.is_staff());

create policy "avatars: client reads own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = public.current_client_id()::text);

-- >>> supabase/migrations/0003_seed.sql
-- =====================================================================
-- 0003_seed.sql : countries, subcategories, default workflows, document checklists
-- Safe to edit later from the admin portal.
-- =====================================================================

insert into public.countries (code, name, sort_order) values
  ('GB', 'United Kingdom', 10),
  ('IT', 'Italy', 20),
  ('DE', 'Germany', 30),
  ('ES', 'Spain', 40),
  ('BY', 'Belarus', 50),
  ('CN', 'China', 60),
  ('MY', 'Malaysia', 70),
  ('AU', 'Australia', 80),
  ('NZ', 'New Zealand', 90),
  ('CA', 'Canada', 100),
  ('DK', 'Denmark', 110),
  ('FI', 'Finland', 120),
  ('CY', 'Cyprus', 130),
  ('RO', 'Romania', 140),
  ('RS', 'Serbia', 150),
  ('CZ', 'Czech Republic', 160),
  ('US', 'United States', 170),
  ('IE', 'Ireland', 180),
  ('FR', 'France', 190),
  ('NL', 'Netherlands', 200),
  ('SE', 'Sweden', 210),
  ('PT', 'Portugal', 220),
  ('HU', 'Hungary', 230),
  ('PL', 'Poland', 240),
  ('TR', 'Turkey', 250),
  ('AE', 'United Arab Emirates', 260),
  ('SA', 'Saudi Arabia', 270),
  ('QA', 'Qatar', 280)
on conflict (code) do nothing;

insert into public.subcategories (category, name, sort_order) values
  ('study', 'University Admission', 10),
  ('study', 'Bachelor''s Degree', 20),
  ('study', 'Master''s Degree', 30),
  ('study', 'PhD Admission', 40),
  ('study', 'Foundation Program', 50),
  ('study', 'Language Course', 60),
  ('study', 'Student Visa', 70)
on conflict (category, name) do nothing;

insert into public.subcategories (category, name, sort_order) values
  ('immigration', 'Work Permit', 10),
  ('immigration', 'Job Seeker Visa', 20),
  ('immigration', 'Digital Nomad Visa', 30),
  ('immigration', 'Family Reunification', 40),
  ('immigration', 'Residence Permit', 50),
  ('immigration', 'Permanent Residency', 60),
  ('immigration', 'Citizenship / Naturalization', 70),
  ('immigration', 'Business / Investor Immigration', 80)
on conflict (category, name) do nothing;

insert into public.subcategories (category, name, sort_order) values
  ('visit', 'Tourist Visa', 10),
  ('visit', 'Family Visit', 20),
  ('visit', 'Business Visit', 30),
  ('visit', 'Medical Visit', 40),
  ('visit', 'Conference / Event Visit', 50),
  ('visit', 'Friends and Relatives Visit', 60)
on conflict (category, name) do nothing;

with t as (insert into public.workflow_templates (name, category) values ('Study – default workflow', 'study') returning id)
insert into public.workflow_template_stages (template_id, position, title, weight, is_optional)
select t.id, v.position, v.title, v.weight, v.is_optional from t, (values
  (1, 'Client Registration', 1, false),
  (2, 'Registration Fee Confirmation', 1, false),
  (3, 'Initial Profile Assessment', 1, false),
  (4, 'Document Collection', 1, false),
  (5, 'Document Verification', 1, false),
  (6, 'Educational Document Attestation', 1, false),
  (7, 'Translation and Legalization', 1, false),
  (8, 'University Shortlisting', 1, false),
  (9, 'University Application Preparation', 1, false),
  (10, 'University Application Submission', 2, false),
  (11, 'University Application Under Review', 1, false),
  (12, 'Interview (if applicable)', 1, true),
  (13, 'Offer Letter Received', 3, false),
  (14, 'Tuition Fee Payment', 1, false),
  (15, 'Visa Documentation', 1, false),
  (16, 'Financial Documentation', 1, false),
  (17, 'Visa Application Preparation', 1, false),
  (18, 'Embassy Appointment', 1, false),
  (19, 'Biometrics / Interview', 1, false),
  (20, 'Visa Application Submitted', 2, false),
  (21, 'Embassy Processing', 1, false),
  (22, 'Visa Decision', 3, false),
  (23, 'Passport Collection', 1, false),
  (24, 'Pre-Departure Guidance', 1, false),
  (25, 'Application Completed', 1, false)
) as v(position, title, weight, is_optional);

with t as (insert into public.workflow_templates (name, category) values ('Immigration – default workflow', 'immigration') returning id)
insert into public.workflow_template_stages (template_id, position, title, weight, is_optional)
select t.id, v.position, v.title, v.weight, v.is_optional from t, (values
  (1, 'Client Registration', 1, false),
  (2, 'Initial Consultation', 1, false),
  (3, 'Registration Fee Confirmation', 1, false),
  (4, 'Eligibility Assessment', 1, false),
  (5, 'Profile Evaluation', 1, false),
  (6, 'Passport and Document Collection', 1, false),
  (7, 'Document Verification', 1, false),
  (8, 'Qualification / Experience Assessment', 1, false),
  (9, 'Translation and Legalization', 1, false),
  (10, 'Employer / Sponsor Identification (if applicable)', 1, true),
  (11, 'Employer Application / Recruitment Process', 1, false),
  (12, 'Job Offer / Sponsorship', 3, false),
  (13, 'Work Permit Application', 2, false),
  (14, 'Residence Application Preparation', 1, false),
  (15, 'Financial / Supporting Documentation', 1, false),
  (16, 'Immigration Application Submission', 2, false),
  (17, 'Government Processing', 1, false),
  (18, 'Additional Documents Requested', 1, true),
  (19, 'Additional Documents Submitted', 1, true),
  (20, 'Biometrics / Interview (if applicable)', 1, true),
  (21, 'Immigration Decision', 3, false),
  (22, 'Residence Permit / Approval', 2, false),
  (23, 'Travel Guidance', 1, false),
  (24, 'Arrival / Post-Arrival Support', 1, false),
  (25, 'Application Completed', 1, false)
) as v(position, title, weight, is_optional);

with t as (insert into public.workflow_templates (name, category) values ('Visit – default workflow', 'visit') returning id)
insert into public.workflow_template_stages (template_id, position, title, weight, is_optional)
select t.id, v.position, v.title, v.weight, v.is_optional from t, (values
  (1, 'Client Registration', 1, false),
  (2, 'Registration Fee Confirmation', 1, false),
  (3, 'Initial Consultation', 1, false),
  (4, 'Passport Collection', 1, false),
  (5, 'Personal Documents Collection', 1, false),
  (6, 'Financial Documents Collection', 1, false),
  (7, 'Travel History Assessment', 1, false),
  (8, 'Invitation Letter (if applicable)', 1, true),
  (9, 'Sponsorship Documents (if applicable)', 1, true),
  (10, 'Travel Itinerary Preparation', 1, false),
  (11, 'Flight / Hotel Arrangements', 1, false),
  (12, 'Travel Insurance', 1, false),
  (13, 'Document Verification', 1, false),
  (14, 'Translation / Legalization', 1, false),
  (15, 'Visa Application Form Preparation', 1, false),
  (16, 'Application Review', 1, false),
  (17, 'Embassy Appointment Booking', 1, false),
  (18, 'Appointment Confirmation', 1, false),
  (19, 'Biometrics / Interview', 1, false),
  (20, 'Visa Application Submission', 2, false),
  (21, 'Embassy Processing', 1, false),
  (22, 'Additional Documents Requested', 1, true),
  (23, 'Visa Decision', 3, false),
  (24, 'Passport Collection', 1, false),
  (25, 'Travel Guidance', 1, false),
  (26, 'Application Completed', 1, false)
) as v(position, title, weight, is_optional);

insert into public.document_templates (category, name, is_required, position) values
  ('study', 'Passport', true, 10),
  ('study', 'CNIC', true, 20),
  ('study', 'Passport-size photographs', true, 30),
  ('study', 'Matric certificate', true, 40),
  ('study', 'Intermediate certificate', true, 50),
  ('study', 'Bachelor''s degree (if applicable)', false, 60),
  ('study', 'Master''s degree (if applicable)', false, 70),
  ('study', 'Academic transcripts', true, 80),
  ('study', 'English language certificate', true, 90),
  ('study', 'CV', true, 100),
  ('study', 'Statement of Purpose', true, 110),
  ('study', 'Experience letter', false, 120),
  ('study', 'Bank statement', true, 130),
  ('study', 'Sponsor documents', false, 140),
  ('study', 'Admission letter', false, 150),
  ('study', 'Tuition payment receipt', false, 160),
  ('study', 'Other supporting documents', false, 170)
on conflict (category, name) do nothing;

insert into public.document_templates (category, name, is_required, position) values
  ('immigration', 'Passport', true, 10),
  ('immigration', 'CNIC', true, 20),
  ('immigration', 'Photographs', true, 30),
  ('immigration', 'CV', true, 40),
  ('immigration', 'Educational certificates', true, 50),
  ('immigration', 'Experience letters', false, 60),
  ('immigration', 'Employment documents', true, 70),
  ('immigration', 'Job offer', true, 80),
  ('immigration', 'Police clearance certificate', true, 90),
  ('immigration', 'Birth certificate', true, 100),
  ('immigration', 'Marriage certificate', false, 110),
  ('immigration', 'Family documents', false, 120),
  ('immigration', 'Financial documents', true, 130),
  ('immigration', 'Medical certificate (if required)', false, 140),
  ('immigration', 'Insurance documents', true, 150),
  ('immigration', 'Accommodation documents', true, 160),
  ('immigration', 'Other supporting documents', false, 170)
on conflict (category, name) do nothing;

insert into public.document_templates (category, name, is_required, position) values
  ('visit', 'Passport', true, 10),
  ('visit', 'CNIC', true, 20),
  ('visit', 'Photographs', true, 30),
  ('visit', 'Bank statements', true, 40),
  ('visit', 'Employment letter', true, 50),
  ('visit', 'Business documents', false, 60),
  ('visit', 'Invitation letter', false, 70),
  ('visit', 'Sponsor documents', false, 80),
  ('visit', 'Hotel reservation', true, 90),
  ('visit', 'Flight itinerary', true, 100),
  ('visit', 'Travel insurance', true, 110),
  ('visit', 'Travel history', true, 120),
  ('visit', 'Family information', false, 130),
  ('visit', 'Business invitation', false, 140),
  ('visit', 'Medical appointment (if applicable)', false, 150),
  ('visit', 'Other supporting documents', false, 160)
on conflict (category, name) do nothing;

-- >>> supabase/migrations/0004_application_requests.sql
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
