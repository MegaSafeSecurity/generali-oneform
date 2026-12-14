# Generali OneForm — Technical Audit Record

**Audit date:** 12 December 2026  
**Repository:** `MegaSafeSecurity/generali-oneform`  
**Runtime:** Static HTML/CSS/Vanilla JS + Supabase Edge Functions  
**Deployment:** GitHub Pages

## Completed in this audit cycle

### Customer routing and reliability
- Added a boot/loading view so customer capability links are resolved before the staff login view is shown.
- Updated the app asset cache key so browsers do not retain the previous customer-routing JavaScript.
- Added a Playwright regression for customer link refresh and the no-staff-login-flash behavior.
- Added the staff-only `repair_customer_link` action in the earlier customer-link repair release. It requires an active parent pack link and an eligible, non-archived application.

### Runtime loading
- Replaced the unpinned jsDelivr Supabase SDK URL with the official Supabase JS UMD bundle pinned to v2.120.0 and self-hosted under `assets/vendor/`.
- Added the corresponding MIT license notice.
- Added `defer` to ordered scripts; script order is preserved.
- Removed the SDK CDN origin from `script-src` in the Content Security Policy.

### Accessibility and UI quality
- Increased muted text contrast to `#626e7e`.
- Corrected accessible naming for the Generali brand link and EN/BM language control.
- Added axe-core WCAG 2.2 A/AA checks for login, customer pack overview, PI, PL and GPA/Biz PA forms.
- Existing brand styling and original form structure were retained; no React runtime or Tailwind build pipeline was added.

### Supabase database and security
- Added indexes for eight foreign-key columns flagged by the Supabase Performance Advisor.
- Rechecked the Performance Advisor: no remaining performance warnings.
- Confirmed RLS is enabled on all public tables.
- Confirmed the customer document bucket is private.
- No login, Google Authentication, Device Session, PDF field mapping, or official PDF template logic was changed.

### Public repository hygiene
- Removed the customer-specific FALCON Services Borneo PL reference PDF from the current public branch and Pages output.
- Removed temporary root-level PDF inspection scripts and a local PI audit helper.
- Added ignore rules for the removed reference document and private-reference folder.
- **Historical Git note:** earlier commits still contain the removed PDF and diagnostic paths. A full purge requires a coordinated history rewrite/force-push; that destructive operation was not performed in this audit cycle.

### Automated monitoring
- Existing GitHub Actions checks run application tests, Playwright, Deno type-checking, npm audit and CodeQL.
- Added weekly Dependabot updates for npm and GitHub Actions. Updates arrive as pull requests and are not auto-merged.

## Verification recorded

- `npm test`: passed.
- Playwright browser suite: 36 tests passed across desktop Chromium and mobile Chromium in the audited branch.
- axe-core: zero WCAG 2.2 A/AA violations on the audited login, pack and PI/PL/GPA form views.
- Deno Edge Function type-check: passed in GitHub Actions.
- npm audit: zero reported vulnerabilities.
- CodeQL: passed in GitHub Actions.
- GitHub Pages deployment for the audited UI release: success.
- Live Pages check: new asset version and same-origin Supabase SDK were served; the removed customer reference PDF returned HTTP 404.
- Supabase Edge Functions remained ACTIVE: `customer-portal` v50, `application-finalize` v42, `email-notify` v4.

## Intentional duplication retained

- `.agents/skills/ui-ux-pro-max` and `.claude/skills/ui-ux-pro-max` are mirrored skill installations for different coding agents, not duplicated application runtime code.
- `scripts/_renderer-test.ts` intentionally mirrors PDF renderer helpers so the Node PDF layout test can compare renderer functions against the Edge Function source and detect drift. Refactoring this safely requires a shared renderer module and PDF-output regression checks.
- Small CORS/JSON response helpers are repeated across isolated Edge Functions. They remain self-contained rather than adding a shared abstraction for a small amount of code.

## Remaining known limitations

1. Supabase Security Advisor still reports `auth_leaked_password_protection` disabled. The setting was not changed because it depends on the Auth feature availability for the current Supabase plan.
2. The customer reference PDF is removed from current Pages output, but remains in historical Git commits until history is rewritten.
3. The real customer capability URL was not replayed by automated browser tests; synthetic test links were used to avoid exposing a live customer capability token in test logs.
4. No Lighthouse before/after score is claimed. The changes remove an external SDK CDN dependency and defer scripts, but numerical performance benchmarking remains a separate task.
5. Authenticated HQ/Agent journeys still require end-to-end verification with a permitted staff session; auth and device-session code was deliberately left unchanged.

## Design implementation decision

The UI UX Pro Max design system remains the primary design guide. 21st.dev, ForgeUI and UILora are used as component/layout references, but their framework-oriented components are not direct drop-ins for this Vanilla JS/CSS portal. Their useful layout and interaction patterns are adapted without adding a React/Tailwind runtime or build pipeline. CSS/HTML-only ideas from Uiverse can be adapted where they improve the current brand system without increasing dependencies. Mobbin was not purchased or added.


## Follow-up review — 12 December 2026

- Corrected the Playwright Supabase UMD setup: tests no longer shadow the SDK's global before the pinned bundle loads. GitHub Actions checks, Deno type-check, CodeQL and dependency audit passed after merge.
- Applied a Ponytail behavior-preserving extraction in `app.js`: the Biz PA insured-person editor now has its own `makeInsuredPersonsField` renderer, leaving `makeField` focused on the standard field path.
- Added browser regression coverage for insured-person add/remove behavior and retained values on desktop/mobile.
- Added a performance guard proving the 42 MB IS-Net ONNX model and 12 MB ONNX Runtime WASM are not requested during the initial login-page load. They remain on-demand for background removal.
- Follow-up local verification: `npm test` passed; Playwright 40/40 passed across desktop Chromium and mobile Chromium; `npm audit --audit-level=high` reported zero vulnerabilities.
- Supabase advisor recheck: no active performance warnings; 15 unused-index notices remain informational. They were not dropped automatically because the database workload is still developing. All 13 public tables retain RLS, and the customer documents bucket remains private.
- The Supabase Auth leaked-password-protection warning remains a known plan-level limitation; no auth setting was changed.



## Customer-link retry hardening — 12 December 2026

- Confirmed `guest_links.token_hash` has a unique index. The repair, correction-link and restore paths derive deterministic child tokens from the pack/application/link version.
- Found that a failed rotation can leave the deterministic token row revoked while the version is rolled back. A later retry previously attempted a plain insert and could hit the unique `token_hash` constraint.
- Changed all three paths to upsert by `token_hash`, reactivating the same row with the current parent expiry and resetting its bounded use counter. Existing rollback/revocation behavior remains in place.
- Added a regression check covering repair, correction and restore paths. The test failed against the previous implementation and passes with the fix.
- `application_events.event_type` is plain text, so the `customer_link_repaired` audit event does not depend on an enum migration.



## Frontend asset optimization — 12 December 2026

- Converted both official Generali logo PNG variants to lossless WebP; original PNGs remain as compatibility fallbacks.
- 1x logo: 100 KB → 53 KB (about 47% smaller).
- 2x retina logo: 658 KB → 394 KB (about 40% smaller).
- Updated the header and in-app logo placements to prefer WebP. Non-visible form/review/completion logos are lazy-loaded.
- Added a Playwright check that WebP-capable browsers use the WebP asset and do not download the PNG fallback.
- No new runtime dependency was added; the image conversion CLI was used only as a temporary development tool.
- GitHub Actions completed successfully: application/regression tests, all 42 desktop/mobile Playwright checks, Deno Edge Function type-checks, npm dependency audit and CodeQL. GitHub Pages build and deployment also completed successfully.



## HQ/Agent application-list simplification — 12 December 2026

- Centralized the localized application status labels so PI/PL/GPA pack rows and standalone application rows use the same Malay/English mapping.
- Moved PDF-ready, editable, repair-blocked and email-retry statuses into shared `Set` constants instead of rebuilding arrays for each rendered row.
- Added a regression assertion to keep the shared rules from drifting between the pack and standalone views.
- No status transitions, permissions or available actions were changed.



## Low-power navigation and status-rule cleanup — 12 December 2026

- The liquid navigation now detects compact viewports, low hardware-concurrency and low-memory devices. Those devices and users requesting reduced motion skip WebGL/refraction and use the CSS-only active pill.
- The CSS fallback removes backdrop blur to reduce GPU compositing while preserving navigation controls. Capable desktop devices retain the full liquid effect.
- HQ/Agent application-list status labels and action eligibility are centralized. Pack and standalone rows now share the same localized labels and status sets for PDF, Edit, Repair and Retry actions.
- Final verification after these changes: 44 desktop/mobile Playwright checks, application tests, Deno type-check, npm audit and CodeQL passed. GitHub Pages deployment for the low-power navigation and WebP assets completed successfully.



## Follow-up verification — 14 December 2026

- Main branch includes PDF renderer v30 (0621a97, merged from PR #72). The GPA insured-person text path now wraps long names within the existing cells; the GPA company address baseline was raised; PL declaration name/designation and month-year fields were widened. Original Generali templates remain the rendering source.
- Production Supabase project is ACTIVE_HEALTHY. Edge Functions are ACTIVE: application-finalize v43, customer-portal v52, email-notify v4.
- Local verification on main: npm test passed; npm run test:e2e -- --workers=1 passed 44/44 desktop/mobile Chromium checks; npm run test:smoke passed unauthenticated-access checks for customer links, HQ invitations, staff downloads, PDF finalizer and email sender; npm audit --audit-level=high reported zero vulnerabilities; git diff --check passed.
- Current Supabase issue scan: all 13 public tables have RLS enabled; the private-application-files bucket is private and accepts PDF/PNG/JPEG uploads with a 20 MiB limit. No public table was found with RLS disabled.
- Remaining Supabase notices: leaked-password protection is disabled (security warning); 15 indexes are marked unused (informational). No Auth setting or index was changed: Auth changes are outside this renderer task, and unused-index notices need real workload review before removal.
- Local Deno CLI is not installed, so Edge Function type-check was not repeated locally in this pass. Do not interpret this as a failed type-check; rely on the repository CI result for that check.
- The two customer-provided render29 PDFs were found in Downloads. The current local environment lacks a working PDF inspection/render dependency, so the new production v30 PDFs have not been visually verified against those customer-specific pages in this pass. Automated renderer/layout tests pass, but visual PDF confirmation remains an explicit release check.
- No changes were made to Login, Google Authentication, device sessions, RLS policies, database schema, or customer records during this verification pass.


## PL renderer v31 correction — 14 December 2026

- Corrected the PL Period of Insurance end-date X position on page 1 so the date begins within the printed end-date rule instead of after it.
- Repositioned PL page 3 answers for 10(a) “For any one accident”, 10(b) “For the above term of insurance” and 11 “Title and details of the project/contract” to the answer rules beneath each prompt.
- Kept the official Generali PDF artwork, printed wording, boxes and lines unchanged. Only overlay coordinates and renderer version changed.
- Bumped the renderer cache suffix to v31 in application-finalize and customer-portal, so the same existing application can regenerate current PDFs on download; customers do not need to submit a new application.
- Generated a deterministic local PL fixture using the renderer harness and visually checked page 1 and page 3 in the browser PDF viewer. The end date now aligns with its line; all three page 3 answers sit below their prompts on the intended rules. This is a fixture check, not a claim that an individual customer submitted PDF was inspected.
- npm test passed; npm run test:smoke passed; Playwright passed 44/44 desktop/mobile Chromium checks; git diff --check passed.
- Supabase Edge Functions deployed and ACTIVE: application-finalize v44 and customer-portal v53. Their existing verify_jwt=false configuration was preserved; no authentication behavior was changed.
- No Login, Google Authentication, Device Session, database schema, RLS policy, or customer record was modified.


## PL renderer v32 correction — 14 December 2026

- Rechecked the official Public-Liability-02-2025.pdf page 1 text positions with PDF.js. The printed prompt is one text run at x=44.9, y=297 with width 212 pt; “Period of Insurance: From ” occupies about 93.6 pt, so the first date previously started inside the word “From”.
- Moved the From and To values into their respective underscore runs: From x=140, To x=204, both y=297 with 53 pt maximum width. The printed question and original rule artwork remain unchanged.
- Bumped the renderer cache suffix to v32 in application-finalize and customer-portal so existing applications regenerate the corrected PDF when downloaded again.
- Rendered a deterministic PL fixture and visually inspected the page 1 crop: both dates sit on their printed lines; the full question remains readable with no overlap. This verifies the test fixture, not an individual customer record.
- npm test passed; npm run test:smoke passed; Playwright passed 44/44 desktop/mobile Chromium checks; git diff --check passed.
- No Login, Google Authentication, Device Session, database schema, RLS policy, or customer record was modified.


## PI renderer v33 correction — 14 December 2026

- Rechecked the official PI-Security-Guards-02-2025.pdf text layer and field map. The customer-reported value 01260019 is stored in the PI kdnLicenseNo field; it is not stray template artwork, so the value is retained and aligned with the KDN licence answer area.
- Raised the Head Office address overlay above the printed rule and adjusted the KDN licence number/expiry baselines so the answers sit clear of the printed prompt and line.
- Moved all three Question 11 turnover amounts into the amount column immediately after the preprinted RM labels. Values no longer cover the financial-year descriptions.
- Replaced the free-text activity overlay with a row-aware percentage mapper for the ten printed activity rows. Numeric values are right-aligned immediately before each original printed % sign; a single 100% is placed in the first percentage cell, and multiline entries map to subsequent rows.
- PI multiline answers, including Question 12(b) background-check details, now wrap to the next existing answer line. Long PI text is fitted to the available printed lines; PI no longer creates a LAMPIRAN JAWAPAN continuation page. Other form types retain their existing continuation behavior.
- Renderer cache suffix bumped to v33 in application-finalize and customer-portal. Existing PI applications can regenerate the corrected PDF when downloaded again; customers do not need to re-enter or resubmit their forms.
- Deterministic PI fixture verified through PDF.js text extraction: 6 original pages retained; no appendix heading; address, licence number and expiry, all three turnover figures, two background-check answer lines, and the 100 value were extracted at the intended coordinates. The numeric 100 ends at x=543.5 while the original printed percent sign starts at x=545.5. This is a fixture/text-position check, not a claim that an individual customer PDF was visually inspected.
- npm test passed; npm run test:smoke passed; Playwright passed 44/44 desktop/mobile Chromium checks; npm audit --audit-level=high reported zero vulnerabilities; git diff --check passed. Deno Edge Function type-check and CodeQL passed in GitHub Actions. Supabase Edge Functions are ACTIVE: application-finalize v46 and customer-portal v55; verify_jwt=false was preserved on both.
- No Login, Google Authentication, Device Session, database schema, RLS policy, or customer record was modified.
