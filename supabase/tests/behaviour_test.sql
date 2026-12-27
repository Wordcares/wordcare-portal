-- Behaviour tests: run after the migrations against a scratch database.
\set ON_ERROR_STOP 1
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'admin@wordcares.com'),
  ('00000000-0000-0000-0000-00000000000f', 'finance@wordcares.com'),
  ('00000000-0000-0000-0000-0000000000c1', 'c1@x.com'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@x.com');
insert into public.staff (id, full_name, email, role) values
  ('00000000-0000-0000-0000-00000000000a', 'Admin', 'admin@wordcares.com', 'super_admin'),
  ('00000000-0000-0000-0000-00000000000f', 'Fin', 'finance@wordcares.com', 'finance');

-- ---- act as admin -------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

insert into public.clients (id, auth_user_id, full_name, passport_hash, passport_last4)
values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000c1', 'Muhammad Ahmed', 'h1', '1234'),
       ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000c2', 'Other Client', 'h2', '9999');
insert into public.client_identity values ('11111111-1111-1111-1111-111111111111', 'AB1231234', '35202-0000000-1', now());

select public.create_application('11111111-1111-1111-1111-111111111111', 'study',
  (select id from subcategories where name = 'Master''s Degree'), 'GB', 'University of X', 'MSc Data', '2027-09-01', null, null) as app1 \gset
select public.create_application('22222222-2222-2222-2222-222222222222', 'visit',
  null, 'IT', null, 'Tourism', '2027-03-01', null, null) as app2 \gset

do $$ begin
  assert (select client_code from clients where full_name='Muhammad Ahmed') ~ '^WC-\d{4}-00001$', 'client code';
  assert (select count(*) from application_stages where application_id = (select id from applications where client_id='11111111-1111-1111-1111-111111111111')) = 25, 'stages copied';
  assert (select count(*) from documents where application_id = (select id from applications where client_id='11111111-1111-1111-1111-111111111111')) = 17, 'docs copied';
  assert (select application_ref from applications where client_id='11111111-1111-1111-1111-111111111111') ~ '^WC-ST-\d{4}-\d{5}$', 'app ref';
end $$;

-- progress: total weight study = 25 stages + extra weights (2+3+2+3 -> +6) = 31
update application_stages set status = 'completed' where application_id = :'app1' and position <= 5;  -- 5 of 31
select percent from application_progress where application_id = :'app1' \gset
\echo progress after 5 completed: :percent
do $$ begin assert (select percent from application_progress where application_id = (select id from applications where client_id='11111111-1111-1111-1111-111111111111')) = 16, 'progress 5/31 = 16%'; end $$;
-- mark 6 optional/other stages N/A -> normalised
update application_stages set status = 'not_applicable' where application_id = :'app1' and position between 20 and 25;
update application_stages set status = 'in_progress' where application_id = :'app1' and position = 6;   -- in progress counts zero
select percent, total_weight, completed_weight from application_progress where application_id = :'app1';
do $$ begin
  assert (select completed_at is not null from application_stages where status='completed' limit 1), 'completed_at set';
  assert (select started_at is not null from application_stages where position = 6 and status='in_progress'), 'started_at set';
  assert (select count(*) from notifications where client_id='11111111-1111-1111-1111-111111111111') >= 7, 'notifications created';
end $$;

-- ---- act as finance (cannot edit cases, can edit payments) ---------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000f', false);
insert into public.payments (application_id, invoice_no, description, total_fee, amount_paid, status)
values (:'app1', 'INV-1', 'Registration fee', 50000, 20000, 'partially_paid');
do $$ begin
  assert (select outstanding from payments where invoice_no='INV-1') = 30000, 'outstanding generated';
  begin
    update application_stages set status = 'completed' where position = 7;
    assert (select count(*) from application_stages where position = 7 and status='completed') = 0, 'finance cannot edit stages';
  end;
  assert (select count(*) from client_identity) = 0, 'finance cannot read passport numbers';
end $$;

-- ---- act as client 1 ------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$ begin
  assert (select count(*) from clients) = 1, 'client sees only self';
  assert (select count(*) from applications) = 1, 'client sees only own application';
  assert (select count(*) from application_stages) = 25, 'client sees own stages';
  assert (select count(*) from client_identity) = 0, 'client cannot read identity table';
  assert (select count(*) from payments) = 1, 'client sees own payment';
  assert (select count(*) from staff) = 0, 'client cannot list staff';
  assert (select count(*) from audit_log) = 0, 'client cannot read audit';
  assert (select count(*) from application_notes) = 0, 'client cannot read notes';
  assert public.current_client_id() = '11111111-1111-1111-1111-111111111111', 'current client id';
end $$;
-- client cannot modify stages (RLS silently filters updates)
update application_stages set status = 'completed';
do $$ begin assert (select count(*) from application_stages where status='completed') = 5, 'client update blocked'; end $$;
-- client cannot insert notifications
do $$ begin
  begin
    insert into notifications (client_id, title) values ('11111111-1111-1111-1111-111111111111', 'x');
    raise exception 'should have failed';
  exception when insufficient_privilege then null;
  end;
end $$;
select public.mark_notifications_read(null);
do $$ begin assert (select count(*) from notifications where not is_read) = 0, 'marked read'; end $$;
-- client cannot create applications through the function
do $$ begin
  begin
    perform public.create_application('11111111-1111-1111-1111-111111111111','visit',null,null,null,null,null,null,null);
    raise exception 'should have failed';
  exception when insufficient_privilege then null;
  end;
end $$;
-- client upload only when enabled and into own folder
do $$ declare d uuid; begin
  select id into d from documents limit 1;
  begin
    perform public.client_attach_document(d, '11111111-1111-1111-1111-111111111111/x/file.pdf', 'file.pdf');
    raise exception 'should have failed';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---- client 2 cannot see client 1 ---------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
do $$ begin
  assert (select count(*) from applications) = 1, 'client2 own only';
  assert (select count(*) from payments) = 0, 'client2 no payments of client1';
  assert (select count(*) from notifications where client_id = '11111111-1111-1111-1111-111111111111') = 0, 'no cross notifications';
end $$;

-- ---- admin enables upload, client uploads -------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
update documents set client_upload_enabled = true where application_id = :'app1' and name = 'CV';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select public.client_attach_document((select id from documents where name='CV'), '11111111-1111-1111-1111-111111111111/' || :'app1' || '/cv.pdf', 'cv.pdf');
do $$ begin assert (select status from documents where name='CV') = 'received', 'client upload received'; end $$;

-- ---- anon -----------------------------------------------------------
reset role;
set role anon;
insert into contact_messages (name, message) values ('Visitor', 'Hello');
do $$ begin
  begin
    perform count(*) from clients;
    raise exception 'anon should not read clients';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select (public.admin_stats() ->> 'total_applications')::int as total_apps,
       (public.admin_stats() ->> 'pending_documents')::int as pending_docs;
do $$ begin assert (select count(*) from audit_log) > 0, 'audit log written'; end $$;
do $$ begin assert (select count(*) from audit_log where entity='client_identity' and details::text like '%AB123%') = 0, 'passport not in audit'; end $$;

-- ---- public application forms ---------------------------------------
reset role;
set role anon;
do $$ begin
  begin
    insert into application_requests (reference, category, full_name, phone, email, city, nationality, destination, service, passport_status, previous_refusal, consent_at)
    values ('', 'study', 'X', '0300', 'x@x.com', 'Lahore', 'Pakistani', 'Italy', 'PhD', 'no', false, now());
    raise exception 'anon should not insert requests directly';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set role service_role;
insert into application_requests (reference, category, full_name, phone, email, city, nationality, destination, service, passport_status, previous_refusal, details, consent_at)
values ('', 'study', 'New Applicant', '+923001234567', 'n@x.com', 'Lahore', 'Pakistani', 'Italy', 'Master''s Degree', 'no', false, '{"subject":"Data Science"}', now());
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$ begin assert (select count(*) from application_requests) = 0, 'client cannot read requests'; end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000f', false);
do $$ begin assert (select count(*) from application_requests) = 0, 'finance cannot read requests'; end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
update application_requests set status = 'contacted';
do $$ begin
  assert (select reference from application_requests) ~ '^WC-REQ-\d{4}-00001$', 'request reference';
  assert (select status from application_requests) = 'contacted', 'staff can update status';
  begin
    update application_requests set full_name = 'Changed';
    raise exception 'staff should not rewrite an applicant''s answers';
  exception when insufficient_privilege then null;
  end;
end $$;
\echo ALL BEHAVIOUR TESTS PASSED
