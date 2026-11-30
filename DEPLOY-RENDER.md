# Generali OneForm — static site deployment

Generali OneForm is a static frontend served from the repository root. The production backend is Supabase Edge Functions and PostgreSQL.

## Render

The included `render.yaml` configures:
- Runtime: Static
- Build command: empty
- Publish directory: `.`

If the Render service was created manually, set the same values under Render Dashboard → service → Settings → Build & Deploy, then deploy the latest commit.

## Frontend configuration

- `config.js` contains only the public Supabase project URL and publishable/anon key.
- Never put a service-role key, Gmail client secret or refresh token in browser files.
- The app loads `form-schemas.js` before `app.js`.
- PI, PL and GPA templates are served from `templates/`.

## Backend

The production Supabase project has these Edge Functions:

- `customer-portal` — customer capability links, draft save, document upload, submit and PDF download.
- `application-finalize` — authenticated PDF generation, PDF download and retry.
- `email-notify` — service-role-only Gmail delivery.

See [OPERATIONS.md](./OPERATIONS.md) for migrations, security model, deployment commands and Gmail OAuth setup.

## Release checks

Run:

```powershell
npm test
npm run test:smoke
```

The smoke test checks rejection of unauthenticated link creation, unknown customer tokens, and unauthenticated PDF/email actions. It does not create production applications or send email.

Gmail delivery remains queued until the OAuth secrets are configured as described in `OPERATIONS.md`. Do not accept real customer submissions until the official PDF page mapping and a complete Gmail delivery test have been reviewed.
