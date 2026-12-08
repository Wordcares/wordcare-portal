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
