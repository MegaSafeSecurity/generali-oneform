# Generali OneForm — Multi-form Customer Journey (PI + PL + GPA)

## Product decision
HQ and Agents create one branded customer link for a three-form application pack: PI, Public Liability (PL), and Group Personal Accident (GPA / Biz PA). FGI remains a separate product and must not be silently included in this pack.

## Staff dashboard UX
- Replace the single-form selector in the create-link panel with a clear "PI + PL + GPA" pack selection.
- One customer email field, one create-link action, one short branded URL, and one copy/share action.
- Keep the existing Applications and Agents navigation, but group pack records under one customer/application-pack row.
- The pack row shows three per-form statuses (Not started / In progress / Submitted / Needs correction), overall progress, customer email, reference numbers, and last activity.
- Expand a pack row to inspect each form separately and retain each existing PDF, edit, archive, and audit workflow.
- Preserve FGI as a separate create-link option and separate application row.

## Customer landing UX
- Opening the single URL shows a Generali OneForm welcome page with three distinct cards: PI, PL, and GPA.
- Each card has its own short description, status, progress indicator, and "Start / Continue / View submitted" action.
- Customer can choose the order; no forced sequence.
- Shared company/customer details are reused across all three forms and remain editable.
- Save each form independently. Returning to the pack landing page must preserve progress in all forms.
- A customer must not be able to access another customer's pack by changing IDs; the bundle token is a high-entropy capability credential stored only as a hash.

## Backend and data model (required before enabling production)
- Add an application-pack table with UUID, owner agent, customer email, created/expiry/revocation timestamps, and a hash of the bundle token.
- Add a join table linking the pack to exactly one PI, one PL, and one GPA application; enforce uniqueness by pack and form type.
- Add authenticated staff action to create the pack transactionally: create the three application records, three guest-link records or pack-scoped grants, and the pack record; roll back if any step fails.
- Add public bundle-load action that validates token hash, expiry, revocation and use policy, then returns only the three pack members and safe status metadata.
- Public form load/save/submit/download actions must validate the bundle grant and selected application membership. Do not weaken existing single-form capability-token checks.
- Correction links must be pack-aware and must not accidentally revoke access to the other two forms.
- Keep existing legacy PI/PL/GPA/FGI links working.
- Use database constraints and integration tests for partial creation, expired/revoked links, cross-pack ID substitution, concurrent saves, and per-form submit/download isolation.

## Visual direction
- Generali red as a restrained accent, white surfaces, charcoal typography, generous spacing, clear status colors, responsive layout.
- Staff: compact operational dashboard with a single pack composer and grouped application rows.
- Customer: welcoming three-card selector, clear progress, accessible contrast and large touch targets.
- BM/EN translations for every new label and status.
- Do not redesign or alter original Generali PDF templates or existing PDF rendering coordinates.

## Acceptance checks
1. HQ and Agent each create exactly one link for a PI+PL+GPA pack.
2. One link opens exactly three separate form cards.
3. Customer can start forms in any order and return later without losing progress.
4. Submitting one form does not submit or lock the other two.
5. All three final PDFs remain separately generated and downloadable.
6. Staff dashboard groups the three records into one pack row while preserving individual form actions.
7. Existing FGI standalone flow and all legacy links continue to work.
8. Security tests prove a bundle token cannot read or mutate applications outside its pack.
