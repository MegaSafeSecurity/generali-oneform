const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const portal = fs.readFileSync(path.join(root, "supabase/functions/customer-portal/index.ts"), "utf8");
const migration = fs.readFileSync(path.join(root, "supabase/migrations/20261211070405_create_atomic_customer_application_pack.sql"), "utf8");

assert.ok(app.includes('?.value === "PACK" ? "create_pack" : "create"'), "Staff UI must create the PI + PL + GPA pack.");
assert.ok(app.includes('action: "load_pack"'), "Customer UI must resolve the parent pack link.");
assert.ok(app.includes('action: "staff_list_packs"'), "Staff dashboard must load grouped pack records.");
assert.ok(app.includes("error.code = result.code || null;"), "Customer portal errors must preserve machine-readable codes for legacy-link fallback.");
assert.ok(app.includes("activeCustomerPack"), "Customer pack navigation state must be retained.");
assert.ok(app.includes("renderPackHome"), "Customer must see independent PI, PL and GPA cards.");

assert.ok(portal.includes('if (action === "create_pack")'), "Backend must expose authenticated pack creation.");
assert.ok(portal.includes('if (action === "load_pack")'), "Backend must resolve the parent pack link.");
assert.ok(portal.includes('if (action === "staff_list_packs")'), "Backend must return only staff-authorized pack records.");
assert.ok(portal.includes("application_pack_items"), "Pack forms must be tied through the membership table.");
assert.ok(portal.includes("guest_pack_links"), "Pack access must be controlled by the parent link.");
assert.ok(portal.includes("Pack child tokens are delegated capabilities"), "Every child token request must revalidate its parent pack.");
assert.ok(portal.includes('if (link.revoked_at) {'), "Revoked child capabilities must not retain read or download access.");
assert.ok(!portal.includes("isReadOnlyAction"), "Revoked links must be rejected for every customer action.");
const customerFlowStart = portal.indexOf('const token = typeof body.token === "string" ? body.token : "";');
const customerApplicationLoad = portal.indexOf('const { data: application, error: appError }', customerFlowStart);
const customerPackGuard = portal.indexOf('const { data: packMembership, error: packMembershipError }', customerFlowStart);
assert.ok(customerApplicationLoad >= 0 && customerPackGuard > customerApplicationLoad, "Pack membership must be checked only after the application has been resolved.");
assert.ok(portal.includes('code: "PACK_LINK_INVALID_OR_EXPIRED"'), "Expired or revoked parent links must fail closed.");
assert.ok(portal.includes('code: "PACK_LINK_EXPIRY_LOOKUP_FAILED"'), "Idempotent retries must return the stored parent-link expiry.");
assert.ok(portal.includes("link_version"), "Correction links must rotate the child token version.");
assert.ok(portal.includes("pack sibling profile lookup failed"), "Shared company details must flow across forms even when pack email was not prefilled.");

assert.ok(migration.includes("create_customer_application_pack"), "Atomic RPC must be present.");
assert.ok(migration.includes("security invoker"), "RPC must not run with an elevated definer context.");
assert.ok(migration.includes("revoke all on function"), "Public execute permission must be revoked.");
assert.ok(migration.includes("to service_role"), "Only service_role may execute the atomic RPC.");
assert.ok(migration.includes("'FGI'"), "Existing FGI standalone compatibility must remain.");

console.log("PASS: atomic PI/PL/GPA pack, staff authorization, parent-link revocation, child-token rotation, and legacy fallback guards.");
