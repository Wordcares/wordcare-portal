# Wordcare Portal: Step-by-Step Setup Guide (no coding needed)

You will put the portal live at **portal.wordcares.com** using three online services. You only click and copy-paste.

| Service | What it does | Cost |
|---|---|---|
| **GitHub** | Stores the website code | Free |
| **Supabase** | Database, logins, private document storage | Free to test; **Pro, about US$25/month**, for real clients. Free projects pause after 1 week without use, and Pro adds daily backups. |
| **Vercel** | Puts the website online | Free to test; **Pro, about US$20/month**, for business use. The free Hobby plan is for non-commercial use only. |

**Time needed:** about 1–2 hours.

**Have ready:** a laptop with Chrome, your email, and the login for wherever the **wordcares.com** domain is managed (your web host or domain provider).

**Keep a notepad open** (a private Notes file is fine). You will copy six values into it along the way. Never share this note with anyone.

---

## Step 1: Unzip the code

1. Download **wordcare-portal.zip** from the chat.
2. Right-click it, choose **Extract All** (Windows) or double-click it (Mac).
3. You now have a folder called `wordcare-portal`.

## Step 2: Put the code on GitHub

1. Go to **github.com** and sign up (free). Verify your email.
2. Click the **+** at the top right, then **New repository**.
3. Repository name: `wordcare-portal`. Choose **Private**. Leave everything else as it is. Click **Create repository**.
4. **Easiest option:** tell Claude in the chat: *"I created the repository github.com/YOUR-USERNAME/wordcare-portal"*. Claude can upload the code for you once you approve access.
5. **Or upload it yourself:**
   1. On the empty repository page, click **uploading an existing file**.
   2. Open your `wordcare-portal` folder. Select **everything inside it** except the `node_modules` folder, if you see one. Drag it all into the browser.
   3. GitHub accepts up to 100 files per upload. If it complains, upload the `app` folder first and click **Commit changes**. Then upload the rest the same way.
   4. Check that the repository shows the folders `app`, `components`, `lib` and `supabase`, plus `package.json` and the other files.

## Step 3: Create the database (Supabase)

1. Go to **supabase.com**, click **Start your project**, and sign up with your GitHub account.
2. Click **New project**:
   - Name: `wordcare-portal`
   - Database password: click **Generate a password**, then copy it to your notepad as **DB password**.
   - Region: the closest to Pakistan, for example **South Asia (Mumbai)**, or **Singapore** if Mumbai is not offered.
   - Click **Create new project** and wait 1–2 minutes.
3. **Create the tables:**
   1. In the left menu, click **SQL Editor**, then **New query**.
   2. On your computer, open `wordcare-portal/supabase/setup.sql` with Notepad (Windows) or TextEdit (Mac).
   3. Select all (Ctrl+A or Cmd+A), copy, and paste it into the Supabase editor.
   4. Click **Run**. You should see **"Success. No rows returned"**. If you see an error, copy it and send it to Claude.
4. **Security settings:**
   1. Left menu: **Authentication**, then **Sign In / Providers**. Turn **OFF** "Allow new users to sign up" and click **Save**. Only Wordcare staff should create accounts.
   2. **Authentication**, then **URL Configuration**:
      - Site URL: `https://portal.wordcares.com`
      - Under Redirect URLs, click **Add URL**: `https://portal.wordcares.com/**`
      - Click **Save**.
   3. **Authentication**, then **Emails**, then the **Reset Password** template. In the message body, find `{{ .ConfirmationURL }}` and replace it with this exact text, then click **Save**:
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
5. **Make yourself the first Super Admin:**
   1. **Authentication**, then **Users**, then **Add user**, then **Create new user**.
   2. Enter your work email and a strong password. Tick **Auto Confirm User**. Click **Create user**.
   3. **SQL Editor**, then **New query**. Open `supabase/bootstrap_admin.sql` from your folder and copy it in.
   4. Change `you@wordcares.com` to your email and `Your Full Name` to your name.
   5. Click **Run**. The result should show your name with the role `super_admin`.
6. **Copy your keys:**
   1. Left menu: **Project Settings** (the gear icon), then **API Keys**. If you see a tab called **Legacy API keys**, use that tab.
   2. Copy these to your notepad:
      - **Project URL** (it looks like `https://abcdxyz.supabase.co`; it may be under **Data API**)
      - **anon public** key (or **Publishable** key)
      - **service_role** key (or **Secret** key). **This is secret. Never share it.**

## Step 4: Create your secret passport key

1. Go to **bitwarden.com/password-generator**, or use any password generator.
2. Set the length to **48**, with letters and numbers only (no symbols). Copy the result.
3. Paste it into your notepad as **PASSPORT_HASH_SECRET**.

⚠️ Never change this value after you register your first client. Every client login depends on it. Keep a safe backup copy.

## Step 5: Put the website online (Vercel)

1. Go to **vercel.com** and sign up with **Continue with GitHub**.
2. Click **Add New…**, then **Project**. Find `wordcare-portal` and click **Import**.
3. Open **Environment Variables** and add these five, one by one. Type the **Name** exactly as shown and paste the **Value** from your notepad:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | your service_role / secret key |
   | `PASSPORT_HASH_SECRET` | your 48-character secret |
   | `NEXT_PUBLIC_SITE_URL` | `https://portal.wordcares.com` |

4. Click **Deploy** and wait about 2–3 minutes. When you see the success screen, click the preview link. The Wordcare home page should open.

## Step 6: Connect portal.wordcares.com

1. In Vercel, open your project, then **Settings**, then **Domains**. Type `portal.wordcares.com` and click **Add**.
2. Vercel shows a **CNAME** record, usually with Name `portal` and Value `cname.vercel-dns.com`. Copy what Vercel shows you.
3. Log in where wordcares.com is managed (for example Hostinger, GoDaddy, Namecheap or cPanel). Open **DNS settings** and add a new record:
   - Type: **CNAME**
   - Name / Host: `portal`
   - Value / Points to: the value Vercel showed
   - Save.
4. Wait 10 minutes to 1 hour. Vercel shows **Valid Configuration**, and **https://portal.wordcares.com** opens with a secure padlock.

## Step 7: First login and test

1. Open `https://portal.wordcares.com/admin/login` and log in with the email and password from Step 3.5.
2. **Employees:** add your counsellors and choose their roles. Each one gets a temporary password on screen. Give it to them privately and ask them to change it under **My Password**.
3. **Clients, then Register client:** register a **test client** with a made-up passport number such as `TEST12345`. Leave "Create portal login" ticked. Copy the temporary password shown.
4. Open the client record, then **New application**. Choose Study, the United Kingdom, and so on, then **Create application**.
5. On the **Workflow & Progress** tab, mark the first 3 stages **Completed** and add a remark to one stage. Watch the percentage rise.
6. Open a **private/incognito window**, go to `https://portal.wordcares.com/login`, and log in with `TEST12345` and the temporary password. You should see the dashboard, progress ring, timeline and notifications.
7. When you are happy, deactivate or delete the test client and start registering real clients.

## Step 8: Changing text later (phone, email, office hours)

1. On GitHub, open the `wordcare-portal` repository and go to `lib/contact.ts`.
2. Click the ✏️ pencil icon. Change the phone number, email and address near the top of the file.
3. Click **Commit changes**. Vercel updates the live site automatically in about 2 minutes.
4. Office hours are in the same file. The counsellors' WhatsApp numbers are in `lib/whatsapp.ts`.

## Before you go live

- [ ] Upgrade **Supabase to Pro** (no pausing, daily backups) and **Vercel to Pro** (commercial use).
- [ ] Ask your lawyer to review the **Privacy Policy** and **Terms** pages.
- [ ] Optional: set up **custom SMTP** in Supabase (Authentication, then Emails) so password-reset emails come from your own address. The free built-in sender is heavily rate-limited.
- [ ] Store your notepad values in a password manager and delete the plain-text note.

## If something goes wrong

| Problem | Fix |
|---|---|
| Vercel build fails | Copy the red error lines from the Vercel build log and send them to Claude. |
| "Invalid API key" or blank pages | Re-check the three Supabase values in Vercel, under Settings, then Environment Variables. Then go to Deployments, then ⋯, then **Redeploy**. |
| Admin login says "incorrect" | Make sure you ran `bootstrap_admin.sql` with the same email you used in Authentication, then Users. |
| A client cannot log in | In Admin, open the client, then **Reset password**, and give them the new temporary password. Five wrong tries lock the account for 15 minutes. |
| Domain not working after 2 hours | Check that the CNAME record is exactly as Vercel shows it, with no extra dot or `https://`. |
