const fs = require("node:fs");
const app = fs.readFileSync("app.js", "utf8");
const edge = fs.readFileSync("supabase/functions/customer-portal/index.ts", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261211011923_branded_short_customer_links.sql", "utf8");
if (!app.includes('https://megasafesecurity.github.io/generali-oneform/')) throw new Error("Dashboard does not use the branded Generali OneForm base URL");
if (!app.includes('url.searchParams.set("l", result.shortCode)')) throw new Error("Dashboard does not place the short code in the URL");
if (!app.includes('if (!/^[A-Za-z0-9_-]{16}$/.test(String(result.shortCode || "")))')) throw new Error("Dashboard does not fail closed when a short code is missing");
if (app.includes("result.shortCode || result.token")) throw new Error("Dashboard still allows long-token URLs");
if (!app.includes('if (query.get("l")) return query.get("l")')) throw new Error("Customer portal does not read short URL");
if (!edge.includes('const shortCode = btoa(String.fromCharCode(...shortDigest.slice(0, 12)))')) throw new Error("Short code is not generated from 96-bit HMAC output");
if (!edge.includes('short_code_hash: shortCodeHash')) throw new Error("Short code hash is not stored");
if (!edge.includes('linkQuery.eq("short_code_hash", tokenHash)')) throw new Error("Short code is not resolved securely");
if (!edge.includes('linkQuery.eq("token_hash", tokenHash)')) throw new Error("Legacy token compatibility was removed");
if (!migration.includes("short_code_hash text") || !migration.includes("unique index")) throw new Error("Database migration is incomplete");
console.log("PASS: branded Generali OneForm URLs, short-code-only generation, fail-closed behavior, hashed storage and legacy token compatibility.");


const repairStart = edge.indexOf('if (action === "repair_customer_link")');
const repairEnd = edge.indexOf('if (action === "archive_application")', repairStart);
const repairBlock = edge.slice(repairStart, repairEnd);
const correctionStart = edge.indexOf('if (action === "create_correction_link")');
const correctionEnd = edge.indexOf('if (action === "archive_application")', correctionStart);
const correctionBlock = edge.slice(correctionStart, correctionEnd);
const restoreStart = edge.indexOf('// Restoring a pack member');
const restoreEnd = edge.indexOf('// Create PI + PL + GPA together', restoreStart);
const restoreBlock = edge.slice(restoreStart, restoreEnd);
for (const [name, block] of [["repair", repairBlock], ["correction", correctionBlock], ["restore", restoreBlock]]) {
  if (!block.includes(".upsert(") || !block.includes('onConflict: "token_hash"')) {
    throw new Error(name + " customer-link rotation does not safely reuse a previously revoked deterministic token hash");
  }
}
const shortLinkCorrectionStart = edge.indexOf('if (action === "create_correction_link")');
const shortLinkCorrectionEnd = edge.indexOf('if (action === "repair_customer_link")', shortLinkCorrectionStart);
const shortLinkCorrectionBlock = edge.slice(shortLinkCorrectionStart, shortLinkCorrectionEnd);
if (!shortLinkCorrectionBlock.includes("if (!shortCode)")) throw new Error("Standalone correction links must receive a short code.");
if (!shortLinkCorrectionBlock.includes("short_code_hash: shortCodeHash")) throw new Error("Standalone correction links must store only the short-code digest.");
if (!shortLinkCorrectionBlock.includes('new URL("?l=" + encodeURIComponent(shortCode), appBaseUrl)')) throw new Error("Correction emails must use the branded short URL base path.");
if (shortLinkCorrectionBlock.includes("#customer=")) throw new Error("New correction links must never expose the legacy raw token URL.");
if (!shortLinkCorrectionBlock.includes("packAware: Boolean(packItem)")) throw new Error("The correction response must distinguish standalone links from pack links.");
console.log("PASS: deterministic customer-link retries reuse the unique token-hash row safely across repair, correction and restore.");
