const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
global.window = {};
require("../form-schemas.js");

const schemas = window.GENERALI_FORM_SCHEMAS;
assert.deepEqual(Object.keys(schemas).sort(), ["GPA", "PI", "PL"]);
for (const [type, schema] of Object.entries(schemas)) {
  assert.ok(schema.title && schema.version && schema.template, type + " metadata missing");
  const fields = schema.sections.flatMap((section) => section.fields);
  const ids = fields.map((field) => field.id);
  assert.equal(ids.length, new Set(ids).size, type + " field IDs must be unique");
  assert.ok(fields.some((field) => field.id === "declarationAccepted" && field.required), type + " declaration must be required");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "templates", schema.template)), type + " PDF template missing");
}
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const schemaIndex = html.indexOf('src="./form-schemas.js');
const appIndex = html.indexOf('src="./app.js');
assert.ok(schemaIndex >= 0 && appIndex >= 0, "form schema and app scripts must be present");
assert.ok(schemaIndex < appIndex, "form schema must load before app.js");
console.log("PASS: PI, PL and GPA schemas, required declarations and original PDF templates verified.");
