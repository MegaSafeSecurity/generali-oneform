const assert = require("node:assert/strict");
global.window = { location: { origin: 'https://megasafesecurity.github.io', pathname: '/generali-oneform/' } };
require("../config.js");
require("../form-schemas.js");

const cfg = window.GENERALI_ONEFORM_CONFIG;
const schemas = window.GENERALI_FORM_SCHEMAS;
assert.ok(cfg?.supabaseUrl && cfg?.supabaseAnonKey, "Supabase public config must exist");
assert.deepEqual(Object.keys(schemas).sort(), ["FGI", "GPA", "PI", "PL"]);
for (const [type, schema] of Object.entries(schemas)) {
  const ids = schema.sections.flatMap((section) => section.fields.map((field) => field.id));
  assert.equal(ids.length, new Set(ids).size, type + " field IDs must be unique");
  assert.ok(ids.includes("declarationAccepted"), type + " must include mandatory declaration");
}

const endpoint = cfg.supabaseUrl.replace(/\/$/, "") + "/functions/v1";
const headers = { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" };

async function post(name, body, authorization) {
  const response = await fetch(endpoint + "/" + name, {
    method: "POST",
    headers: { ...headers, ...(authorization ? { Authorization: authorization } : {}) },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, code: data.code || null, ok: data.ok ?? null };
}

(async () => {
  const tests = [];
  const createWithoutAuth = await post("customer-portal", { action: "create", formType: "PI" });
  assert.equal(createWithoutAuth.status, 401, "Customer link creation must require a valid agent/HQ session");
  tests.push({ test: "customer-link requires auth", ...createWithoutAuth });

  const invalidToken = await post("customer-portal", { action: "load", token: "0".repeat(64) });
  assert.equal(invalidToken.status, 404, "Unknown customer token must be rejected");
  tests.push({ test: "invalid customer token rejected", ...invalidToken });

  const hqInviteWithoutAuth = await post("customer-portal", { action: "invite_hq", email: "kevinlim9909@gmail.com" });
  assert.equal(hqInviteWithoutAuth.status, 401, "HQ invitations must require an authenticated HQ session");
  tests.push({ test: "HQ invitation requires authenticated HQ", ...hqInviteWithoutAuth });

  const staffDocsWithoutAuth = await post("customer-portal", {
    action: "staff_documents", applicationId: "00000000-0000-4000-8000-000000000000"
  });
  assert.equal(staffDocsWithoutAuth.status, 401, "Staff document retrieval must require an authenticated staff session");
  tests.push({ test: "staff document downloads require auth", ...staffDocsWithoutAuth });

  const finalizeWithoutAuth = await post("application-finalize", {
    action: "download", applicationId: "00000000-0000-4000-8000-000000000000"
  });
  assert.equal(finalizeWithoutAuth.status, 401, "PDF finalizer must require a verified JWT");
  tests.push({ test: "PDF finalizer requires auth", ...finalizeWithoutAuth });

  const emailWithoutAuth = await post("email-notify", {
    submissionId: "00000000-0000-4000-8000-000000000000"
  });
  assert.ok([401, 403].includes(emailWithoutAuth.status), "Email sender must reject unauthenticated requests");
  tests.push({ test: "email sender requires auth", ...emailWithoutAuth });

  console.log(JSON.stringify({
    result: "PASS",
    forms: Object.keys(schemas),
    formFieldCount: Object.fromEntries(Object.entries(schemas).map(([type,s]) => [type,s.sections.reduce((n,g)=>n+g.fields.length,0)])),
    tests
  }, null, 2));
})().catch((error) => {
  console.error("SMOKE_TEST_FAILED:", error.message);
  process.exitCode = 1;
});
