# Wordcare client-login fix

## What was wrong

The passport login API looks up the client by the HMAC passport hash and then requires `clients.auth_user_id` to be populated. It signs the client into Supabase Auth using the email attached to that Auth user. A client row with `auth_user_id = NULL` is therefore guaranteed to be rejected, even if the passport hash, identity row and active flag are correct.

The client-registration action previously hid the actual Supabase Auth creation/linking error: it still reported the client as registered and only appended a generic note. It also treated an update that matched zero client rows as successful.

## Changes in this patch

- Registration now reports the actual Supabase Auth or database error to the signed-in staff member when portal-login creation fails.
- Server logs include the client ID and provider/database error, but never log passwords or secret keys.
- Linking the new Auth user now verifies that a client row was actually updated; a zero-row update is no longer treated as success.
- Existing passport login behavior and staff authentication are unchanged.

## Repair the already-registered client

After deploying this version:

1. Sign in at `/admin` as a user with client-editing permission.
2. Open **Clients**, select the affected client, and open the **Portal login** panel.
3. Since the client currently has no linked login, the button should say **Create portal login**.
4. Enter a new password (at least 10 characters, including a letter and a number), then submit. Do not reuse a password that has been shared in a chat.
5. Confirm the client page shows **Portal enabled**. In Supabase, `clients.auth_user_id` should now contain a UUID.
6. Test the client's passport number and new password on `/login`.

If login creation still fails, the staff-facing message now includes the Supabase error. Check the Vercel Function logs for entries beginning `[client-login]`. Do not share service-role keys, JWT secrets, or passwords when reporting the error.

## Deployment

Replace the contents of the GitHub repository with this patched project (or upload the changed `app/admin/(panel)/clients/actions.ts` file), commit, and push to the production branch connected to Vercel. Wait for the deployment to finish before trying the repair steps above. No SQL migration is required.
