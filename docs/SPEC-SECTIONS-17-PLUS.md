# Wordcare Portal – Specification, Sections 17 onwards

The original brief stopped at Section 17 ("Enter university /"). These sections complete it and describe what the codebase implements.

---

## 17. Application management

Employees with a case-editing role can:

- Create a new application for an existing client. They choose one of the three categories, a subcategory, the destination country, the university, employer or institution, the program, job position or purpose, the intake or travel date, the application manager, the counsellor and, optionally, a specific workflow.
- Rely on the system to generate an application ID automatically: `WC-ST-2026-00001` (Study), `WC-IM-…` (Immigration) or `WC-VI-…` (Visit).
- Rely on the system to copy the workflow stages and the default document checklist into the application automatically.
- Edit any application detail later, except the category. A different category means a new application.
- Set the overall application status: Active, On Hold, Approved, Completed, Refused, Withdrawn or Cancelled. Each status can carry a note that the client sees.
- Update each stage's status and the remarks shown to the client. Every change is time-stamped and sends a notification to the client.
- Add custom stages at any position, rename them, change their weight, or remove them for one application only.
- Mark any stage Not Applicable. It is then excluded from the progress calculation.
- Add internal notes that are never visible to the client.
- See the complete history of the application.
- Filter the application list by category, status, country, manager, "assigned to me" and "action required".

Admins can delete an application permanently. Cancelling is preferred.

## 18. Workflow configuration

- Workflows are stage templates. Each one belongs to a category and can optionally be limited to one subcategory and/or one country.
- When an application is created, the most specific active workflow is used: subcategory + country, then subcategory, then country, then the category default.
- Admins can create, rename, activate or deactivate workflows. They can add, edit, reorder and delete stages, set each stage's weight, and mark stages optional.
- A workflow can be created by copying an existing one.
- Changes apply only to applications created afterwards. Existing applications keep their own copy of the stages.
- Three default workflows are seeded, exactly as listed in Section 5. Weights are 1, except key milestones: Offer Letter, Visa Decision, Job Offer and Immigration Decision are 3; submission steps are 2.

## 19. Documents, attestation, appointments and payments (staff side)

**Documents**
- Every new application receives the default checklist for its category. Admins edit these defaults under Settings.
- Per document, staff set the status, whether it is required, the date received, and remarks for the client.
- Staff can upload a file for any document. The file is stored privately.
- Staff can request a file from the client by ticking "Client can upload". The client then sees an Upload button. After the upload, the document becomes Received and the button disappears.
- Allowed file types are PDF, JPG, PNG, WEBP and Word, up to 10 MB each.

**Attestation**
- Each attestation record has a document, a type (IBCC, HEC, MOFA, Embassy Legalization, Notary, Certified Translation or Other), a status, a submitted date, a completed date and remarks.

**Appointments**
- Each appointment has a type, status, date, time, embassy or institution, country, centre, address, reference number and instructions.
- Admins and staff also see one list of all upcoming and past appointments across all clients.

**Payments**
- Each payment has an invoice number, description, currency (PKR by default), total fee, amount paid, payment date, method, receipt number and status.
- The outstanding balance is calculated automatically.
- Finance staff can upload a receipt and decide whether the client can see it.
- There is one list of all payments with a status filter.

## 20. Employee roles and permissions

| Capability | Super Admin | Admin | Application Manager | Counsellor | Finance | Viewer |
|---|---|---|---|---|---|---|
| View clients, applications, history | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Register / edit clients, logins, passports | ✓ | ✓ | ✓ | ✓ | – | – |
| See full passport number / CNIC (database only) | ✓ | ✓ | ✓ | ✓ | – | – |
| Create / edit applications, stages, documents, attestation, appointments | ✓ | ✓ | ✓ | ✓ | – | – |
| Add / edit payments and receipts | ✓ | ✓ | – | – | ✓ | – |
| Delete applications or payments | ✓ | ✓ | – | – | – | – |
| Workflows, settings, employees, audit log | ✓ | ✓ | – | – | – | – |
| Create or change Super Admins | ✓ | – | – | – | – | – |

These permissions are enforced twice: in the server code, and in the database itself through Row Level Security. A bug in one layer is still caught by the other.

## 21. Notifications

- Notifications are created automatically by the database whenever any of these change:
  - a stage's status or remarks
  - a document's status
  - an attestation
  - an appointment (new, confirmed, cancelled or rescheduled)
  - the application status
  - a new application being opened
- The client sees a notification centre with read and unread filters, the date, and a link to the application. The sidebar shows an unread badge.
- **Prepared for later:** each notification has `email_status` and `whatsapp_status` columns, currently set to `not_configured`. A future background job can send pending notifications through an email provider or the WhatsApp Business API and update those columns. Nothing is sent externally until that integration is configured and authorised.

## 22. Security and privacy

- **Passport login:**
  - The passport number is never a password.
  - It is normalised (upper-case, letters and digits only) and stored only as an HMAC-SHA256 hash keyed with a server secret, plus its last 4 characters for display (`********1234`).
  - The full number is kept in a separate table that only case staff can read. Clients cannot read it, even their own.
  - Login runs on the server. It looks up the hash, then signs in with Supabase Auth, which hashes passwords with bcrypt.
- **No account enumeration:** every failure (wrong passport, wrong password, inactive account) returns the same message and takes about the same time. Password reset always gives the same answer.
- **Rate limiting:** 5 failed attempts per account, or 20 per IP address, within 15 minutes locks login for 15 minutes. The same limits apply to the staff login and password resets, and softer ones to the contact form.
- **Sessions:**
  - Cookies are secure and HTTP-only, refreshed on every request.
  - With "Remember me" a client stays signed in for up to 30 days. Without it, the session ends when the browser closes.
  - Staff sessions always end when the browser closes.
- **Deactivation:** blocks the login immediately and ends existing sessions.
- **Row Level Security** is on every table. Clients can only ever read their own rows.
- **Storage:** both buckets are private. Files are served only through 60-second signed links issued after a permission check. Clients can only upload into their own folder.
- **Security headers:** HSTS, X-Frame-Options DENY, nosniff, a referrer policy and a permissions policy. Protected pages are never cached.
- **Secrets:** the service-role key and the passport secret live only in server environment variables.

## 23. Audit log

- Every insert, update and delete on clients, applications, stages, documents, attestations, appointments, payments, staff and workflows is recorded. Each record stores who, when, what and which fields changed.
- Passport and CNIC values are never written to the log.
- Only Admins and Super Admins can read the log, and nobody can edit it.

## 24. Data model (summary)

`staff`, `clients`, `client_identity`, `countries`, `subcategories`, `workflow_templates`, `workflow_template_stages`, `document_templates`, `applications`, `application_stages`, `application_notes`, `application_events`, `documents`, `document_attestations`, `appointments`, `payments`, `notifications`, `contact_messages`, `audit_log`, `login_attempts`, and the view `application_progress`.

Full definitions are in `supabase/migrations/`.

## 25. Testing

- `npm test` runs the unit tests for progress calculation and passport normalisation and hashing.
- `npm run db:test` runs the database tests against a scratch Postgres. They cover:
  - clients isolated from each other
  - finance staff unable to edit cases or read passport numbers
  - weighted progress with Not Applicable stages normalised
  - notifications and history triggers
  - the client upload rules
  - anonymous visitors blocked
  - passport numbers kept out of the audit log
- `npm run build` runs a full production build with type checking.

## 26. Deployment and operations

- **Hosting:** Vercel (Next.js) and Supabase (database, authentication, storage). The domain `portal.wordcares.com` points to Vercel through a CNAME record.
- **Environment variables:** listed in `.env.example`. `PASSPORT_HASH_SECRET` must never change after the first client is registered.
- **Backups:** Supabase Pro includes daily backups. On the free plan, export the database regularly.
- **Email:** for password-reset emails from your own domain, set up custom SMTP in Supabase.

## 27. Later phases (not yet built)

- Email and WhatsApp sending for notifications (the structure is ready).
- Online payment gateway (for example JazzCash or Stripe).
- Bulk import of existing clients from Excel.
- Urdu language version.
- Two-factor authentication for staff.
