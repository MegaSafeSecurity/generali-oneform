-- Add covering indexes for foreign-key columns that are not the leading
-- column of an existing index. This reduces parent-row update/delete scans
-- and keeps related-record lookups predictable as application volume grows.

CREATE INDEX IF NOT EXISTS application_documents_uploaded_by_idx
  ON public.application_documents (uploaded_by);

CREATE INDEX IF NOT EXISTS application_events_actor_id_idx
  ON public.application_events (actor_id);

CREATE INDEX IF NOT EXISTS application_files_application_id_idx
  ON public.application_files (application_id);

CREATE INDEX IF NOT EXISTS application_files_uploaded_by_idx
  ON public.application_files (uploaded_by);

CREATE INDEX IF NOT EXISTS applications_archived_by_idx
  ON public.applications (archived_by);

CREATE INDEX IF NOT EXISTS customer_links_agent_id_idx
  ON public.customer_links (agent_id);

CREATE INDEX IF NOT EXISTS email_submission_documents_document_id_idx
  ON public.email_submission_documents (document_id);

CREATE INDEX IF NOT EXISTS email_submissions_initiated_by_idx
  ON public.email_submissions (initiated_by);
