import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });

const base64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
};
const base64Url = (bytes: Uint8Array) =>
  base64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
const safeHeader = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const refreshGoogleAccessToken = async () => {
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  const refreshToken = Deno.env.get("GOOGLE_REFRESH_TOKEN");
  if (!clientId || !clientSecret || !refreshToken) return null;

  const form = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || typeof payload.access_token !== "string") {
    throw new Error("GOOGLE_TOKEN_REFRESH_FAILED");
  }
  return payload.access_token as string;
};

const buildMime = (from: string, to: string[], subject: string, body: string,
  attachments: { name: string; mime: string; bytes: Uint8Array }[]) => {
  const boundary = "oneform_" + crypto.randomUUID().replaceAll("-", "");
  const encodedSubject = base64(new TextEncoder().encode(subject));
  const lines = [
    "From: " + safeHeader(from),
    "To: " + to.map(safeHeader).join(", "),
    "Subject: =?UTF-8?B?" + encodedSubject + "?=",
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    base64(new TextEncoder().encode(body)),
  ];
  for (const attachment of attachments) {
    const fileName = safeHeader(attachment.name).replace(/"/g, "_");
    lines.push(
      "--" + boundary,
      "Content-Type: " + attachment.mime + '; name="' + fileName + '"',
      "Content-Transfer-Encoding: base64",
      'Content-Disposition: attachment; filename="' + fileName + '"',
      "",
      base64(attachment.bytes),
    );
  }
  lines.push("--" + boundary + "--", "");
  return lines.join("\r\n");
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { ok: false, code: "METHOD_NOT_ALLOWED" });

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json(503, { ok: false, code: "BACKEND_NOT_CONFIGURED" });
  // Deploy with verify_jwt=false; the internal secret is validated here.
  // Keep service keys out of Authorization to avoid conflicts with modern sb_ API keys.
  if ((req.headers.get("x-oneform-internal") || "") !== service) {
    return json(403, { ok: false, code: "SERVICE_ROLE_REQUIRED" });
  }

  const sender = Deno.env.get("GMAIL_SENDER") || "mymegasafe.security@gmail.com";
  if (!Deno.env.get("GOOGLE_CLIENT_ID") || !Deno.env.get("GOOGLE_CLIENT_SECRET") || !Deno.env.get("GOOGLE_REFRESH_TOKEN")) {
    return json(503, { ok: false, code: "EMAIL_NOT_CONFIGURED", status: "queued" });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { ok: false, code: "INVALID_JSON" }); }
  if (body.action === "customer_link") {
    const recipient = typeof body.customerEmail === "string" ? body.customerEmail.trim() : "";
    const customerUrl = typeof body.customerUrl === "string" ? body.customerUrl : "";
    const referenceNo = typeof body.referenceNo === "string" ? safeHeader(body.referenceNo) : "";
    const formType = typeof body.formType === "string" ? safeHeader(body.formType) : "";
    const expiresAt = typeof body.expiresAt === "string" ? safeHeader(body.expiresAt) : "";
    let parsedUrl: URL;
    try { parsedUrl = new URL(customerUrl); } catch { return json(400, { ok: false, code: "INVALID_CUSTOMER_LINK" }); }
    const shortCode = parsedUrl.searchParams.get("l") || "";
    const canonicalPath = parsedUrl.hostname === "megasafesecurity.github.io" && parsedUrl.pathname === "/generali-oneform/";
    if (!validEmail(recipient) || parsedUrl.protocol !== "https:" || !canonicalPath || parsedUrl.hash || parsedUrl.searchParams.size !== 1 || !/^[A-Za-z0-9_-]{16}$/.test(shortCode)) {
      return json(400, { ok: false, code: "INVALID_CUSTOMER_LINK" });
    }
    try {
      const accessToken = await refreshGoogleAccessToken();
      if (!accessToken) return json(503, { ok: false, code: "EMAIL_NOT_CONFIGURED", status: "queued" });
      const bodyText = [
        "Generali OneForm memerlukan tindakan anda.", "",
        "No. Rujukan: " + referenceNo, "Jenis borang: " + formType, "",
        "Sila buka pautan selamat di bawah untuk menyemak maklumat, melengkapkan tandatangan pemohon dan memuat naik cop syarikat:",
        customerUrl, "", "Pautan ini sah sehingga: " + expiresAt,
        "", "Jika anda tidak menjangkakan e-mel ini, sila hubungi ejen anda.",
        "E-mel ini dijana secara automatik oleh Generali OneForm.",
      ].join("\n");
      const mime = buildMime(sender, [recipient], "Generali OneForm - Sila tandatangan dan cop - " + referenceNo, bodyText, []);
      const gmailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({ raw: base64Url(new TextEncoder().encode(mime)) }),
      });
      const gmailResult = await gmailResponse.json().catch(() => ({}));
      if (!gmailResponse.ok || typeof gmailResult.id !== "string") throw new Error("GMAIL_SEND_FAILED_" + gmailResponse.status);
      return json(200, { ok: true, status: "sent", messageId: gmailResult.id });
    } catch (error) {
      const code = error instanceof Error ? error.message.slice(0, 120) : "EMAIL_SEND_FAILED";
      console.error("customer correction email failed", code);
      return json(502, { ok: false, code, status: "delivery_failed" });
    }
  }

  const submissionId = typeof body.submissionId === "string" ? body.submissionId : "";
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) return json(400, { ok: false, code: "INVALID_SUBMISSION_ID" });

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: submission, error: submissionError } = await admin.from("email_submissions")
    .select("id,application_id,from_address,to_addresses,subject,status")
    .eq("id", submissionId).maybeSingle();
  if (submissionError || !submission) return json(404, { ok: false, code: "SUBMISSION_NOT_FOUND" });
  if (submission.status === "sent") return json(200, { ok: true, status: "sent", idempotent: true });

  const { data: outbox, error: outboxError } = await admin.from("email_outbox")
    .select("id,status,attempts,next_attempt_at")
    .eq("submission_id", submissionId).maybeSingle();
  if (outboxError || !outbox) return json(404, { ok: false, code: "OUTBOX_NOT_FOUND" });
  if (outbox.status === "sent") return json(200, { ok: true, status: "sent", idempotent: true });
  if (outbox.status === "processing") return json(202, { ok: true, status: "processing" });
  if (outbox.next_attempt_at && new Date(outbox.next_attempt_at).getTime() > Date.now()) {
    return json(202, { ok: true, status: outbox.status, retryAfter: outbox.next_attempt_at });
  }

  const nextAttempts = Number(outbox.attempts || 0) + 1;
  const { data: claimed, error: claimError } = await admin.from("email_outbox")
    .update({ status: "processing", attempts: nextAttempts, locked_at: new Date().toISOString(), last_error_code: null })
    .eq("id", outbox.id).eq("status", outbox.status)
    .select("id").maybeSingle();
  if (claimError || !claimed) return json(202, { ok: true, status: "processing" });

  await admin.from("email_submissions").update({ status: "sending", error_code: null }).eq("id", submissionId);

  try {
    const recipients = Array.isArray(submission.to_addresses)
      ? (submission.to_addresses as unknown[]).filter((v): v is string => typeof v === "string" && validEmail(v))
      : [];
    if (!recipients.length) throw new Error("NO_VALID_RECIPIENT");
    if (!validEmail(sender)) throw new Error("INVALID_GMAIL_SENDER");

    const { data: application } = await admin.from("applications")
      .select("reference_no,insurance_type,customer_email,agent_id")
      .eq("id", submission.application_id).maybeSingle();
    if (!application) throw new Error("APPLICATION_NOT_FOUND");
    const { data: agent } = await admin.from("profiles").select("full_name").eq("id", application.agent_id).maybeSingle();

    const { data: links } = await admin.from("email_submission_documents")
      .select("document_id").eq("submission_id", submissionId);
    const documentIds = (links || []).map((x) => x.document_id);
    const { data: documents } = documentIds.length
      ? await admin.from("application_documents")
          .select("document_type,storage_bucket,storage_path,original_filename,mime_type,scan_status")
          .in("id", documentIds)
      : { data: [] as any[] };

    const attachments: { name: string; mime: string; bytes: Uint8Array }[] = [];
    for (const document of documents || []) {
      if (document.scan_status !== "clean") continue;
      if (!["completed_form_pdf"].includes(document.document_type)) continue;
      const { data: blob, error: downloadError } = await admin.storage
        .from(document.storage_bucket).download(document.storage_path);
      if (downloadError || !blob) continue;
      attachments.push({
        name: document.original_filename,
        mime: document.mime_type,
        bytes: new Uint8Array(await blob.arrayBuffer()),
      });
    }
    if (!attachments.length) throw new Error("PDF_ATTACHMENT_MISSING");

    const accessToken = await refreshGoogleAccessToken();
    if (!accessToken) throw new Error("EMAIL_NOT_CONFIGURED");

    const bodyText = [
      "Generali OneForm menerima permohonan baharu.",
      "",
      "No. Rujukan: " + application.reference_no,
      "Jenis borang: " + application.insurance_type,
      "E-mel pelanggan: " + (application.customer_email || "-"),
      "Ejen: " + (agent?.full_name || "-"),
      "Status: Permohonan dihantar",
      "",
      "PDF permohonan lengkap dilampirkan.",
      "Sila log masuk ke Generali OneForm untuk semakan dan tindakan lanjut.",
      "",
      "E-mel ini dijana secara automatik oleh Generali OneForm.",
    ].join("\n");

    const mime = buildMime(sender, recipients, submission.subject, bodyText, attachments);
    const gmailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: base64Url(new TextEncoder().encode(mime)) }),
    });
    const gmailResult = await gmailResponse.json().catch(() => ({}));
    if (!gmailResponse.ok || typeof gmailResult.id !== "string") {
      throw new Error("GMAIL_SEND_FAILED_" + gmailResponse.status);
    }

    const now = new Date().toISOString();
    await admin.from("email_submissions").update({
      status: "sent",
      gmail_message_id: gmailResult.id,
      gmail_thread_id: gmailResult.threadId || null,
      sent_at: now,
      error_code: null,
    }).eq("id", submissionId);
    await admin.from("email_outbox").update({
      status: "sent",
      locked_at: null,
      last_error_code: null,
    }).eq("id", outbox.id);
    await admin.from("applications").update({ status: "email_sent", updated_at: now })
      .eq("id", submission.application_id);
    await admin.from("application_events").insert({
      application_id: submission.application_id,
      actor_type: "system",
      event_type: "application_email_sent",
      metadata: { submission_id: submissionId, gmail_message_id: gmailResult.id },
    });
    return json(200, { ok: true, status: "sent", messageId: gmailResult.id });
  } catch (error) {
    const code = error instanceof Error ? error.message.slice(0, 120) : "EMAIL_SEND_FAILED";
    const retryMinutes = Math.min(60, 5 * Math.max(1, nextAttempts));
    const nextRetry = new Date(Date.now() + retryMinutes * 60_000).toISOString();
    await admin.from("email_submissions").update({ status: "delivery_failed", error_code: code }).eq("id", submissionId);
    await admin.from("email_outbox").update({
      status: "failed",
      locked_at: null,
      last_error_code: code,
      next_attempt_at: nextRetry,
    }).eq("id", outbox.id);
    await admin.from("applications").update({ status: "delivery_failed", updated_at: new Date().toISOString() })
      .eq("id", submission.application_id);
    await admin.from("application_events").insert({
      application_id: submission.application_id,
      actor_type: "system",
      event_type: "application_email_failed",
      metadata: { submission_id: submissionId, error_code: code, retry_at: nextRetry },
    });
    console.error("email delivery failed", code);
    return json(502, { ok: false, code, status: "delivery_failed", retryAt: nextRetry });
  }
});
