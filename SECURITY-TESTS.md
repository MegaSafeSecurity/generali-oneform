# Generali OneForm — production security test plan

Use a non-production project with synthetic users for destructive and cross-user tests. The live project currently has these explicitly provisioned identities:

- HQ: `terakinabalu@gmail.com` — `admin`, active
- Agent: `megasafe.my@gmail.com` — `agent`, active
- Agent: `mymegasafe.security@gmail.com` — `agent`, active

## Database / RLS tests

- [ ] Anonymous request cannot read profiles, applications, application_documents, application_events, customer_links, guest_links, email_submissions or email_outbox.
- [ ] Agent A can read only applications where agent_id = Agent A.
- [ ] Agent B cannot read Agent A's application, even when UUID is known.
- [ ] Pending Agent cannot create an application.
- [ ] Agent can create only an owned draft; the client must explicitly set status=draft because the live database default is submitted.
- [ ] Direct PostgREST updates remain restricted by RLS and column grants; staff edits after submission must use authenticated `staff_save`, which checks role, ownership, allowed status and `expected_updated_at`, then records an audit event.
- [ ] Agent cannot change agent_id, reference_no, insurance_type, status or submitted_at through direct PostgREST requests.
- [ ] Customer edits after submission are allowed only through a valid, unexpired customer capability link; no direct application-table access is granted.
- [ ] HQ can read all application rows; only trusted provisioning can assign role=admin.
- [ ] Legacy permissive policies from the initial scaffold remain absent.
- [ ] customer_links, guest_links, email_outbox, application_packs, application_pack_items and guest_pack_links remain server-only.
- [ ] Anonymous and authenticated roles cannot read or mutate pack tables; only trusted Edge Functions using service_role can.
- [ ] PI, PL, GPA and FGI all remain valid application types; FGI remains a standalone flow.
- [ ] Service-role operations are used only inside trusted Edge Functions.

## Customer-link tests

- [ ] Underlying capability and child tokens are 256-bit HMAC values; branded short codes are 96-bit random-looking values; only SHA-256 digests are stored.
- [ ] Single-form and pack links expire after seven days; a pack correction may extend the parent and its active child links.
- [ ] `max_uses` limits successful submissions (one for an initial link, up to five for a correction/pack child link); customer saves and PDF downloads do not consume another submission.
- [ ] A customer may edit after submission until the link expires or is revoked.
- [ ] Pack child tokens revalidate the parent pack link on every request; parent expiry or revocation blocks every child token.
- [ ] A correction link rotates only the targeted pack form's `link_version`; the other two forms remain accessible.
- [ ] Expired, revoked and unknown tokens are rejected.
- [ ] Customer cannot read application tables directly through PostgREST.
- [ ] A submitted customer can download only their own final PDF through a time-limited signed URL.

## Storage tests

- [ ] Bucket `private-application-files` is not public.
- [ ] Anonymous download of stored files fails.
- [ ] Customer upload accepts only PNG/JPEG/PDF with per-document size limits.
- [ ] Customer cannot write outside the application ID folder assigned by the Edge Function.
- [ ] Supporting documents remain pending scan and are not attached to outbound email until a scanner/approval workflow marks them clean.
- [ ] Agent A cannot read Agent B's stored objects.

## Auth tests

- [ ] Public signup creates an inactive agent profile only.
- [ ] Client cannot set role=admin or is_active=true through user metadata.
- [ ] HQ email/password login, session reload, logout and password recovery work.
- [ ] Google OAuth redirect origin is allowlisted.
- [ ] Session expiry clears access to protected dashboard actions.
- [ ] HQ and Agent accounts are separate identities.

## PDF and email tests

- [ ] PI, PL and GPA schema field IDs are unique and versioned.
- [ ] Final PDF contains a complete submission summary and the matching original Generali PDF template.
- [ ] PDF page-by-page field overlay reviewed by the business owner against the official source PDFs.
- [ ] Signature and company stamp are embedded correctly when supplied.
- [ ] PDF is stored in the private bucket and recorded in application_documents.
- [ ] One email_submissions and email_outbox item is created per submission attempt.
- [ ] Gmail delivery is tested using the approved sender mailbox and HQ recipient.
- [ ] Duplicate sends are prevented by outbox claim/idempotency.
- [ ] Failed email can be retried and records the error code without exposing credentials.

## Release gate

- [ ] All tests above executed and recorded.
- [ ] Gmail OAuth secrets are configured in Supabase Edge Function secrets.
- [ ] MFA, rate limiting, malware scanning, audit retention and backup/restore are approved.
- [ ] Business owner and security reviewer approve production use.
