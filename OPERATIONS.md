# Generali OneForm — Operations & Deployment

Last verified: 30 November 2026  
Supabase project: `xaidyjflzrnzomjsxhfu`  
Repository: `MegaSafeSecurity/generali-oneform`

## Production identities

| Account | Role | State |
|---|---|---|
| `terakinabalu@gmail.com` | `admin` (primary HQ) | Active |
| `mymegasafe.security@gmail.com` | `agent` | Active |
| `mymegasafe.security@gmail.com` | `agent` | Active |

HQ provisioning is recorded in migration `20261130110000_provision_primary_hq_terakinabalu.sql`. Do not rerun the old scaffold migrations. The two agent accounts are explicitly provisioned by the same migration.

## Application workflow

1. An active Agent or HQ creates one customer-case link in the dashboard.
2. `customer-portal` creates a customer case and a 16-character short-code capability. Only the SHA-256 short-code digest is stored in `customer_case_links`. Links expire after seven days; the customer can use one link to start each available form type.
3. Each selected form is a separate `applications` record linked to the customer case. Each form keeps its own reference, status, documents, PDF and HQ review. The customer submits each application independently.
4. The customer fills the versioned form schema in `form-schemas.js`. Data is saved through the Edge Function, not by giving the public browser direct table access.
5. Signature, company stamp and supporting documents are uploaded through the Edge Function to the private `private-application-files` bucket. Supporting documents remain `pending` scan status; they are not automatically attached to outbound email.
6. On submission, that application is locked and `application-finalize` generates its PDF packet. The packet contains a complete field-by-field submission summary plus the original Generali PDF template with key fields overlaid.
7. The generated PDF is stored privately and recorded in `application_documents`. An email submission and outbox record are created for HQ.
8. `email-notify` sends the PDF to HQ using Gmail API OAuth. The dashboard can download the PDF and retry email delivery.

## Edge Functions

| Function | JWT setting | Purpose |
|---|---|---|
| `customer-portal` | Disabled at gateway; token and agent JWT are checked in code | Public customer capability links, save, upload, submit, download |
| `application-finalize` | Required | PDF generation, agent/HQ download, email retry |
| `email-notify` | Required; service-role bearer only | Gmail API send and outbox state transitions |
| `storage-usage-monitor` | Disabled at gateway; dedicated shared secret checked in code | Quota alerts and old unreferenced private-file cleanup |

Deploy from the repository root:

```powershell
npx supabase functions deploy customer-portal --use-api --no-verify-jwt --project-ref xaidyjflzrnzomjsxhfu
npx supabase functions deploy application-finalize --use-api --project-ref xaidyjflzrnzomjsxhfu
npx supabase functions deploy email-notify --use-api --project-ref xaidyjflzrnzomjsxhfu
```

## Supabase quota monitor (optional)

The scheduled GitHub Actions workflow checks database and Storage usage hourly. It sends Telegram alerts at 80%, escalates at 95%, and never blocks application uploads. Supabase itself may reject writes once a hard quota is exhausted. Alerts are rate-limited to once per 24 hours per metric, except for a new 95% escalation.

The monitor only removes objects in `private-application-files` that are older than 30 days and have no matching metadata in `application_documents` or the legacy `application_files` table. It deletes objects through the Supabase Storage API; it never deletes application records or referenced documents. The cleanup is limited to 500 objects per run.

Before enabling it:

1. Apply `20261211064500_supabase_quota_monitor.sql` with `npx supabase db push --project-ref xaidyjflzrnzomjsxhfu`, then deploy `storage-usage-monitor` with `npx supabase functions deploy storage-usage-monitor --use-api --no-verify-jwt --project-ref xaidyjflzrnzomjsxhfu`. Its dedicated `x-oneform-monitor-secret` is checked inside the function.
2. Set these Supabase Edge Function secrets: `ONEFORM_MONITOR_TRIGGER_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SUPABASE_DB_LIMIT_BYTES`, and `SUPABASE_STORAGE_LIMIT_BYTES`. Use the current limits shown for this project in Supabase; do not assume plan limits are unchanged.
3. Add repository Actions secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `ONEFORM_MONITOR_TRIGGER_SECRET`. The trigger secret must match the Supabase Edge secret. Never commit or paste secrets into source files or chat.
4. After deploying and setting all secrets, add the Actions variable `ONEFORM_MONITOR_ENABLED=true`, then manually run `workflow_dispatch` to confirm Telegram delivery and the monitor response.

The repository is public, so Copilot Automations cannot be created here. This workflow uses a scheduled GitHub-hosted runner instead; scheduled runs are best-effort and may be delayed or disabled by GitHub inactivity policies. It is not a continuously running agent.

## Gmail delivery — one-time setup

Gmail delivery requires these Supabase Edge Function secrets:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GMAIL_SENDER` (configured as `mymegasafe.security@gmail.com`)
- `HQ_EMAIL` (configured as `terakinabalu@gmail.com`)

The current Supabase project has its platform keys configured, but the Gmail-specific secrets were not present when audited. A local-only helper is present on the authorized workstation at `scripts/setup-gmail-oauth.mjs` to obtain an offline refresh token and upload the secrets to Supabase. It is intentionally excluded from Git because it handles OAuth credentials. It never writes credentials into Git.

Before running the helper:

1. In Google Cloud Console, ensure the Gmail API is enabled.
2. In the same OAuth Web Client already used by Supabase Google sign-in, add this Authorized redirect URI exactly: `http://localhost:8765/oauth2callback`.
3. Run `node scripts/setup-gmail-oauth.mjs` from the repository root.
4. Enter the existing OAuth Client ID and Client Secret in the local terminal. The browser opens; sign in as `mymegasafe.security@gmail.com` and grant Gmail send access.
5. The helper uploads the secrets through the authenticated Supabase CLI and removes its temporary secret file.

Do not paste OAuth secrets or refresh tokens into ChatGPT, GitHub, `config.js`, or any committed file.

## Database and migration discipline

- The production schema is authoritative. It uses `applications.insurance_type`, `applications.form_data`, and roles `agent` / `admin`.
- Multi-form customer cases use `customer_cases` as the grouping record and `applications.customer_case_id` to associate independently reviewed forms. A case allows one application per insurance type. `customer_case_links` stores only a hashed capability and is inaccessible to `anon` and `authenticated`; use the `customer-portal` Edge Function for all customer-case operations.
- A customer case permits one active application per insurance type. Case and application writes that set the association are server-managed; the public customer never receives direct table access or Supabase service-role credentials.
- New profile creation uses a server-side Auth trigger with a non-empty name fallback and always creates an inactive `agent`.
- Legacy permissive RLS policies from the old scaffold were removed. Current owner/admin policies and server-only link/outbox policies remain.
- A pre-repair schema snapshot was inspected during the 30 November repair but is not committed. Create a fresh database backup before any future destructive change.
- Never run the removed legacy scaffold migrations `202611270001`, `202611270002`, `20261128014500`, `20261128021000`, or `20261128125600` against production. Their content remains in Git history; they were not part of the live migration history.
- Before future destructive changes: create a database backup, inspect actual production constraints/policies, test a new migration, and preserve application/customer records unless the business owner explicitly approves their deletion.

## Tests

```powershell
npm test
npm run test:smoke
```

- `npm test`: JavaScript syntax and form/template consistency.
- `npm run test:smoke`: checks the deployed Edge Functions reject missing sessions and invalid customer tokens. It does not create customer data or send email.

## Current limitations / release gate

- Gmail delivery remains queued until the Gmail OAuth secrets above are configured and verified with a real test submission.
- Supporting documents are stored privately with `pending` scan status and are not automatically attached to email until a scanning workflow is approved.
- The generated PDF includes a complete structured summary page and overlays the key fields onto the original template. Each official PDF page still requires business-owner review before treating the output as a legally approved final insurance proposal.
- Do not accept real customer data until a controlled end-to-end test has verified link creation, customer submission, PDF download, Gmail delivery, and HQ review.

## Mandatory customer-link branding policy — Generali OneForm

This is a production requirement for every new customer link created by **HQ or any active Agent**. Do not weaken or bypass it in future changes.

- Canonical customer URL base: `https://megasafesecurity.github.io/generali-oneform/` (the `generali-oneform` path is the brand identifier).
- Every newly generated link must be short and use only the 16-character `shortCode` query parameter: `?l=<shortCode>`.
- The dashboard must reject link creation for display/share if `shortCode` is missing or malformed. Never fall back to the 64-character raw token when constructing a URL.
- Supabase `customer-portal` generates the short code, stores its SHA-256 digest in `guest_links.short_code_hash`, and resolves it by hash. The raw 256-bit token and its hash remain only for backward compatibility; do not expose the raw token in newly generated URLs.
- Existing legacy links (including `#customer=...` and 64-character tokens) must continue to resolve until their existing expiry/revocation/use limits apply. Do not invalidate old links as part of this policy.
- Keep the same branded URL format in the dashboard copy field and WhatsApp share text. This policy applies to all future PI, PL and GPA/Biz PA links.
- Tests in `tests/customer-short-links.test.cjs` must enforce the branded base, 16-character short code, no long-token fallback, hashed storage and legacy-link compatibility.

The short URL is a bearer credential: share it privately with its intended customer only.

## GPA/Biz PA PDF field mapping — renderer 26

- Keep the original Generali Biz PA Proposal template unchanged.
- Page 2: map both contact persons’ name, designation and contact number inside their blank cells, below the printed bilingual labels. Preserve the visual order shown on the official form and keep the insurance period row clear.
- Page 3: map the editable witnessName field below the printed “Witnessed by / Disaksikan oleh” label. Map agentNameCode immediately after the printed “Agent’s Name Code / Kod Nama Ejen” label in the Agent Use Only section.
- Page 1: print companyRegistrationNo beneath the bilingual “Company Registration / Business License No. / Pendaftaran Syarikat / No. Lesen Perniagaan” label, in a 260pt-wide, one-line 9pt cell. This accommodates identifiers such as “1403636-X / 202101003338”; do not send this field to LAMPIRAN JAWAPAN. SST remains in its separate right-hand field.
- Increment PDF_RENDER_VERSION in both application-finalize and customer-portal together whenever these PDF coordinates change, so existing downloads regenerate from the same renderer version.
- Regression checks: npm test, npm run test:smoke, git diff --check, and inspect the next generated GPA PDF with realistic company registration, witness name, Agent’s Name Code and both contact persons populated.

## GPA customer form contact and witness fields
- Contact Person 1 and Contact Person 2 are separate schema sections/cards, not part of Subsidiaries and General Questions.
- GPA witness name is optional. Never prefill agent/broker signature name with a fixed staff name; customer-supplied witnessName remains the optional witnessed-by name.

## Global form entry rules and Fidelity Guarantee Insurance
- Text answers are normalized to uppercase in the customer form and final PDF; PDF answer text uses Helvetica 9pt. Email and date controls keep their native formats.
- Numeric-keyboard hints are used for telephone, contact phone, NRIC/IC, postcode and numeric amount/count fields. Company registration numbers remain free-text to preserve mixed formats such as 1403636-X /202101003338.
- Fidelity Guarantee Insurance uses the original templates/Fidelity Guarantee Insurance.pdf (5 pages). Only pages 1–3 receive answer overlays; pages 4–5 remain the original privacy notice. The overlay mapping is a first implementation and must pass visual QA against a rendered sample before customer release.

## Fidelity Guarantee Insurance release notes
- Original 5-page Generali Fidelity Guarantee Insurance PDF is retained unchanged and served from templates/Fidelity Guarantee Insurance.pdf.
- Customer fields cover proposer/date, identity, postal/business/contact details, insurance period, property location/postcodes, employee rows, risk questions, third-party verification and declaration.
- Employee table input is one employee per line: Name / Designation | Years of Service | Limit per Employee | Aggregate Limit. The PDF renderer places each value into its own original table column.
- A 5-page test PDF was rendered from the original template and visually checked on pages 1–3; privacy notice pages 4–5 remain untouched. Answers render uppercase in Helvetica 9pt.

## FGI layout and Biz PA automatic fields — 2026-12-11
- FGI original template remains unchanged. Proposer Business, Telephone and insurance-period baselines are separated; property-location writing is constrained to three lines and leaves room for the postcode.
- FGI employee table accepts up to 14 rows on its original page; additional rows flow to the existing continuation area rather than overlapping the question section.
- Third-party verification signature, name, NRIC and date are explicitly Optional and are not required for submission. Core proposer/insurance details and declaration remain as defined by the original application workflow.
- Biz PA insured-person Occupation Class is a dropdown (Class 1 & 2 / Class 3). Plan, Additional Benefits and per-member premium are generated from the selected overall plan, class and optional benefit toggles; customers cannot type over these calculated values.
- Occupation Class must be selected according to the insurer's occupation classification. The project does not contain an authoritative occupation-to-class mapping, so the app does not guess a class from a job title.
