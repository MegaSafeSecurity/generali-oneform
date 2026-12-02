import fs from 'node:fs';
const files = [
  'supabase/functions/application-finalize/index.ts',
  'scripts/_renderer-test.ts'
];
const helper = `const isGenderValue = (value: string) => /^(m|f|l|p|male|female)$/i.test(value.trim());
const normalizeInsuredPersonCells = (values: string[]) => {
  const cells = [...values];
  // Older saved customer rows omit empty columns; restore the official 10-column order.
  if (cells.length === 4 && isGenderValue(cells[1])) {
    return [cells[0], "", "", cells[1], "", cells[2], "", cells[3], "", ""];
  }
  if (cells.length === 5 && isGenderValue(cells[2])) {
    return [cells[0], cells[1], "", cells[2], "", cells[3], "", cells[4], "", ""];
  }
  if (cells.length === 6 && isGenderValue(cells[3])) {
    return [cells[0], cells[1], cells[2], cells[3], "", cells[4], "", cells[5], "", ""];
  }
  if (cells.length === 7 && isGenderValue(cells[3])) {
    return [cells[0], cells[1], cells[2], cells[3], cells[4], cells[5], "", cells[6], "", ""];
  }
  return [...cells.slice(0, 10), ...Array(Math.max(0, 10 - cells.length)).fill("")];
};

`;
for (const file of files) {
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace('const PDF_RENDER_VERSION = "7";', 'const PDF_RENDER_VERSION = "8";');
  if (!s.includes('const normalizeInsuredPersonCells =')) {
    const anchor = 'const markYesNo = (page: any, data: Record<string, unknown>, key: string, yesX: number, noX: number, y: number) => {';
    if (!s.includes(anchor)) throw new Error('helper insertion anchor missing: '+file);
    s = s.replace(anchor, helper + anchor);
  }
  const before = 'const cells = row.split("|").map((v) => v.trim());';
  if (!s.includes(before)) throw new Error('row parser missing: '+file);
  s = s.replace(before, 'const cells = normalizeInsuredPersonCells(row.split("|").map((v) => v.trim()));');
  if (!s.includes('drawImageInBox(p3,signatureImage,325,410,110,36);')) throw new Error('GPA signature mapping missing: '+file);
  if (!s.includes('drawImageInBox(p3,stampImage,430,480,105,55);')) throw new Error('GPA stamp mapping missing: '+file);
  s = s.replace('drawImageInBox(p3,signatureImage,325,410,110,36);', 'drawImageInBox(p3,signatureImage,215,440,195,38);');
  s = s.replace('drawImageInBox(p3,stampImage,430,480,105,55);', 'drawImageInBox(p3,stampImage,430,510,125,60);');
  fs.writeFileSync(file, s);
}
let portal = fs.readFileSync('supabase/functions/customer-portal/index.ts','utf8');
if (!portal.includes('const PDF_RENDER_VERSION = "7";')) throw new Error('portal version missing');
portal = portal.replace('const PDF_RENDER_VERSION = "7";','const PDF_RENDER_VERSION = "8";');
fs.writeFileSync('supabase/functions/customer-portal/index.ts',portal);
let test = fs.readFileSync('tests/pdf-layout.test.cjs','utf8');
test = test.replaceAll('const PDF_RENDER_VERSION = \\"7\\"','const PDF_RENDER_VERSION = \\"8\\"');
test = test.replaceAll('PDF_RENDER_VERSION = \\"7\\"','PDF_RENDER_VERSION = \\"8\\"');
test = test.replace('assert(rendererHarness.includes(\'const PDF_RENDER_VERSION = "7"\'));','assert(rendererHarness.includes(\'const PDF_RENDER_VERSION = "8"\'));');
test = test.replace('assert(finalizer.includes(\'const PDF_RENDER_VERSION = "7"\'));','assert(finalizer.includes(\'const PDF_RENDER_VERSION = "8"\'));');
test = test.replace('assert(portal.includes(\'const PDF_RENDER_VERSION = "7"\'));','assert(portal.includes(\'const PDF_RENDER_VERSION = "8"\'));');
test = test.replace('assert(finalizer.includes(\'x: 647, w: 34\') && finalizer.includes(\'x: 391, w: 52\'));', 'assert(finalizer.includes(\'x: 647, w: 34\') && finalizer.includes(\'x: 391, w: 52\'));\nassert(finalizer.includes(\'normalizeInsuredPersonCells(row.split("|").map((v) => v.trim()))\'));\nassert(finalizer.includes(\'drawImageInBox(p3,signatureImage,215,440,195,38)\'));\nassert(finalizer.includes(\'drawImageInBox(p3,stampImage,430,510,125,60)\'));');
fs.writeFileSync('tests/pdf-layout.test.cjs',test);
console.log('Patched PDF renderer v8, legacy insured-person row normalization and GPA signature/stamp anchors.');
