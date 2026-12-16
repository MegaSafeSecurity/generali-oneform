import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// Supabase Edge Runtime provides this global at runtime; declare it for standalone type-checking.
declare const EdgeRuntime: { waitUntil: (promise: Promise<unknown>) => void };

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

const sha256 = async (value: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));

const sha256Bytes = async (value: Uint8Array) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(value).buffer as ArrayBuffer)));

const hmacBytes = async (secret: string, value: string) => {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret).buffer as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value).buffer as ArrayBuffer));
};
const hmacHex = async (secret: string, value: string) => hex(await hmacBytes(secret, value));
const uuidFromHmac = async (secret: string, value: string) => {
  const bytes = (await hmacBytes(secret, value)).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const id = hex(bytes);
  return id.slice(0, 8) + "-" + id.slice(8, 12) + "-" + id.slice(12, 16) + "-" + id.slice(16, 20) + "-" + id.slice(20);
};

const validType = (value: unknown) => ["PI", "PL", "GPA", "FGI"].includes(String(value));
const PDF_RENDER_VERSION = "43";
const PDF_RENDER_SUFFIX = "-render" + PDF_RENDER_VERSION;
const validPayload = (value: unknown) =>
  value !== null && typeof value === "object" && !Array.isArray(value)
  && JSON.stringify(value).length <= 200_000;


// Keep company identifiers separate: PI business-registration number, PL identity/company
// number and GPA company-registration/business-licence number are not interchangeable.
// The KDN eSIMS licence number is also a separate field and must never replace SSM numbers.
const sharedProfileMaps: Record<string, Record<string, string>> = {
  // Share only fields that have an equivalent field in the destination form.
  // Registration, KDN eSIMS and PL identity/company numbers are intentionally separate.
  PI: { companyName: "companyName", proposalDate: "proposalDate", piBusinessRegistrationNo: "businessRegistrationNo", kdnEsimsNo: "kdnLicenseNo", address: "headOfficeAddress" },
  PL: { companyName: "proposerName", proposalDate: "proposalDate", plIdentityNo: "identityNo", address: "postalAddress", postcode: "postcode", telephone: "telephone", natureOfBusiness: "occupation" },
  GPA: { companyName: "companyName", proposalDate: "proposalDate", gpaCompanyRegistrationNo: "companyRegistrationNo", address: "companyAddress", postcode: "postcode", telephone: "telephone", email: "email", natureOfBusiness: "natureOfBusiness" },
  FGI: { companyName: "fgiProposerName", address: "fgiPostalAddress", postcode: "fgiPostcode" },
};
const buildSharedProfile = async (admin: any, application: any) => {
  const shared: Record<string, string> = {};
  const mergeRows = (rows: any[]) => {
    for (const row of rows || []) {
      const source = row.form_data && typeof row.form_data === "object" ? row.form_data : {};
      const map = sharedProfileMaps[String(row.insurance_type)] || {};
      for (const [key, field] of Object.entries(map)) {
        const value = source[field];
        if (!shared[key] && typeof value === "string" && value.trim()) shared[key] = value.trim();
      }
    }
  };

  // Share common fields between PI, PL and GPA inside the same pack even when
  // the agent did not prefill a customer email before creating the pack.
  const { data: membership, error: membershipError } = await admin.from("application_pack_items")
    .select("pack_id").eq("application_id", application.id).maybeSingle();
  if (membershipError) console.error("pack shared profile lookup failed", membershipError.code);
  if (membership) {
    const { data: packItems, error: packItemsError } = await admin.from("application_pack_items")
      .select("application_id").eq("pack_id", membership.pack_id).neq("application_id", application.id);
    if (packItemsError) {
      console.error("pack shared profile items lookup failed", packItemsError.code);
    } else {
      const siblingIds = (packItems || []).map((item: any) => item.application_id).filter(Boolean);
      if (siblingIds.length) {
        const { data: siblings, error: siblingError } = await admin.from("applications")
          .select("insurance_type,form_data,updated_at").in("id", siblingIds)
          .is("archived_at", null).order("updated_at", { ascending: false });
        if (siblingError) console.error("pack sibling profile lookup failed", siblingError.code);
        else mergeRows(siblings || []);
      }
    }
  }

  const email = String(application.customer_email || "").trim().toLowerCase();
  if (!email || !application.agent_id) return shared;
  const { data: owner } = await admin.from("profiles").select("role").eq("id", application.agent_id).maybeSingle();
  const emailPattern = email.replace(/[\\%_]/g, "\\$&");
  let previousQuery = admin.from("applications")
    .select("insurance_type,form_data,updated_at")
    .ilike("customer_email", emailPattern)
    .neq("id", application.id).is("archived_at", null);
  if (owner?.role !== "admin") previousQuery = previousQuery.eq("agent_id", application.agent_id);
  const { data: previous, error } = await previousQuery
    .order("updated_at", { ascending: false }).limit(10);
  if (error) { console.error("shared profile lookup failed", error.code); return shared; }
  mergeRows(previous || []);
  return shared;
};

const cleanFileName = (value: string) =>
  value.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 90) || "upload";

const validMagic = (bytes: Uint8Array, mime: string) => {
  if (mime === "image/png") return bytes.length > 8 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  if (mime === "image/jpeg") return bytes.length > 3 && bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff;
  if (mime === "application/pdf") return new TextDecoder().decode(bytes.slice(0,5)) === "%PDF-";
  return false;
};

const invokeFinalize = async (url: string, anon: string, service: string, applicationId: string, action = "finalize") => {
  const response = await fetch(url + "/functions/v1/application-finalize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anon,
      // This function has verify_jwt=false and validates the private internal header itself.
      // Do not send a different secret key in Authorization: newer sb_ keys conflict at the gateway.
      "x-oneform-internal": service,
    },
    body: JSON.stringify({ applicationId, action }),
  });
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok && result.ok === true, status: response.status, result };
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { ok: false, code: "METHOD_NOT_ALLOWED" });

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json(503, { ok: false, code: "BACKEND_NOT_CONFIGURED" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid");
  } catch {
    return json(400, { ok: false, code: "INVALID_JSON" });
  }

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const action = String(body.action || "");

  if (action === "invite_hq") {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: caller, error: callerError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (callerError || !caller || caller.role !== "admin" || !caller.is_active) return json(403, { ok: false, code: "HQ_ONLY" });
    const targets: Record<string, string> = {
      "kevinlim9909@gmail.com": "KEVIN LIM",
      "cyndyliew@gmail.com": "CYNDY LIEW",
    };
    const email = String(body.email || "").trim().toLowerCase();
    const fullName = targets[email];
    if (!fullName) return json(400, { ok: false, code: "EMAIL_NOT_ALLOWLISTED" });
    const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) return json(500, { ok: false, code: "AUTH_USER_LOOKUP_FAILED" });
    const existing = listed.users.find((u) => (u.email || "").toLowerCase() === email);
    if (existing) {
      const { error: profileError } = await admin.from("profiles").upsert({
        id: existing.id, full_name: fullName, role: "admin", is_active: true,
      }, { onConflict: "id" });
      if (profileError) return json(500, { ok: false, code: "HQ_PROFILE_PROVISION_FAILED" });
      return json(200, { ok: true, invited: false, alreadyExists: true, email });
    }
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName, name: fullName },
      redirectTo: "https://megasafesecurity.github.io/generali-oneform/",
    });
    if (inviteError) {
      console.error("HQ invitation failed", inviteError.message);
      return json(500, { ok: false, code: "HQ_INVITATION_FAILED" });
    }
    return json(201, { ok: true, invited: true, email });
  }

  if (action === "staff_list_packs") {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: staff, error: staffError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (staffError || !staff || !staff.is_active || !["admin", "agent"].includes(staff.role)) {
      return json(403, { ok: false, code: "STAFF_ACCESS_REQUIRED" });
    }
    let packQuery = admin.from("application_packs")
      .select("id,agent_id,customer_email,status,created_at,updated_at,completed_at")
      .order("created_at", { ascending: false }).limit(100);
    if (staff.role !== "admin") packQuery = packQuery.eq("agent_id", staff.id);
    const { data: packs, error: packsError } = await packQuery;
    if (packsError) return json(500, { ok: false, code: "APPLICATION_PACK_LIST_FAILED" });
    if (!packs?.length) return json(200, { ok: true, packs: [] });

    const packIds = packs.map((pack) => pack.id);
    const { data: items, error: itemsError } = await admin.from("application_pack_items")
      .select("pack_id,application_id,form_type,position,link_version")
      .in("pack_id", packIds).order("position", { ascending: true });
    if (itemsError) return json(500, { ok: false, code: "APPLICATION_PACK_ITEMS_FAILED" });
    const applicationIds = (items || []).map((item) => item.application_id);
    const { data: applications, error: applicationsError } = applicationIds.length
      ? await admin.from("applications")
        .select("id,reference_no,insurance_type,status,created_at,updated_at,archived_at")
        .in("id", applicationIds)
      : { data: [], error: null };
    if (applicationsError) return json(500, { ok: false, code: "APPLICATION_PACK_APPLICATIONS_FAILED" });
    const { data: activeChildLinks, error: childLinksError } = applicationIds.length
      ? await admin.from("guest_links").select("application_id")
        .in("application_id", applicationIds).is("revoked_at", null).gt("expires_at", new Date().toISOString())
      : { data: [], error: null };
    if (childLinksError) return json(500, { ok: false, code: "APPLICATION_PACK_LINK_STATUS_FAILED" });
    const activeChildIds = new Set((activeChildLinks || []).map((link) => link.application_id));
    const appById = new Map((applications || []).map((application) => [application.id, application]));
    const formsByPack = new Map();
    for (const item of items || []) {
      const application = appById.get(item.application_id);
      if (!application) continue;
      if (!formsByPack.has(item.pack_id)) formsByPack.set(item.pack_id, []);
      formsByPack.get(item.pack_id).push({
        applicationId: application.id,
        referenceNo: application.reference_no,
        formType: application.insurance_type,
        status: application.archived_at ? "archived" : application.status,
        createdAt: application.created_at,
        updatedAt: application.updated_at,
        customerLinkAvailable: activeChildIds.has(application.id),
      });
    }
    return json(200, {
      ok: true,
      packs: packs.map((pack) => ({
        id: pack.id,
        customerEmail: pack.customer_email || "",
        status: pack.status,
        createdAt: pack.created_at,
        updatedAt: pack.updated_at,
        completedAt: pack.completed_at,
        forms: formsByPack.get(pack.id) || [],
      })),
    });
  }

  if (action === "staff_documents") {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: staff, error: staffError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (staffError || !staff || !staff.is_active || !["admin", "agent"].includes(staff.role)) {
      return json(403, { ok: false, code: "STAFF_ACCESS_REQUIRED" });
    }
    const applicationId = String(body.applicationId || "");
    if (!/^[0-9a-f-]{36}$/i.test(applicationId)) return json(400, { ok: false, code: "INVALID_APPLICATION_ID" });
    let appQuery = admin.from("applications").select("id,agent_id,reference_no").eq("id", applicationId);
    if (staff.role !== "admin") appQuery = appQuery.eq("agent_id", staff.id);
    const { data: ownedApp, error: appError } = await appQuery.maybeSingle();
    if (appError || !ownedApp) return json(404, { ok: false, code: "APPLICATION_NOT_FOUND" });
    const { data: docs, error: docsError } = await admin.from("application_documents")
      .select("id,document_type,original_filename,mime_type,byte_size,scan_status,created_at,storage_bucket,storage_path")
      .eq("application_id", applicationId).order("created_at", { ascending: true });
    if (docsError) return json(500, { ok: false, code: "DOCUMENT_LIST_FAILED" });
    const documents = await Promise.all((docs || []).map(async (doc) => {
      const { data: signed, error: signedError } = await admin.storage.from(doc.storage_bucket)
        .createSignedUrl(doc.storage_path, 600, { download: doc.original_filename });
      return {
        id: doc.id, documentType: doc.document_type, fileName: doc.original_filename,
        mimeType: doc.mime_type, byteSize: doc.byte_size, scanStatus: doc.scan_status,
        createdAt: doc.created_at, url: signedError ? null : signed?.signedUrl || null,
      };
    }));
    return json(200, { ok: true, referenceNo: ownedApp.reference_no, documents });
  }

  // Staff correction links and reversible application archiving.
  if (["staff_load", "staff_save", "staff_upload", "create_correction_link", "archive_application", "restore_application", "repair_customer_link"].includes(action)) {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: staff, error: staffError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (staffError || !staff || !staff.is_active || !["admin", "agent"].includes(staff.role)) {
      return json(403, { ok: false, code: "STAFF_ACCESS_REQUIRED" });
    }
    const applicationId = String(body.applicationId || "");
    if (!/^[0-9a-f-]{36}$/i.test(applicationId)) return json(400, { ok: false, code: "INVALID_APPLICATION_ID" });
    let appQuery = admin.from("applications")
      .select("id,agent_id,reference_no,status,archived_at,insurance_type,form_data,customer_email,updated_at").eq("id", applicationId);
    if (staff.role !== "admin") appQuery = appQuery.eq("agent_id", staff.id);
    const { data: application, error: appError } = await appQuery.maybeSingle();
    if (appError || !application) return json(404, { ok: false, code: "APPLICATION_NOT_FOUND" });

    if (action === "staff_upload") {
      if (application.archived_at) return json(410, { ok: false, code: "APPLICATION_ARCHIVED" });
      if (!["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)) {
        return json(409, { ok: false, code: "STAFF_EDIT_NOT_ALLOWED" });
      }
      const documentType = String(body.documentType || "");
      if (!["applicant_signature", "company_stamp"].includes(documentType)) return json(400, { ok: false, code: "INVALID_DOCUMENT_TYPE" });
      const fileName = typeof body.fileName === "string" ? cleanFileName(body.fileName) : "image";
      const mimeType = String(body.mimeType || "");
      const base64 = typeof body.fileBase64 === "string" ? body.fileBase64.replace(/^data:[^;]+;base64,/, "") : "";
      if (!["image/png", "image/jpeg"].includes(mimeType) || !base64 || base64.length > 6_000_000) {
        return json(400, { ok: false, code: "INVALID_FILE" });
      }
      let bytes: Uint8Array;
      try { const binary = atob(base64); bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0)); }
      catch { return json(400, { ok: false, code: "INVALID_FILE_ENCODING" }); }
      if (!bytes.byteLength || bytes.byteLength > 4 * 1024 * 1024 || !validMagic(bytes, mimeType)) {
        return json(400, { ok: false, code: "FILE_SIZE_OR_TYPE_REJECTED" });
      }
      const storagePath = application.id + "/" + crypto.randomUUID() + "-" + fileName;
      const bucket = "private-application-files";
      const { error: uploadError } = await admin.storage.from(bucket).upload(storagePath, bytes, { contentType: mimeType, upsert: false });
      if (uploadError) {
        console.error("staff signature upload failed", uploadError.message);
        return json(500, { ok: false, code: "UPLOAD_FAILED" });
      }
      const { data: document, error: documentError } = await admin.from("application_documents").insert({
        application_id: application.id, uploaded_by: staff.id, document_type: documentType,
        storage_bucket: bucket, storage_path: storagePath, original_filename: fileName,
        mime_type: mimeType, byte_size: bytes.byteLength, sha256: await sha256Bytes(bytes), scan_status: "clean",
      }).select("id,document_type,original_filename,mime_type,byte_size,scan_status").single();
      if (documentError || !document) {
        await admin.storage.from(bucket).remove([storagePath]);
        console.error("staff signature metadata failed", documentError?.code);
        return json(500, { ok: false, code: "DOCUMENT_RECORD_FAILED" });
      }
      const { error: auditError } = await admin.from("application_events").insert({
        application_id: application.id, actor_id: staff.id, actor_type: staff.role,
        event_type: "staff_document_uploaded",
        metadata: { document_type: documentType, file_name: fileName, size_bytes: bytes.byteLength },
      });
      if (auditError) return json(500, { ok: false, code: "DOCUMENT_AUDIT_FAILED" });
      const refreshedPdf = ["submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)
        ? await invokeFinalize(url, anon, service, application.id, "regenerate") : null;
      return json(201, { ok: true, document, pdfReady: refreshedPdf ? refreshedPdf.ok && refreshedPdf.result?.pdfReady === true : null });
    }

    if (action === "staff_load") {
      if (application.archived_at) return json(410, { ok: false, code: "APPLICATION_ARCHIVED" });
      if (!["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)) {
        return json(409, { ok: false, code: "STAFF_EDIT_NOT_ALLOWED" });
      }
      const [sharedProfile, signatureDocsResult] = await Promise.all([
        buildSharedProfile(admin, application),
        admin.from("application_documents")
          .select("id,document_type,original_filename,mime_type,byte_size,scan_status,created_at")
          .eq("application_id", application.id)
          .in("document_type", ["applicant_signature", "company_stamp"])
          .order("created_at", { ascending: true }),
      ]);
      const { data: signatureDocs, error: signatureDocsError } = signatureDocsResult;
      if (signatureDocsError) return json(500, { ok: false, code: "SIGNATURE_DOCUMENT_LOOKUP_FAILED" });
      return json(200, {
        ok: true, referenceNo: application.reference_no, formType: application.insurance_type,
        formData: application.form_data || {}, sharedProfile, customerEmail: application.customer_email || "",
        status: application.status, updatedAt: application.updated_at, signatureDocuments: signatureDocs || [],
      });
    }

    if (action === "staff_save") {
      if (application.archived_at) return json(410, { ok: false, code: "APPLICATION_ARCHIVED" });
      if (!["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)) {
        return json(409, { ok: false, code: "STAFF_EDIT_NOT_ALLOWED" });
      }
      if (!validPayload(body.formData)) return json(400, { ok: false, code: "INVALID_FORM_DATA" });
      const formData = body.formData as Record<string, unknown>;
      const customerEmail = typeof body.customerEmail === "string" && body.customerEmail.length <= 254
        ? body.customerEmail.trim() || null : application.customer_email;
      const changedFields = Array.from(new Set([
        ...Object.keys((application.form_data || {}) as Record<string, unknown>),
        ...Object.keys(formData),
      ])).filter((key) => JSON.stringify(((application.form_data || {}) as Record<string, unknown>)[key]) !== JSON.stringify(formData[key]));
      if (application.customer_email !== customerEmail) changedFields.push("customerEmail");
      const expectedUpdatedAt = typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : "";
      if (expectedUpdatedAt && expectedUpdatedAt !== application.updated_at) {
        return json(409, { ok: false, code: "STAFF_EDIT_CONFLICT" });
      }
      const now = new Date().toISOString();
      const { data: saved, error: saveError } = await admin.from("applications").update({
        form_data: formData, customer_email: customerEmail, updated_at: now,
      }).eq("id", application.id).eq("updated_at", application.updated_at)
        .in("status", ["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"]).select("id,updated_at").maybeSingle();
      if (saveError || !saved) return json(409, { ok: false, code: "STAFF_EDIT_SAVE_FAILED" });
      if (changedFields.length) {
        const { error: eventError } = await admin.from("application_events").insert({
          application_id: application.id, actor_id: staff.id, actor_type: staff.role,
          event_type: "staff_application_edited",
          metadata: { changed_fields: changedFields, status: application.status },
        });
        if (eventError) return json(500, { ok: false, code: "STAFF_EDIT_AUDIT_FAILED" });
      }
      // Keep staff editing responsive. The download endpoint regenerates stale PDFs on demand.
      return json(200, { ok: true, updatedAt: saved.updated_at, changedFields, pdfReady: null });
    }

    if (action === "create_correction_link") {
      if (application.archived_at) return json(409, { ok: false, code: "APPLICATION_ARCHIVED" });
      if (!["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)) {
        return json(409, { ok: false, code: "APPLICATION_NOT_READY_FOR_CORRECTION" });
      }
      const now = new Date().toISOString();
      let rawToken = hex(crypto.getRandomValues(new Uint8Array(32)));
      let tokenHash = await sha256(rawToken);
      let expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      let shortCode: string | null = null;
      let nextLinkVersion: number | null = null;
      const { data: packItem, error: packItemError } = await admin.from("application_pack_items")
        .select("pack_id,link_version").eq("application_id", application.id).maybeSingle();
      if (packItemError) return json(500, { ok: false, code: "APPLICATION_PACK_LOOKUP_FAILED" });
      if (packItem) {
        const { data: pack, error: packError } = await admin.from("application_packs")
          .select("id,agent_id,creation_idempotency_key").eq("id", packItem.pack_id).maybeSingle();
        const { data: packLink, error: packLinkError } = await admin.from("guest_pack_links")
          .select("id,revoked_at").eq("pack_id", packItem.pack_id)
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (packError || packLinkError || !pack || !packLink || packLink.revoked_at) {
          return json(409, { ok: false, code: "APPLICATION_PACK_LINK_UNAVAILABLE" });
        }
        nextLinkVersion = Number(packItem.link_version || 1) + 1;
        rawToken = await hmacHex(service, "pack-child:" + pack.id + ":" + application.id + ":" + nextLinkVersion);
        tokenHash = await sha256(rawToken);
        const shortDigest = await hmacBytes(service, "pack-short-link:" + pack.agent_id + ":" + pack.creation_idempotency_key);
        shortCode = btoa(String.fromCharCode(...shortDigest.slice(0, 12)))
          .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
        const { data: packItems, error: packItemsError } = await admin.from("application_pack_items")
          .select("application_id").eq("pack_id", pack.id);
        if (packItemsError || !packItems?.length) return json(500, { ok: false, code: "APPLICATION_PACK_ITEMS_FAILED" });
        const memberIds = packItems.map((item) => item.application_id);
        const { error: packExpiryError } = await admin.from("guest_pack_links")
          .update({ expires_at: expiresAt }).eq("id", packLink.id);
        const { error: memberExpiryError } = await admin.from("guest_links")
          .update({ expires_at: expiresAt }).in("application_id", memberIds).is("revoked_at", null);
        if (packExpiryError || memberExpiryError) return json(500, { ok: false, code: "APPLICATION_PACK_EXPIRY_UPDATE_FAILED" });
      }
      if (!shortCode) {
        const shortDigest = await hmacBytes(service, "customer-short-link:" + application.agent_id + ":" + application.id + ":" + tokenHash);
        shortCode = btoa(String.fromCharCode(...shortDigest.slice(0, 12)))
          .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
      }
      const shortCodeHash = packItem ? null : await sha256(shortCode);
      const { data: activeLinks, error: activeLinksError } = await admin.from("guest_links")
        .select("id").eq("application_id", application.id).is("revoked_at", null);
      if (activeLinksError) return json(500, { ok: false, code: "OLD_LINK_LOOKUP_FAILED" });
      const previousLinkIds = (activeLinks || []).map((link) => link.id);
      const { error: revokeError } = await admin.from("guest_links")
        .update({ revoked_at: now }).eq("application_id", application.id).is("revoked_at", null);
      if (revokeError) return json(500, { ok: false, code: "OLD_LINK_REVOCATION_FAILED" });
      // Reuse the deterministic child token row when a previous correction attempt rolled back.
      const { error: linkError } = await admin.from("guest_links").upsert({
        short_code_hash: shortCodeHash,
        application_id: application.id, token_hash: tokenHash, expires_at: expiresAt,
        max_uses: 5, use_count: 0, revoked_at: null,
      }, { onConflict: "token_hash" });
      if (linkError) {
        if (previousLinkIds.length) await admin.from("guest_links").update({ revoked_at: null }).in("id", previousLinkIds);
        return json(500, { ok: false, code: "CORRECTION_LINK_CREATE_FAILED" });
      }
      if (nextLinkVersion !== null) {
        const { error: versionError } = await admin.from("application_pack_items")
          .update({ link_version: nextLinkVersion }).eq("application_id", application.id)
          .eq("link_version", nextLinkVersion - 1);
        if (versionError) {
          await admin.from("guest_links").update({ revoked_at: now }).eq("application_id", application.id).eq("token_hash", tokenHash);
          if (previousLinkIds.length) await admin.from("guest_links").update({ revoked_at: null }).in("id", previousLinkIds);
          return json(500, { ok: false, code: "APPLICATION_PACK_LINK_ROTATION_FAILED" });
        }
      }
      const { error: updateError } = await admin.from("applications").update({
        status: "needs_correction", updated_at: now,
      }).eq("id", application.id);
      if (updateError) {
        await admin.from("guest_links").update({ revoked_at: new Date().toISOString() })
          .eq("application_id", application.id).eq("token_hash", tokenHash);
        if (previousLinkIds.length) await admin.from("guest_links").update({ revoked_at: null }).in("id", previousLinkIds);
        if (nextLinkVersion !== null) await admin.from("application_pack_items").update({ link_version: nextLinkVersion - 1 }).eq("application_id", application.id);
        return json(500, { ok: false, code: "CORRECTION_STATUS_UPDATE_FAILED" });
      }
      const configuredBase = Deno.env.get("APP_BASE_URL") || "https://megasafesecurity.github.io/generali-oneform/";
      const appBaseUrl = new URL(configuredBase);
      if (appBaseUrl.protocol !== "https:") return json(500, { ok: false, code: "CUSTOMER_APP_URL_INVALID" });
      if (!appBaseUrl.pathname.endsWith("/")) appBaseUrl.pathname += "/";
      let emailStatus = "not_configured";
      if (application.customer_email) {
        try {
          const customerUrl = new URL("?l=" + encodeURIComponent(shortCode), appBaseUrl).toString();
          const mailResponse = await fetch(url + "/functions/v1/email-notify", {
            method: "POST", headers: { apikey: anon, "x-oneform-internal": service, "Content-Type": "application/json" },
            body: JSON.stringify({ action: "customer_link", customerEmail: application.customer_email, customerUrl, referenceNo: application.reference_no, formType: application.insurance_type, expiresAt }),
          });
          const mailResult = await mailResponse.json().catch(() => ({}));
          emailStatus = mailResult.status === "sent" ? "sent" : (mailResult.code || "pending_setup");
        } catch (error) { emailStatus = "delivery_failed"; console.error("customer correction email failed", error); }
      }
      await admin.from("application_events").insert({
        application_id: application.id, actor_id: staff.id,
        actor_type: staff.role, event_type: "customer_correction_link_created",
        metadata: { expires_at: expiresAt, previous_status: application.status, email_status: emailStatus },
      });
      return json(201, { ok: true, token: rawToken, shortCode, packAware: Boolean(packItem), referenceNo: application.reference_no, expiresAt, emailStatus });
    }

    if (action === "repair_customer_link") {
      if (application.archived_at) return json(409, { ok: false, code: "APPLICATION_ARCHIVED" });
      if (!["PI", "PL", "GPA"].includes(String(application.insurance_type))) return json(409, { ok: false, code: "PACK_FORM_NOT_SUPPORTED" });
      if (["submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed"].includes(String(application.status))) {
        return json(409, { ok: false, code: "APPLICATION_ALREADY_SUBMITTED" });
      }
      const { data: packItem, error: packItemError } = await admin.from("application_pack_items")
        .select("pack_id,link_version").eq("application_id", application.id).maybeSingle();
      if (packItemError) return json(500, { ok: false, code: "APPLICATION_PACK_MEMBERSHIP_FAILED" });
      if (!packItem) return json(409, { ok: false, code: "APPLICATION_NOT_IN_PACK" });

      const now = new Date().toISOString();
      const { data: parentLink, error: parentLinkError } = await admin.from("guest_pack_links")
        .select("expires_at").eq("pack_id", packItem.pack_id).is("revoked_at", null)
        .gt("expires_at", now).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (parentLinkError) return json(500, { ok: false, code: "PACK_LINK_LOOKUP_FAILED" });
      if (!parentLink) return json(409, { ok: false, code: "PACK_LINK_UNAVAILABLE" });

      const { data: activeLink, error: activeLinkError } = await admin.from("guest_links")
        .select("id").eq("application_id", application.id).is("revoked_at", null)
        .gt("expires_at", now).limit(1).maybeSingle();
      if (activeLinkError) return json(500, { ok: false, code: "CUSTOMER_LINK_LOOKUP_FAILED" });
      if (activeLink) return json(409, { ok: false, code: "CUSTOMER_LINK_ALREADY_ACTIVE" });

      const currentVersion = Number(packItem.link_version || 1);
      const nextVersion = currentVersion + 1;
      const childToken = await hmacHex(service, "pack-child:" + packItem.pack_id + ":" + application.id + ":" + nextVersion);
      const tokenHash = await sha256(childToken);
      // Reuse the deterministic child token row when a previous repair attempt rolled back.
      const { error: insertError } = await admin.from("guest_links").upsert({
        application_id: application.id, token_hash: tokenHash,
        expires_at: parentLink.expires_at, max_uses: 5, use_count: 0, revoked_at: null,
      }, { onConflict: "token_hash" });
      if (insertError) {
        console.error("customer link repair insert failed", insertError.code);
        return json(500, { ok: false, code: "CUSTOMER_LINK_REPAIR_FAILED" });
      }
      const { error: versionError } = await admin.from("application_pack_items")
        .update({ link_version: nextVersion }).eq("application_id", application.id)
        .eq("link_version", currentVersion);
      if (versionError) {
        await admin.from("guest_links").update({ revoked_at: new Date().toISOString() })
          .eq("application_id", application.id).eq("token_hash", tokenHash);
        return json(409, { ok: false, code: "CUSTOMER_LINK_VERSION_CONFLICT" });
      }
      const { error: eventError } = await admin.from("application_events").insert({
        application_id: application.id, actor_id: staff.id, actor_type: staff.role,
        event_type: "customer_link_repaired",
        metadata: { link_version: nextVersion, previous_status: application.status },
      });
      if (eventError) {
        await admin.from("application_pack_items").update({ link_version: currentVersion })
          .eq("application_id", application.id).eq("link_version", nextVersion);
        await admin.from("guest_links").update({ revoked_at: new Date().toISOString() })
          .eq("application_id", application.id).eq("token_hash", tokenHash);
        return json(500, { ok: false, code: "CUSTOMER_LINK_REPAIR_AUDIT_FAILED" });
      }
      return json(200, { ok: true, repaired: true, referenceNo: application.reference_no, expiresAt: parentLink.expires_at });
    }

    if (action === "archive_application") {
      if (application.archived_at) return json(200, { ok: true, archived: true, alreadyArchived: true });
      const now = new Date().toISOString();
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : null;
      const { error: archiveError } = await admin.from("applications").update({
        archived_at: now, archived_by: staff.id, archive_reason: reason, updated_at: now,
      }).eq("id", application.id).is("archived_at", null);
      if (archiveError) return json(500, { ok: false, code: "APPLICATION_ARCHIVE_FAILED" });
      const { error: revokeError } = await admin.from("guest_links").update({ revoked_at: now })
        .eq("application_id", application.id).is("revoked_at", null);
      if (revokeError) {
        await admin.from("applications").update({
          archived_at: null, archived_by: null, archive_reason: null, updated_at: new Date().toISOString(),
        }).eq("id", application.id);
        return json(500, { ok: false, code: "APPLICATION_ARCHIVED_LINK_REVOCATION_FAILED" });
      }
      await admin.from("application_events").insert({
        application_id: application.id, actor_id: staff.id, actor_type: staff.role,
        event_type: "application_archived", metadata: { reason },
      });
      return json(200, { ok: true, archived: true });
    }

    if (!application.archived_at) return json(409, { ok: false, code: "APPLICATION_NOT_ARCHIVED" });

    // Restoring a pack member must also issue a fresh child capability.
    // Archiving intentionally revokes the old link; never silently reactivate it.
    const { data: packItem, error: packItemError } = await admin.from("application_pack_items")
      .select("pack_id,link_version").eq("application_id", application.id).maybeSingle();
    if (packItemError) return json(500, { ok: false, code: "APPLICATION_PACK_MEMBERSHIP_FAILED" });

    let nextLinkVersion: number | null = null;
    let newChildTokenHash: string | null = null;
    let parentExpiresAt: string | null = null;
    if (packItem) {
      const { data: parentLink, error: parentLinkError } = await admin.from("guest_pack_links")
        .select("expires_at").eq("pack_id", packItem.pack_id).is("revoked_at", null)
        .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })
        .limit(1).maybeSingle();
      if (parentLinkError) return json(500, { ok: false, code: "PACK_LINK_LOOKUP_FAILED" });
      if (!parentLink) return json(409, { ok: false, code: "PACK_LINK_UNAVAILABLE" });

      nextLinkVersion = Number(packItem.link_version || 1) + 1;
      parentExpiresAt = parentLink.expires_at;
      const childToken = await hmacHex(
        service, "pack-child:" + packItem.pack_id + ":" + application.id + ":" + nextLinkVersion,
      );
      newChildTokenHash = await sha256(childToken);

      const { data: existingChildLink, error: existingChildLinkError } = await admin.from("guest_links")
        .select("id,revoked_at,expires_at").eq("application_id", application.id)
        .eq("token_hash", newChildTokenHash).maybeSingle();
      if (existingChildLinkError) return json(500, { ok: false, code: "RESTORE_LINK_LOOKUP_FAILED" });
      if (!existingChildLink || existingChildLink.revoked_at || new Date(existingChildLink.expires_at).getTime() <= Date.now()) {
        // A failed restore may leave this deterministic token hash revoked; reactivate it safely.
        const { error: childLinkError } = await admin.from("guest_links").upsert({
          application_id: application.id, token_hash: newChildTokenHash,
          expires_at: parentExpiresAt, max_uses: 5, use_count: 0, revoked_at: null,
        }, { onConflict: "token_hash" });
        if (childLinkError) return json(500, { ok: false, code: "RESTORE_LINK_CREATE_FAILED" });
      }
      const { error: versionError } = await admin.from("application_pack_items")
        .update({ link_version: nextLinkVersion }).eq("application_id", application.id)
        .eq("link_version", Number(packItem.link_version || 1));
      if (versionError) {
        await admin.from("guest_links").update({ revoked_at: new Date().toISOString() })
          .eq("application_id", application.id).eq("token_hash", newChildTokenHash);
        return json(409, { ok: false, code: "APPLICATION_PACK_LINK_ROTATION_FAILED" });
      }
    }

    const { error: restoreError } = await admin.from("applications").update({
      archived_at: null, archived_by: null, archive_reason: null, updated_at: new Date().toISOString(),
    }).eq("id", application.id).not("archived_at", "is", null);
    if (restoreError) {
      if (packItem && nextLinkVersion !== null && newChildTokenHash) {
        await admin.from("application_pack_items").update({ link_version: nextLinkVersion - 1 })
          .eq("application_id", application.id).eq("link_version", nextLinkVersion);
        await admin.from("guest_links").update({ revoked_at: new Date().toISOString() })
          .eq("application_id", application.id).eq("token_hash", newChildTokenHash);
      }
      return json(500, { ok: false, code: "APPLICATION_RESTORE_FAILED" });
    }
    await admin.from("application_events").insert({
      application_id: application.id, actor_id: staff.id, actor_type: staff.role,
      event_type: "application_restored",
      metadata: packItem ? { customer_link_reissued: true, link_version: nextLinkVersion } : {},
    });
    return json(200, { ok: true, archived: false, customerLinkReissued: Boolean(packItem) });
  }

  // Create PI + PL + GPA together; the database RPC commits all six related records atomically.
  if (action === "create_pack") {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: profile, error: profileError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (profileError || !profile || !profile.is_active || !["agent", "admin"].includes(profile.role)) {
      return json(403, { ok: false, code: "ACCOUNT_NOT_ACTIVE" });
    }

    const suppliedKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
    const idempotencyKey = suppliedKey || crypto.randomUUID();
    if (!/^[a-zA-Z0-9-]{16,100}$/.test(idempotencyKey)) {
      return json(400, { ok: false, code: "INVALID_IDEMPOTENCY_KEY" });
    }
    const customerEmail = typeof body.customerEmail === "string" && body.customerEmail.length <= 254
      ? body.customerEmail.trim().toLowerCase() || null : null;
    if (body.customerEmail != null && customerEmail === null) {
      return json(400, { ok: false, code: "INVALID_CUSTOMER_EMAIL" });
    }

    const packId = await uuidFromHmac(service, "pack-id:" + profile.id + ":" + idempotencyKey);
    const rawPackToken = await hmacHex(service, "pack-token:" + profile.id + ":" + idempotencyKey);
    const shortDigest = await hmacBytes(service, "pack-short-link:" + profile.id + ":" + idempotencyKey);
    const shortCode = btoa(String.fromCharCode(...shortDigest.slice(0, 12)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const formVersions: Record<string, string> = {
      PI: "PI-SECURITY-GUARDS-02-2025-v2",
      PL: "PUBLIC-LIABILITY-02-2025-v2",
      GPA: "BIZ-PA-PR-12-2025-v2",
    };
    const items = await Promise.all(["PI", "PL", "GPA"].map(async (formType, index) => {
      const applicationId = await uuidFromHmac(service, "pack-app:" + packId + ":" + formType);
      const childToken = await hmacHex(service, "pack-child:" + packId + ":" + applicationId + ":1");
      const referenceDigest = await hmacHex(service, "pack-reference:" + packId + ":" + formType);
      return {
        application_id: applicationId,
        reference_no: "GO-" + referenceDigest.slice(0, 10).toUpperCase(),
        form_type: formType,
        position: index + 1,
        form_version: formVersions[formType],
        child_token_hash: await sha256(childToken),
      };
    }));

    const { data: createdPack, error: createError } = await admin.rpc("create_customer_application_pack", {
      p_pack_id: packId,
      p_agent_id: profile.id,
      p_actor_role: profile.role,
      p_customer_email: customerEmail,
      p_idempotency_key: idempotencyKey,
      p_company_profile: {},
      p_pack_token_hash: await sha256(rawPackToken),
      p_pack_short_code_hash: await sha256(shortCode),
      p_expires_at: expiresAt,
      p_items: items,
    });
    if (createError || !createdPack?.pack_id) {
      const message = String(createError?.message || "");
      console.error("customer pack creation failed", createError?.code || "UNKNOWN");
      const conflict = message.includes("PACK_IDEMPOTENCY_KEY_ALREADY_USED");
      return json(conflict ? 409 : 500, {
        ok: false, code: conflict ? "PACK_IDEMPOTENCY_KEY_ALREADY_USED" : "APPLICATION_PACK_CREATE_FAILED",
      });
    }
    let responseExpiresAt = expiresAt;
    if (createdPack.reused) {
      const { data: existingPackLink, error: existingPackLinkError } = await admin.from("guest_pack_links")
        .select("expires_at").eq("pack_id", createdPack.pack_id).is("revoked_at", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (existingPackLinkError || !existingPackLink) {
        return json(409, { ok: false, code: "PACK_LINK_EXPIRY_LOOKUP_FAILED" });
      }
      responseExpiresAt = existingPackLink.expires_at;
    }
    return json(createdPack.reused ? 200 : 201, {
      ok: true,
      packId: createdPack.pack_id,
      shortCode,
      expiresAt: responseExpiresAt,
      reused: createdPack.reused === true,
      forms: items.map((item) => ({ formType: item.form_type, referenceNo: item.reference_no })),
    });
  }

  // Resolve the branded pack short code and return only the three applications linked to it.
  if (action === "load_pack") {
    const shortCode = typeof body.token === "string" ? body.token : "";
    if (!/^[A-Za-z0-9_-]{16}$/.test(shortCode)) return json(401, { ok: false, code: "INVALID_PACK_TOKEN" });
    const shortCodeHash = await sha256(shortCode);
    const { data: packLink, error: packLinkError } = await admin.from("guest_pack_links")
      .select("id,pack_id,expires_at,revoked_at,max_uses,use_count")
      .eq("short_code_hash", shortCodeHash).maybeSingle();
    if (packLinkError || !packLink || packLink.revoked_at || new Date(packLink.expires_at).getTime() <= Date.now()) {
      return json(404, { ok: false, code: "PACK_LINK_INVALID_OR_EXPIRED" });
    }
    const { data: pack, error: packError } = await admin.from("application_packs")
      .select("id,customer_email,status,created_at,updated_at")
      .eq("id", packLink.pack_id).maybeSingle();
    if (packError || !pack || ["cancelled", "expired"].includes(pack.status)) {
      return json(410, { ok: false, code: "APPLICATION_PACK_UNAVAILABLE" });
    }
    const { data: items, error: itemsError } = await admin.from("application_pack_items")
      .select("application_id,form_type,position,link_version")
      .eq("pack_id", pack.id).order("position", { ascending: true });
    if (itemsError || !items || items.length !== 3) {
      return json(500, { ok: false, code: "APPLICATION_PACK_INCOMPLETE" });
    }

    const forms = [];
    for (const item of items) {
      const { data: application, error: applicationError } = await admin.from("applications")
        .select("id,reference_no,insurance_type,status,form_data,updated_at,archived_at")
        .eq("id", item.application_id).maybeSingle();
      if (applicationError || !application || application.insurance_type !== item.form_type) {
        return json(500, { ok: false, code: "APPLICATION_PACK_MEMBER_INVALID" });
      }
      const childToken = await hmacHex(
        service, "pack-child:" + pack.id + ":" + application.id + ":" + Number(item.link_version || 1),
      );
      const childHash = await sha256(childToken);
      const { data: childLink, error: childLinkError } = await admin.from("guest_links")
        .select("expires_at,revoked_at").eq("application_id", application.id)
        .eq("token_hash", childHash).maybeSingle();
      if (childLinkError) return json(500, { ok: false, code: "APPLICATION_PACK_LINK_LOOKUP_FAILED" });
      const available = !application.archived_at && childLink && !childLink.revoked_at
        && new Date(childLink.expires_at).getTime() > Date.now();
      const data = application.form_data && typeof application.form_data === "object" ? application.form_data : {};
      const completedFields = Object.values(data).filter((value) =>
        value !== null && value !== undefined && value !== "" &&
        !(Array.isArray(value) && value.length === 0) &&
        !(typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0)
      ).length;
      forms.push({
        applicationId: application.id,
        referenceNo: application.reference_no,
        formType: application.insurance_type,
        status: application.archived_at ? "archived" : application.status,
        updatedAt: application.updated_at,
        progressCount: completedFields,
        token: available ? childToken : null,
        editable: Boolean(available && ["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)),
      });
    }
    return json(200, {
      ok: true,
      packId: pack.id,
      customerEmail: pack.customer_email || "",
      status: pack.status,
      expiresAt: packLink.expires_at,
      forms,
    });
  }

  // Agent/HQ creates a draft and a single-use capability link.
  if (action === "create") {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const accessToken = authorization.slice(7);
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(accessToken);
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });

    const { data: profile, error: profileError } = await admin
      .from("profiles").select("id,role,is_active").eq("id", userData.user.id).maybeSingle();
    if (profileError || !profile || !profile.is_active || !["agent", "admin"].includes(profile.role)) {
      return json(403, { ok: false, code: "ACCOUNT_NOT_ACTIVE" });
    }
    if (!validType(body.formType)) return json(400, { ok: false, code: "INVALID_FORM_TYPE" });

    const customerEmail = typeof body.customerEmail === "string" && body.customerEmail.length <= 254
      ? body.customerEmail.trim() || null : null;
    const formVersions: Record<string, string> = {
      PI: "PI-SECURITY-GUARDS-02-2025-v2",
      PL: "PUBLIC-LIABILITY-02-2025-v2",
      GPA: "BIZ-PA-PR-12-2025-v2",
      FGI: "FIDELITY-GUARANTEE-INSURANCE-v3",
    };
    const suppliedIdempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
    const idempotencyKey = suppliedIdempotencyKey || crypto.randomUUID();
    if (!/^[a-zA-Z0-9-]{16,100}$/.test(idempotencyKey)) {
      return json(400, { ok: false, code: "INVALID_IDEMPOTENCY_KEY" });
    }
    const hmacKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(service).buffer as ArrayBuffer,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const rawToken = hex(new Uint8Array(await crypto.subtle.sign(
      "HMAC", hmacKey, new TextEncoder().encode(idempotencyKey).buffer as ArrayBuffer,
    )));
    // Canonical customer URL credential: 16-char HMAC shortCode. The 256-bit rawToken is retained only for legacy/API compatibility and must never be placed in a newly generated URL. Store only hashes in guest_links.
    const shortDigest = new Uint8Array(await crypto.subtle.sign(
      "HMAC", hmacKey, new TextEncoder().encode("short-link:" + idempotencyKey).buffer as ArrayBuffer,
    ));
    const shortCode = btoa(String.fromCharCode(...shortDigest.slice(0, 12))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const shortCodeHash = await sha256(shortCode);
    const tokenHash = await sha256(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: existingApp, error: existingError } = await admin.from("applications")
      .select("id,reference_no,insurance_type,status,agent_id,archived_at")
      .eq("creation_idempotency_key", idempotencyKey).maybeSingle();
    if (existingError) return json(500, { ok: false, code: "APPLICATION_LOOKUP_FAILED" });

    let application = existingApp;
    let created = false;
    let responseExpiresAt = expiresAt;
    if (application) {
      if (profile.role !== "admin" && application.agent_id !== profile.id) {
        return json(403, { ok: false, code: "APPLICATION_FORBIDDEN" });
      }
      if (application.status !== "draft" || application.archived_at) {
        return json(409, { ok: false, code: "IDEMPOTENCY_KEY_ALREADY_USED" });
      }
      const { data: existingLink, error: existingLinkError } = await admin.from("guest_links")
        .select("expires_at,revoked_at,use_count,max_uses,short_code_hash")
        .eq("application_id", application.id).eq("token_hash", tokenHash).maybeSingle();
      if (existingLinkError) return json(500, { ok: false, code: "LINK_LOOKUP_FAILED" });
      if (existingLink && (existingLink.revoked_at || existingLink.use_count >= existingLink.max_uses
        || new Date(existingLink.expires_at).getTime() <= Date.now())) {
        return json(409, { ok: false, code: "IDEMPOTENCY_KEY_ALREADY_USED" });
      }
      if (existingLink) {
        responseExpiresAt = existingLink.expires_at;
        if (!existingLink.short_code_hash) {
          const { error: shortCodeUpdateError } = await admin.from("guest_links").update({ short_code_hash: shortCodeHash })
            .eq("application_id", application.id).eq("token_hash", tokenHash);
          if (shortCodeUpdateError) return json(500, { ok: false, code: "SHORT_LINK_CREATE_FAILED" });
        }
      } else {
        const { error: retryLinkError } = await admin.from("guest_links").insert({
          application_id: application.id, token_hash: tokenHash, short_code_hash: shortCodeHash, expires_at: expiresAt, max_uses: 1, use_count: 0,
        });
        if (retryLinkError) return json(500, { ok: false, code: "LINK_CREATE_FAILED" });
      }
    } else {
      const reference = "GO-" + crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
      const { data: createdApp, error: appError } = await admin.from("applications").insert({
        reference_no: reference,
        agent_id: profile.id,
        insurance_type: String(body.formType),
        form_version: formVersions[String(body.formType)],
        form_data: {},
        status: "draft",
        customer_email: customerEmail,
        creation_idempotency_key: idempotencyKey,
      }).select("id,reference_no,insurance_type,status,agent_id,archived_at").single();
      if (appError || !createdApp) {
        console.error("create application failed", appError?.code);
        return json(500, { ok: false, code: "APPLICATION_CREATE_FAILED" });
      }
      application = createdApp;
      created = true;
      const { error: linkError } = await admin.from("guest_links").insert({
        application_id: application.id, token_hash: tokenHash, short_code_hash: shortCodeHash, expires_at: expiresAt, max_uses: 1, use_count: 0,
      });
      if (linkError) {
        // Keep the draft and idempotency key. A retry can safely finish link creation.
        console.error("create guest link failed", linkError.code);
        return json(500, { ok: false, code: "LINK_CREATE_FAILED" });
      }
      await admin.from("application_events").insert({
        application_id: application.id,
        actor_id: profile.id,
        actor_type: profile.role === "admin" ? "admin" : "agent",
        event_type: "customer_link_created",
        metadata: { expires_at: expiresAt, form_type: application.insurance_type },
      });
    }
    return json(created ? 201 : 200, {
      ok: true,
      referenceNo: application.reference_no,
      formType: application.insurance_type,
      token: rawToken,
      shortCode,
      expiresAt: responseExpiresAt,
      reused: !created,
    });
  }

  if (!["load", "save", "submit", "upload", "download", "status"].includes(action)) {
    return json(400, { ok: false, code: "INVALID_ACTION" });
  }
  const token = typeof body.token === "string" ? body.token : "";
  const isShortCode = /^[A-Za-z0-9_-]{16}$/.test(token);
  if (!isShortCode && !/^[a-f0-9]{64}$/.test(token)) return json(401, { ok: false, code: "INVALID_TOKEN" });
  const tokenHash = await sha256(token);
  let linkQuery = admin.from("guest_links").select("id,application_id,expires_at,max_uses,use_count,revoked_at");
  linkQuery = isShortCode ? linkQuery.eq("short_code_hash", tokenHash) : linkQuery.eq("token_hash", tokenHash);
  const { data: link, error: linkError } = await linkQuery.maybeSingle();
  if (linkError || !link || new Date(link.expires_at).getTime() <= Date.now()) {
    return json(404, { ok: false, code: "LINK_INVALID_OR_EXPIRED" });
  }
  if (link.revoked_at) {
    return json(410, { ok: false, code: "LINK_ALREADY_USED" });
  }
  // max_uses limits successful submissions, not later customer edits or PDF downloads.
  if (action === "submit" && Number(link.use_count || 0) >= Number(link.max_uses || 1)) {
    return json(410, { ok: false, code: "LINK_SUBMISSION_LIMIT_REACHED" });
  }

  const { data: application, error: appError } = await admin.from("applications")
    .select("id,agent_id,reference_no,insurance_type,form_data,status,customer_email,updated_at,archived_at")
    .eq("id", link.application_id).maybeSingle();
  if (appError || !application) return json(404, { ok: false, code: "APPLICATION_NOT_FOUND" });
  if (application.archived_at) return json(410, { ok: false, code: "APPLICATION_ARCHIVED" });

  // Pack child tokens are delegated capabilities: every request must revalidate the parent pack link.
  const { data: packMembership, error: packMembershipError } = await admin.from("application_pack_items")
    .select("pack_id").eq("application_id", application.id).maybeSingle();
  if (packMembershipError) return json(500, { ok: false, code: "APPLICATION_PACK_MEMBERSHIP_FAILED" });
  if (packMembership) {
    const [parentLinkResult, parentPackResult] = await Promise.all([
      admin.from("guest_pack_links")
        .select("expires_at,revoked_at").eq("pack_id", packMembership.pack_id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("application_packs")
        .select("status").eq("id", packMembership.pack_id).maybeSingle(),
    ]);
    const { data: parentLink, error: parentLinkError } = parentLinkResult;
    const { data: parentPack, error: parentPackError } = parentPackResult;
    if (parentLinkError || parentPackError) return json(500, { ok: false, code: "APPLICATION_PACK_PARENT_LOOKUP_FAILED" });
    if (!parentLink || parentLink.revoked_at || new Date(parentLink.expires_at).getTime() <= Date.now()
      || !parentPack || ["cancelled", "expired"].includes(parentPack.status)) {
      return json(404, { ok: false, code: "PACK_LINK_INVALID_OR_EXPIRED" });
    }
  }

  if (action === "status") {
    const [pdfResult, emailResult] = await Promise.all([
      admin.from("application_documents")
        .select("original_filename").eq("application_id", application.id)
        .eq("document_type", "completed_form_pdf")
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("email_submissions")
        .select("status").eq("application_id", application.id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (pdfResult.error || emailResult.error) return json(500, { ok: false, code: "SUBMISSION_STATUS_LOOKUP_FAILED" });
    const pdfReady = Boolean(pdfResult.data?.original_filename?.endsWith("-completed" + PDF_RENDER_SUFFIX + ".pdf"));
    const gmailReady = Boolean(Deno.env.get("GOOGLE_CLIENT_ID") && Deno.env.get("GOOGLE_CLIENT_SECRET") && Deno.env.get("GOOGLE_REFRESH_TOKEN"));
    const emailStatus = emailResult.data?.status === "queued" && !gmailReady
      ? "pending_setup"
      : (emailResult.data?.status || (application.status === "delivery_failed" ? "delivery_failed" : "processing"));
    return json(200, {
      ok: true,
      referenceNo: application.reference_no,
      status: application.status,
      pdfReady,
      emailStatus,
    });
  }

  if (action === "load") {
    const [docsResult, sharedProfile] = await Promise.all([
      admin.from("application_documents")
        .select("id,document_type,original_filename,mime_type,byte_size,scan_status")
        .eq("application_id", application.id).order("created_at", { ascending: true }),
      buildSharedProfile(admin, application),
    ]);
    if (docsResult.error) return json(500, { ok: false, code: "APPLICATION_DOCUMENT_LOOKUP_FAILED" });
    const docs = docsResult.data;
    return json(200, {
      ok: true,
      referenceNo: application.reference_no,
      formType: application.insurance_type,
      formData: application.form_data || {},
      sharedProfile,
      status: application.status,
      customerEmail: application.customer_email,
      updatedAt: application.updated_at,
      expiresAt: link.expires_at,
      editable: !link.revoked_at && ["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status),
      documents: docs || [],
    });
  }

  if (action === "download") {
    if (!["submitted", "under_review", "needs_correction", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed"].includes(application.status)) {
      return json(409, { ok: false, code: "PDF_NOT_READY" });
    }
    let { data: document } = await admin.from("application_documents")
      .select("storage_bucket,storage_path,original_filename")
      .eq("application_id", application.id)
      .eq("document_type", "completed_form_pdf")
      .order("created_at", { ascending: false })
      .limit(1).maybeSingle();
    if (!document) {
      // Recover older submitted applications whose PDF generation did not finish.
      const regenerated = await invokeFinalize(url, anon, service, application.id, "regenerate");
      if (!regenerated.ok || regenerated.result?.pdfReady !== true) {
        console.error("customer PDF regeneration failed", regenerated.result?.code || regenerated.status);
        return json(503, { ok: false, code: "PDF_GENERATION_FAILED" });
      }
      const retry = await admin.from("application_documents")
        .select("storage_bucket,storage_path,original_filename")
        .eq("application_id", application.id)
        .eq("document_type", "completed_form_pdf")
        .order("created_at", { ascending: false })
        .limit(1).maybeSingle();
      if (retry.error) return json(500, { ok: false, code: "PDF_METADATA_LOOKUP_FAILED" });
      document = retry.data;
    }
    if (!document) return json(503, { ok: false, code: "PDF_GENERATION_FAILED" });
    let { data: signed, error: signedError } = await admin.storage
      .from(document.storage_bucket).createSignedUrl(document.storage_path, 3600);
    if (signedError || !signed?.signedUrl || !document.original_filename?.endsWith("-completed" + PDF_RENDER_SUFFIX + ".pdf")) {
      const regenerated = await invokeFinalize(url, anon, service, application.id, "regenerate");
      if (!regenerated.ok || regenerated.result?.pdfReady !== true) {
        return json(503, { ok: false, code: regenerated.result?.code || "PDF_GENERATION_FAILED" });
      }
      const retry = await admin.from("application_documents")
        .select("storage_bucket,storage_path,original_filename")
        .eq("application_id", application.id)
        .eq("document_type", "completed_form_pdf")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (retry.error || !retry.data) return json(503, { ok: false, code: "PDF_GENERATION_FAILED" });
      document = retry.data;
      const second = await admin.storage.from(document.storage_bucket).createSignedUrl(document.storage_path, 3600);
      signed = second.data; signedError = second.error;
    }
    if (signedError || !signed?.signedUrl) return json(500, { ok: false, code: "PDF_LINK_FAILED" });
    return json(200, { ok: true, url: signed.signedUrl, fileName: document.original_filename.replace("-completed" + PDF_RENDER_SUFFIX + ".pdf", "-completed.pdf") });
  }

  if (!["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"].includes(application.status)) {
    return json(423, { ok: false, code: "APPLICATION_LOCKED" });
  }

  if (action === "upload") {
    const fileName = typeof body.fileName === "string" ? cleanFileName(body.fileName) : "upload";
    const mimeType = String(body.mimeType || "");
    const documentType = String(body.documentType || "supporting_document");
    const base64 = typeof body.fileBase64 === "string" ? body.fileBase64.replace(/^data:[^;]+;base64,/, "") : "";
    if (!["applicant_signature", "company_stamp", "supporting_document", "company_registration", "prior_policy", "company_profile", "kdn_license", "ssm_certificate", "pikkm_membership", "financial_statement", "financial_report", "other"].includes(documentType)) {
      return json(400, { ok: false, code: "INVALID_DOCUMENT_TYPE" });
    }
    if (!["image/png", "image/jpeg", "application/pdf"].includes(mimeType) || !base64 || base64.length > 6_000_000) {
      return json(400, { ok: false, code: "INVALID_FILE" });
    }
    let bytes: Uint8Array;
    try {
      const binary = atob(base64);
      bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    } catch {
      return json(400, { ok: false, code: "INVALID_FILE_ENCODING" });
    }
    const maxBytes = 4 * 1024 * 1024;
    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes || !validMagic(bytes, mimeType)) {
      return json(400, { ok: false, code: "FILE_SIZE_OR_TYPE_REJECTED" });
    }
    if ((documentType === "applicant_signature" || documentType === "company_stamp") && mimeType === "application/pdf") {
      return json(400, { ok: false, code: "IMAGE_REQUIRED" });
    }

    const storagePath = application.id + "/" + crypto.randomUUID() + "-" + fileName;
    const bucket = "private-application-files";
    const { error: uploadError } = await admin.storage.from(bucket).upload(storagePath, bytes, {
      contentType: mimeType,
      upsert: false,
    });
    if (uploadError) {
      console.error("document upload failed", uploadError.message);
      return json(500, { ok: false, code: "UPLOAD_FAILED" });
    }
    const { data: document, error: documentError } = await admin.from("application_documents").insert({
      application_id: application.id,
      uploaded_by: null,
      document_type: documentType,
      storage_bucket: bucket,
      storage_path: storagePath,
      original_filename: fileName,
      mime_type: mimeType,
      byte_size: bytes.byteLength,
      sha256: await sha256Bytes(bytes),
      scan_status: ["applicant_signature", "company_stamp"].includes(documentType) ? "clean" : "pending",
    }).select("id,document_type,original_filename,mime_type,byte_size,scan_status").single();
    if (documentError || !document) {
      await admin.storage.from(bucket).remove([storagePath]);
      console.error("document metadata failed", documentError?.code);
      return json(500, { ok: false, code: "DOCUMENT_RECORD_FAILED" });
    }
    await admin.from("application_events").insert({
      application_id: application.id,
      actor_type: "customer",
      event_type: "document_uploaded",
      metadata: { document_type: documentType, file_name: fileName, size_bytes: bytes.byteLength },
    });
    return json(201, { ok: true, document });
  }

  if (!validPayload(body.formData)) return json(400, { ok: false, code: "INVALID_FORM_DATA" });
  const customerEmail = typeof body.customerEmail === "string" && body.customerEmail.length <= 254
    ? body.customerEmail.trim() || null : application.customer_email;

  if (action === "save") {
    const expectedUpdatedAt = typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : "";
    if (expectedUpdatedAt && expectedUpdatedAt !== application.updated_at) {
      return json(409, { ok: false, code: "CUSTOMER_EDIT_CONFLICT" });
    }
    const { data: saved, error: updateError } = await admin.from("applications").update({
      form_data: body.formData,
      customer_email: customerEmail,
      updated_at: new Date().toISOString(),
    }).eq("id", application.id).eq("updated_at", application.updated_at)
      .in("status", ["draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received"]).select("id,updated_at").maybeSingle();
    if (updateError || !saved) {
      console.error("customer save failed", updateError?.code);
      return json(409, { ok: false, code: "CUSTOMER_EDIT_CONFLICT" });
    }
    // PDF regeneration is deferred until a download is requested; the download path
    // checks the renderer suffix and refreshes stale PDFs before issuing a signed URL.
    return json(200, { ok: true, updatedAt: saved.updated_at, pdfReady: null });
  }

  const expectedSubmitUpdatedAt = typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : "";
  if (expectedSubmitUpdatedAt && expectedSubmitUpdatedAt !== application.updated_at) {
    return json(409, { ok: false, code: "CUSTOMER_EDIT_CONFLICT" });
  }
  const now = new Date().toISOString();
  const { data: locked, error: lockError } = await admin.from("applications")
    .update({
      form_data: body.formData,
      customer_email: customerEmail,
      status: "submitted",
      submitted_at: now,
      updated_at: now,
    })
    .eq("id", application.id).eq("updated_at", application.updated_at)
    .in("status", ["draft", "needs_correction"]).select("id").maybeSingle();
  if (lockError || !locked) return json(409, { ok: false, code: "SUBMIT_CONFLICT" });

  await admin.from("guest_links").update({ use_count: Math.min(Number(link.max_uses || 1), Number(link.use_count || 0) + 1) }).eq("id", link.id);
  await admin.from("application_events").insert({
    application_id: application.id,
    actor_type: "customer",
    event_type: "customer_submitted",
    metadata: { form_type: application.insurance_type },
  });

  // Submit the customer record immediately. PDF rendering and HQ email delivery
  // continue as a tracked Edge Function background task.
  const finalizeTask = invokeFinalize(url, anon, service, application.id)
    .then((finalize) => {
      if (!finalize.ok) console.error("customer submit finalization failed", finalize.result?.code || finalize.status);
    })
    .catch((error) => {
      console.error("customer submit finalization crashed", error instanceof Error ? error.message : "UNKNOWN");
    });
  EdgeRuntime.waitUntil(finalizeTask);
  return json(202, {
    ok: true,
    referenceNo: application.reference_no,
    status: "submitted",
    pdfReady: false,
    emailStatus: "processing",
    processing: true,
  });
});
