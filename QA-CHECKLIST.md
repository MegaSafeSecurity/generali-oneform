# Generali OneForm — QA / production release checklist

## Implemented in the Supabase repair branch (not yet live-verified)
- [x] Supabase email/password sign-in and signup client flow
- [x] Google OAuth redirect client flow
- [x] Password recovery request
- [x] Pending-agent approval screen
- [x] Role-aware application list (RLS is expected to filter rows)
- [x] Signup trigger creates inactive agent profile; public signup cannot select HQ role
- [x] Draft-only application insert/update guards and protected-field trigger
- [x] Private Storage bucket and owner/HQ policy baseline
- [x] Original interface, logo, CSS and PDF templates retained

## Must be completed before production
- [ ] Add public anon/publishable key to config.js and test approved domains
- [ ] Run both database migrations in a non-production Supabase project; inspect SQL errors
- [ ] Provision HQ role through a trusted admin-only process
- [ ] Run all tests in SECURITY-TESTS.md with two agents and one HQ account
- [ ] Add MFA, session refresh/expiry policy, rate limits and audit logging
- [ ] Implement secure customer-link issuance, hash-at-rest, expiry and one-time use
- [ ] Implement customer form and server-side submission workflow
- [ ] Map every PI/PL/Biz PA field to the original 18 PDF pages and obtain business-owner signoff
- [ ] Generate final PDFs and verify each field/checkbox/signature/stamp placement
- [ ] Implement private uploads, signed downloads, MIME/size checks and malware scanning
- [ ] Implement Gmail API sender with server-only OAuth secrets, attachments, retry and idempotency
- [ ] Confirm one shared mailbox routing without sharing user credentials
- [ ] Test e-mail delivery to the approved mailbox with non-production data
- [ ] Run browser/mobile/accessibility/load tests and backup/restore test
- [ ] Obtain Generali business owner, privacy and security approval
- [ ] Deploy only after all release gates pass

## GPA PDF regression checks
- [ ] Contact Person 1 and 2 values appear below the correct labels in the official page 2 cells.
- [ ] Witness name appears below “Witnessed by / Disaksikan oleh” on page 3.
- [ ] Agent’s Name Code is writable in the Agent Use Only field on page 3.
- [ ] Company Registration / Business License No. appears below its bilingual label and fits “1403636-X / 202101003338” on one line without a continuation page.

## GPA form UX regression checks
- [ ] Contact Person 1 and Contact Person 2 appear in separate fieldset cards, outside Subsidiaries and General Questions.
- [ ] Witness name is optional and can remain blank.
- [ ] No staff name such as JORDEN SIEW is automatically inserted in the GPA PDF.

## Uppercase, numeric entry and Fidelity Guarantee Insurance
- [ ] Text/textarea answers auto-uppercase while typing and when reopening saved forms; email/date values retain their native formats.
- [ ] Telephone, IC/NRIC, contact phone and postcode controls expose a numeric keypad hint while preserving leading zeros.
- [ ] Company registration numbers remain free-text and retain letters, hyphens and slashes.
- [x] Fidelity Guarantee Insurance original 5-page PDF is used; test render visually checked on pages 1–3 and privacy pages 4–5 remain untouched.
\n- [x] Company registration and mixed I/C-or-company-number fields stay free-text; dedicated IC/NRIC and telephone controls use numeric keypad hints.\n