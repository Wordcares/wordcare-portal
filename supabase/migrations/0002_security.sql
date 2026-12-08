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
