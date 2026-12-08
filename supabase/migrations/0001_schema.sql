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
