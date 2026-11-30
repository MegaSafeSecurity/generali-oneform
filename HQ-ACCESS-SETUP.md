# HQ access — Generali OneForm

## Current production access

The primary HQ account has already been provisioned in Supabase:

| Email | Role | Status |
|---|---|---|
| `terakinabalu@gmail.com` | `admin` | Active |
| `megasafe.my@gmail.com` | `agent` | Active |
| `mymegasafe.security@gmail.com` | `agent` | Active |

The primary HQ display name is `TERA KINABALU SDN BHD`.

The live role constraint permits `agent` and `admin`. Do not write `hq_admin`. The repair is recorded in migration `20261130110000_provision_primary_hq_terakinabalu.sql`.

## If the website still shows “Akaun menunggu kelulusan”

1. Log out from Generali OneForm.
2. Close the old OneForm tab and open the deployed site again.
3. Log in with `terakinabalu@gmail.com`.
4. If it still shows pending, use the password recovery link and sign in again after setting a new password.

The live database was verified to contain an active HQ profile and two active Agent profiles. Do not rerun the old HQ grant SQL or the original scaffold migrations.

## Security rules

- Public signup always creates an inactive `agent`.
- Never add an HQ signup option.
- Never trust role or active-state values supplied by browser metadata.
- Never put the Supabase service-role key or Gmail OAuth secrets in frontend files.
- HQ role changes must be performed through a reviewed privileged migration or server-side admin process.

## Google sign-in and Gmail sending are separate

Google sign-in uses the Google OAuth provider configured under Supabase Authentication → Sign In / Providers → Google.

Gmail API delivery from OneForm additionally requires the Edge Function secrets documented in [OPERATIONS.md](./OPERATIONS.md). It needs the Gmail `gmail.send` scope and a refresh token for the configured sender mailbox. The Gmail helper uses a localhost OAuth callback; add that redirect URI to the same Google OAuth Web Client before running the helper.

Do not paste OAuth secrets or refresh tokens into GitHub, `config.js`, browser code or chat.
