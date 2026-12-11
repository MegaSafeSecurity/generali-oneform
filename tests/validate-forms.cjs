const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
global.window = {};
require("../form-schemas.js");

const schemas = window.GENERALI_FORM_SCHEMAS;
assert.deepEqual(Object.keys(schemas).sort(), ["FGI", "GPA", "PI", "PL"]);
for (const [type, schema] of Object.entries(schemas)) {
  assert.ok(schema.title && schema.version && schema.template, type + " metadata missing");
  const fields = schema.sections.flatMap((section) => section.fields);
  const ids = fields.map((field) => field.id);
  assert.equal(ids.length, new Set(ids).size, type + " field IDs must be unique");
  assert.ok(fields.some((field) => field.id === "declarationAccepted" && field.required), type + " declaration must be required");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "templates", schema.template)), type + " PDF template missing");
}
const fgiFields = schemas.FGI.sections.flatMap((section) => section.fields);
for (const id of ["fgiThirdPartySignature","fgiThirdPartyName","fgiThirdPartyNric","fgiThirdPartyDate"]) {
  assert.ok(fgiFields.some((field) => field.id === id && field.required === false && /Optional/.test(field.label)), id + " must be optional and labelled");
}
assert.ok(schemas.FGI.sections.some((section) => /Third Party Verification Optional/.test(section.title)), "FGI third-party verification group must be marked optional");
const finalizer = fs.readFileSync(path.join(__dirname, "..", "supabase", "functions", "application-finalize", "index.ts"), "utf8");
assert.ok(!/const coverPages = await drawSummaryPages/.test(finalizer), "completed PDF must not prepend summary pages");
assert.ok(finalizer.includes("overlayOriginalForm(pdf, formType, formData, 0, signatureImage, stampImage)"), "customer data must be overlaid directly onto original Generali PDF pages");
const mappedFields = new Set([
  ...[...finalizer.matchAll(/(?:drawField|markYesNo|markYesNoGpa|markCheckbox)\(\s*\w+\s*,\s*data\s*,\s*"([^"]+)"/g)].map((match) => match[1]),
  ...[...finalizer.matchAll(/\bdata\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((match) => match[1]),
]);
for (const [type, schema] of Object.entries(schemas)) {
  for (const section of schema.sections) {
    for (const field of section.fields) {
      if (type === "GPA" && field.id === "agentNameCode") {
        assert.ok(finalizer.includes('drawField(p3,data,"agentNameCode",112,324,430,9,1)'), "Agent Name Code must be overlaid into the official Agent’s Name Code field");
        continue;
      }
      assert.ok(mappedFields.has(field.id), type + " field missing original PDF overlay: " + field.id);
    }
  }
}
const customerPortal = fs.readFileSync(path.join(__dirname, "..", "supabase", "functions", "customer-portal", "index.ts"), "utf8");
const downloadBranch = customerPortal.slice(customerPortal.indexOf('if (action === "download")'), customerPortal.indexOf('if (![\\"draft\\", \\"needs_correction\\"]'));
assert.ok(downloadBranch.includes("invokeFinalize(url, anon, service, application.id)"), "customer download must regenerate a missing completed PDF for submitted applications");
assert.ok(downloadBranch.includes("PDF_GENERATION_FAILED"), "customer download must return a clear generation error");
const appSource = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
assert.ok(appSource.includes("applyLanguage") && appSource.includes("languagePack"), "BM/EN language switch must have a real translation implementation");
assert.ok(!appSource.includes("Bahasa antara muka BM/EN akan dikemas kini berperingkat"), "language switch must not remain a placeholder");
for (const [type, schema] of Object.entries(schemas)) {
  assert.ok(customerPortal.includes(type + ': "' + schema.version + '"'), type + " form version must match customer-portal");
}
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const schemaIndex = html.indexOf('src="./form-schemas.js');
const planIndex = html.indexOf('src="./biz-pa-plans.js');
const appIndex = html.indexOf('src="./app.js');
assert.ok(schemaIndex >= 0 && planIndex >= 0 && appIndex >= 0, "form schema, Biz PA plan calculator and app scripts must be present");
assert.ok(schemaIndex < planIndex && planIndex < appIndex, "Biz PA plan calculator must load after schemas and before app.js");
assert.ok(fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8").includes("validateBizPaPlan"), "Biz PA selection must be validated before review");
console.log("PASS: PI, PL, GPA and FGI schemas, PDF field overlays, backend form versions and original templates verified.");
