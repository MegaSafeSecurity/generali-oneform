const fs = require("node:fs");
const assert = require("node:assert/strict");
const app = fs.readFileSync("app.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const portal = fs.readFileSync("supabase/functions/customer-portal/index.ts", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261211063000_customer_multi_form_cases.sql", "utf8");

assert.ok(app.includes('action: "create_case"'), "Staff should create one customer case link.");
assert.ok(app.includes('action: "case_load"'), "Customer links should open the multi-form case.");
assert.ok(app.includes('action: "case_create_form"'), "Customers should create forms inside their case.");
assert.ok(app.includes('action: customerState.caseMode ? "case_save" : "save"'));
assert.ok(app.includes('action: customerState.caseMode ? "case_submit" : "submit"'));
assert.ok(app.includes('action: customerState.caseMode ? "case_upload" : "upload"'));
assert.ok(app.includes('action: customerState.caseMode ? "case_download" : "download"'));
assert.ok(html.includes('id="caseApplications"'), "The customer case should provide a form chooser.");
assert.ok(!html.includes('id="linkForm"'), "Form selection belongs in the customer portal, not link creation.");

assert.ok(portal.includes('.from("customer_case_links")'), "Case capabilities should resolve server-side.");
assert.ok(portal.includes('short_code_hash: shortCodeHash'), "Only the short-code hash should be stored.");
assert.ok(portal.includes('.eq("customer_case_id", customerCase.id)'), "Customer form access must be scoped to its case.");
assert.ok(portal.includes('if (!isCaseAction) {\n    await admin.from("guest_links")'), "Submitting a case form must not consume its shared link.");
assert.ok(portal.includes('.from("guest_links")'), "Legacy application links should remain supported.");

assert.ok(migration.includes("applications_case_insurance_type_uidx"));
assert.ok(migration.includes("customer_cases_server_only"));
assert.ok(migration.includes("customer_case_links_server_only"));
assert.ok(migration.includes("revoke all on public.customer_cases, public.customer_case_links from public, anon, authenticated"));
assert.ok(migration.includes("generali_guard_application_case_link"));
console.log("PASS: multi-form cases, case-scoped customer operations, legacy links and server-only Supabase tables.");
