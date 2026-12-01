const assert = require("node:assert/strict");
const fs = require("node:fs");
const portal = fs.readFileSync("supabase/functions/customer-portal/index.ts", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261201010000_add_application_archive_fields.sql", "utf8");

for (const action of ["create_correction_link", "archive_application", "restore_application"]) {
  assert.ok(portal.includes('"' + action + '"'), "missing staff action: " + action);
}
assert.ok(portal.includes('event_type: "customer_correction_link_created"'));
assert.ok(portal.includes('if (action === "staff_load")'));
assert.ok(portal.includes('if (action === "staff_save")'));
assert.ok(portal.includes('event_type: "staff_application_edited"'));
assert.ok(portal.includes('expectedUpdatedAt !== application.updated_at'));
assert.ok(portal.includes('.eq("updated_at", application.updated_at)'));
assert.ok(app.includes("expectedUpdatedAt: customerState.updatedAt"));
assert.ok(app.includes('action: "staff_load"'));
assert.ok(app.includes('action: "staff_save"'));
assert.ok(app.includes('formText("Simpan perubahan", "Save changes")'));
assert.ok(app.includes("PDF_METADATA_FAILED"));
assert.ok(app.includes("STAFF_EDIT_NOT_ALLOWED"));
assert.ok(portal.includes('event_type: "application_archived"'));
assert.ok(portal.includes('event_type: "application_restored"'));
assert.ok(portal.includes('if (application.archived_at) return json(410'), "archived links must be blocked");
assert.ok(portal.includes('.eq("agent_id", staff.id)'), "agent access must be limited to owned applications");
assert.ok(portal.includes('staff.role !== "admin"'), "HQ and agent authorization must be role checked");
assert.ok(migration.includes("archived_at timestamptz"));
assert.ok(migration.includes("archived_by uuid"));
assert.ok(migration.includes("archive_reason text"));
assert.ok(migration.includes("where archived_at is null"));
assert.ok(app.includes('data-app-edit='));
assert.ok(app.includes('data-app-archive='));
assert.ok(app.includes('data-app-restore='));
assert.ok(app.includes('customerPortalRequest({ action: "create_correction_link"'));
assert.ok(app.includes('customerPortalRequest({ action: "archive_application"'));
assert.ok(app.includes('customerPortalRequest({ action: "restore_application"'));
assert.ok(html.includes('id="tabArchived"'));
console.log("PASS: correction links, staff role checks, reversible archive/restore and portal controls.");
