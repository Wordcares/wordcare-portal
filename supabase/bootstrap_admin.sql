-- =====================================================================
-- Make YOURSELF the first Super Admin.
-- 1. In Supabase: Authentication → Users → "Add user" → "Create new user"
--    enter your email + a strong password, tick "Auto Confirm User".
-- 2. Change the email and name below, then press RUN.
-- =====================================================================
insert into public.staff (id, full_name, email, role)
select id, 'Your Full Name', email, 'super_admin'
from auth.users
where email = 'you@wordcares.com'
on conflict (id) do update set role = 'super_admin', is_active = true;

-- Check it worked (should show one row):
select full_name, email, role from public.staff;
