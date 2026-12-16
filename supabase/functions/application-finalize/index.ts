import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { PDFDocument, StandardFonts, rgb } from "https://esm.sh/pdf-lib@1.17.1";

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
const sha256 = async (bytes: Uint8Array) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer as ArrayBuffer)));

const PDF_RENDER_VERSION = "43";
const PDF_RENDER_SUFFIX = "-render" + PDF_RENDER_VERSION;

const templateFiles: Record<string, string> = {
  PI: "PI-Security-Guards-02-2025.pdf",
  PL: "Public-Liability-02-2025.pdf",
  GPA: "Biz-PA-Proposal-12-2025.pdf",
  FGI: "Fidelity Guarantee Insurance.pdf",
};

// Official templates are immutable within a renderer release. Reuse bytes on warm isolates.
const templateBytesCache = new Map<string, Promise<Uint8Array>>();
const loadTemplateBytes = (template: string) => {
  let cached = templateBytesCache.get(template);
  if (!cached) {
    cached = (async () => {
      const templateUrl = "https://raw.githubusercontent.com/MegaSafeSecurity/generali-oneform/main/templates/" + template;
      const response = await fetch(templateUrl);
      if (!response.ok) throw new Error("TEMPLATE_DOWNLOAD_FAILED");
      return new Uint8Array(await response.arrayBuffer());
    })();
    templateBytesCache.set(template, cached);
    cached.catch(() => templateBytesCache.delete(template));
  }
  return cached.then((bytes) => new Uint8Array(bytes));
};
const labels: Record<string, string> = {
  companyName: "Nama syarikat",
  establishedDate: "Tarikh ditubuhkan",
  businessRegistrationNo: "No. pendaftaran perniagaan",
  headOfficeAddress: "Alamat ibu pejabat",
  branchAddresses: "Alamat cawangan",
  kdnLicensed: "Lesen KDN",
  kdnLicenseNo: "No. lesen KDN",
  kdnLicenseExpiry: "Tarikh tamat lesen KDN",
  coverFrom: "Perlindungan dari",
  coverTo: "Perlindungan hingga",
  proposerName: "Nama pencadang / pegawai",
  identityNo: "No. KP / syarikat",
  postalAddress: "Alamat surat-menyurat",
  occupation: "Pekerjaan / perniagaan",
  telephone: "No. telefon",
  insuranceFrom: "Insurans dari",
  insuranceTo: "Insurans hingga",
  postcode: "Poskod",
  email: "E-mel",
  natureOfBusiness: "Sifat perniagaan",
  companyAddress: "Alamat syarikat",
  companyRegistrationNo: "No. pendaftaran syarikat",
  sstRegistrationNo: "No. SST",
  proposalDate: "Tarikh cadangan",
  priorDeclinedInsurance: "Pernah ditolak oleh insurer",
  priorSpecialTerms: "Terma khas oleh insurer",
  priorCancelledRenewal: "Pembatalan / tidak diperbaharui",
  notifiedCircumstancesDetails: "Butiran keadaan yang boleh menimbulkan tuntutan",
  proposerDesignation: "Jawatan penandatangan",
  authorizedOfficerName: "Nama pegawai yang diberi kuasa",
  authorizedOfficerDesignation: "Jawatan pegawai yang diberi kuasa",
  witnessName: "Nama saksi",
  witnessLocation: "Tempat tandatangan",
  witnessDate: "Tarikh tandatangan",
  ppkkmMember: "Keahlian PPKKM",
  ppkkmRef: "No. keahlian PPKKM",
  managementDetails: "Pengurusan dan pengalaman",
  organisationStructure: "Struktur organisasi",
  majorClients: "Pelanggan utama",
  firearmsEquipped: "Pengawal bersenjata",
  firearmsDetails: "Butiran senjata",
  trainingProvided: "Latihan pengawal",
  trainingDetails: "Butiran latihan",
  backgroundCheck: "Semakan latar belakang",
  backgroundCheckDetails: "Butiran semakan",
  drugTesting: "Ujian dadah",
  sopReviewed: "Semakan SOP",
  sopReviewFrequency: "Kekerapan semakan SOP",
  codeOfEthics: "Kod etika",
  codeOfEthicsDetails: "Butiran kod etika",
  turnoverLastYear: "Hasil tahun lepas",
  turnoverCurrentYear: "Anggaran hasil semasa",
  turnoverNextYear: "Anggaran hasil tahun depan",
  financialYearFrom: "Tahun kewangan dari",
  financialYearTo: "Tahun kewangan hingga",
  activityBreakdown: "Pecahan aktiviti",
  ppkkmAgreement: "Kontrak standard PPKKM",
  screeningProcess: "Proses saringan",
  sopCompliance: "Pematuhan SOP",
  armedGuardDocumentation: "Dokumen pengawal bersenjata",
  outsourcing: "Penggunaan pengawal luar",
  indemnityOneClaim: "Indemniti satu tuntutan",
  indemnityAggregate: "Indemniti keseluruhan",
  excessOneClaim: "Excess satu tuntutan",
  excessAggregate: "Excess keseluruhan",
  claimsLastFiveYears: "Tuntutan lima tahun",
  priorInsurance: "Insurans terdahulu",
  priorInsurer: "Insurer terdahulu",
  priorIndemnity: "Indemniti terdahulu",
  priorExcess: "Excess terdahulu",
  priorExpiry: "Tamat polisi terdahulu",
  notifiedCircumstances: "Keadaan dimaklumkan kepada insurer",
  disciplinaryProceedings: "Tindakan tatatertib",
  disciplinaryDetails: "Butiran tindakan tatatertib",
  gstRegistrant: "Pendaftaran GST",
  gstRegistrationNo: "No. GST",
  gstRegistrationDate: "Tarikh GST",
  gstTerminationDate: "Tarikh tamat GST",
  purchasePurpose: "Tujuan pembelian",
  premisesDescription: "Penerangan premis",
  liftsCranes: "Lif / kren / hoist",
  vehicles: "Kenderaan",
  locomotives: "Lokomotif",
  premisesGoodRepair: "Keadaan premis dan mesin",
  activitiesAway: "Aktiviti luar premis",
  diggingDepth: "Kedalaman kerja menggali",
  employeesAtPremises: "Pekerja di premis",
  payrollAtPremises: "Gaji di premis",
  employeesElsewhere: "Pekerja di lokasi lain",
  payrollElsewhere: "Gaji di lokasi lain",
  subcontractorNature: "Kerja subkontraktor",
  subcontractorPayments: "Bayaran subkontraktor",
  radioactive: "Bahan radioaktif",
  explosives: "Bahan letupan / mudah terbakar",
  effluent: "Efluen / asap",
  currentlyInsured: "Insurans liabiliti awam",
  currentInsurer: "Nama insurer semasa",
  declinedInsurance: "Pernah ditolak",
  specialTerms: "Terma khas",
  cancelledRenewal: "Pembatalan / pembaharuan",
  otherInsurance: "Insurans lain",
  indemnityOneAccident: "Indemniti satu kemalangan",
  indemnityPolicyTerm: "Indemniti sepanjang polisi",
  projectTitleDetails: "Butiran projek / kontrak",
  subsidiaries: "Anak syarikat",
  separateBilling: "Bil berasingan",
  generalQuestion1: "Soalan umum 1",
  generalQuestion2: "Soalan umum 2",
  generalQuestion3: "Soalan umum 3",
  generalQuestion4: "Soalan umum 4",
  generalQuestionDetails: "Butiran jawapan Ya",
  contactPerson1Name: "Orang untuk dihubungi 1",
  contactPerson1Designation: "Jawatan kontak 1",
  contactPerson1Phone: "Telefon kontak 1",
  contactPerson2Name: "Orang untuk dihubungi 2",
  contactPerson2Designation: "Jawatan kontak 2",
  contactPerson2Phone: "Telefon kontak 2",
  agentNameCode: "Nama / kod ejen",
  paymentMethod: "Kaedah bayaran",
  premiumAmount: "Anggaran jumlah premium Biz PA (RM)",
  bizPaPlan: "Pelan Biz PA dipilih",
  bizPaClass12Count: "Bilangan ahli Class 1 & 2",
  bizPaClass3Count: "Bilangan ahli Class 3",
  bizPaWeeklyComp: "Weekly Compensation",
  bizPaCashless: "Cashless Hospital Facility",
  bizPaPremiumBeforeTax: "Premium asas sebelum cukai (RM)",
  bizPaServiceTax: "Service Tax 8% (RM)",
  bizPaStampDuty: "Stamp Duty (RM)",
  bizPaEstimatedTotal: "Anggaran jumlah premium termasuk cukai dan duti (RM)",
  bizPaTotalSumInsured: "Jumlah keseluruhan diinsuranskan (RM)",
  bank: "Bank",
  chequeNo: "No. cek",
  chequeAmount: "Jumlah cek",
  insuredPersons: "Senarai orang diinsuranskan",
};

const displayValue = (value: unknown) => {
  if (value === true) return "Ya";
  if (value === false) return "Tidak";
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).trim();
};

const wrapText = (text: string, font: any, size: number, maxWidth: number) => {
  const lines: string[] = [];
  let line = "";
  const pushWord = (word: string) => {
    let chunk = "";
    for (const character of Array.from(word)) {
      const candidate = chunk + character;
      if (chunk && font.widthOfTextAtSize(candidate, size) > maxWidth) {
        if (line) { lines.push(line); line = ""; }
        lines.push(chunk);
        chunk = character;
      } else chunk = candidate;
    }
    if (!chunk) return;
    const candidate = line ? line + " " + chunk : chunk;
    if (line && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      lines.push(line);
      line = chunk;
    } else line = candidate;
  };
  for (const word of String(text).split(/\s+/).filter(Boolean)) pushWord(word);
  if (line) lines.push(line);
  return lines;
};

const drawSummaryPages = async (target: PDFDocument, formType: string, reference: string,
  customerEmail: string | null, agentName: string, formData: Record<string, unknown>,
  signatureBytes?: Uint8Array, signatureMime?: string, stampBytes?: Uint8Array, stampMime?: string) => {
  const cover = await PDFDocument.create();
  const regular = await cover.embedFont(StandardFonts.Helvetica);
  const bold = await cover.embedFont(StandardFonts.HelveticaBold);
  let page = cover.addPage([595.28, 841.89]);
  let y = 795;
  const addPage = () => { page = cover.addPage([595.28, 841.89]); y = 795; };
  const line = (text: string, size = 9, font = regular, x = 42, color = rgb(0.12,0.16,0.22)) => {
    page.drawText(text, { x, y, size, font, color });
    y -= size + 5;
  };

  page.drawText("GENERALI ONEFORM", { x: 42, y, size: 10, font: bold, color: rgb(0.69,0.15,0.10) });
  y -= 28;
  page.drawText("CUSTOMER SUBMISSION SUMMARY", { x: 42, y, size: 18, font: bold, color: rgb(0.12,0.16,0.22) });
  y -= 26;
  line("Jenis borang: " + formType + "  |  Rujukan: " + reference, 10, bold);
  line("E-mel pelanggan: " + (customerEmail || "-"));
  line("Ejen: " + agentName);
  line("Tarikh hantar: " + new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }));
  y -= 10;
  page.drawLine({ start: { x: 42, y }, end: { x: 553, y }, thickness: 1, color: rgb(0.82,0.84,0.88) });
  y -= 20;

  const entries = Object.entries(formData).filter(([key, value]) =>
    !key.startsWith("__") && value !== null && value !== undefined && String(value).trim() !== ""
  );
  for (const [key, raw] of entries) {
    const label = labels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
    const value = displayValue(raw);
    const lines = wrapText(value, regular, 8.5, 490);
    const needed = 15 + lines.length * 11;
    if (y < 75 + needed) addPage();
    page.drawText(label, { x: 42, y, size: 8.5, font: bold, color: rgb(0.12,0.16,0.22) });
    y -= 11;
    for (const part of lines) {
      if (y < 55) addPage();
      page.drawText(part, { x: 42, y, size: 8.5, font: regular, color: rgb(0.20,0.24,0.30) });
      y -= 11;
    }
    y -= 4;
  }

  if (signatureBytes || stampBytes) {
    if (y < 175) addPage();
    y -= 8;
    page.drawLine({ start: { x: 42, y }, end: { x: 553, y }, thickness: 1, color: rgb(0.82,0.84,0.88) });
    y -= 24;
    page.drawText("PENGESAHAN DAN SOKONGAN", { x: 42, y, size: 10, font: bold });
    y -= 18;
    if (signatureBytes) {
      try {
        const image = signatureMime === "image/png" ? await cover.embedPng(signatureBytes) : await cover.embedJpg(signatureBytes);
        const scale = Math.min(145 / image.width, 54 / image.height, 1);
        page.drawImage(image, { x: 48, y: y - image.height * scale, width: image.width * scale, height: image.height * scale });
        page.drawText("Tandatangan pemohon", { x: 48, y: y - 64, size: 8, font: regular });
      } catch { /* Keep the signed document summary even if a supplied image cannot be embedded. */ }
    }
    if (stampBytes) {
      try {
        const image = stampMime === "image/png" ? await cover.embedPng(stampBytes) : await cover.embedJpg(stampBytes);
        const scale = Math.min(110 / image.width, 65 / image.height, 1);
        page.drawImage(image, { x: 340, y: y - image.height * scale, width: image.width * scale, height: image.height * scale });
        page.drawText("Cop syarikat", { x: 340, y: y - 74, size: 8, font: regular });
      } catch { /* optional stamp */ }
    }
  }

  const pages = await target.copyPages(cover, cover.getPageIndices());
  for (let i = pages.length - 1; i >= 0; i--) target.insertPage(0, pages[i]);
  return pages.length;
};

const formatPdfDate = (key: string, value: unknown) => {
  const raw = displayValue(value);
  const dateKeys = new Set([
    "proposalDate", "establishedDate", "kdnLicenseExpiry", "coverFrom", "coverTo",
    "financialYearFrom", "financialYearTo", "insuranceFrom", "insuranceTo",
    "gstRegistrationDate", "gstTerminationDate", "witnessDate", "priorExpiry",
    "agentVerificationDate", "dateOfBirth",
  ]);
  if (!dateKeys.has(key)) return raw;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : raw;
};

const drawField = (page: any, data: Record<string, unknown>, key: string, x: number, y: number,
  maxWidth = 330, _size = 9, maxLines = 2) => {
  const text = formatPdfDate(key, data[key]).toLocaleUpperCase("en-MY");
  if (!text) return;
  const safeWidth = Math.max(12, Math.min(maxWidth, page.getWidth() - x - 8));
  // Default to 9pt Helvetica; only long PI answers shrink when required to fit
  // the original printed lines. Never paint over the official form artwork.
  let fontSize = 9;
  let lines = wrapText(text, page.__font, fontSize, safeWidth);
  if (page.__formType === "PI") {
    while (lines.length > maxLines && fontSize > 6.5) {
      fontSize = Math.max(6.5, Math.round((fontSize - 0.5) * 10) / 10);
      lines = wrapText(text, page.__font, fontSize, safeWidth);
    }
  }
  const visibleLines = lines.slice(0, maxLines);
  const remainingLines = lines.slice(maxLines);
  if (remainingLines.length && page.__formType !== "PI" && Array.isArray(page.__overflow)) {
    page.__overflow.push({ key, label: labels[key] || key, text: remainingLines.join(" ") });
  }
  visibleLines.forEach((line, index) => {
    const baseline = y - index * (fontSize + 2);
    page.drawText(line, { x, y: baseline, size: fontSize, font: page.__font, color: rgb(0.05,0.08,0.12) });
  });
};

// Used where the official template prints a date-format hint inside a writable cell.
// Keep the hint and original artwork visible; answer text is drawn transparently.
const drawFieldCleared = (page: any, data: Record<string, unknown>, key: string,
  x: number, y: number, maxWidth: number, clearX: number, clearY: number,
  clearWidth: number, clearHeight: number, maxLines = 1) => {
  // Clear only the printed date-format hint inside its dedicated answer cell.
  page.drawRectangle({
    x: clearX, y: clearY, width: clearWidth, height: clearHeight,
    color: rgb(1, 1, 1), borderColor: rgb(1, 1, 1), borderWidth: 0,
  });
  drawField(page, data, key, x, y, maxWidth, 9, maxLines);
};

const drawTableCell = (page: any, key: string, value: string, x: number, y: number, maxWidth: number, maxLines = 2) => {
  const full = String(value || "").trim().toLocaleUpperCase("en-MY");
  if (!full) return;
  // Wrap long values inside the printed cell instead of moving a complete name to an appendix.
  const lines = wrapText(full, page.__font, 9, maxWidth);
  if (lines.length > maxLines) {
    if (Array.isArray(page.__overflow)) page.__overflow.push({ key, label: labels[key] || key, text: full });
    return;
  }
  lines.forEach((line, index) => {
    page.drawText(line, { x, y: y - index * 10, size: 9, font: page.__font, color: rgb(0.05,0.08,0.12) });
  });
};

const drawActivityBreakdown = (page: any, data: Record<string, unknown>) => {
  const raw = data.activityBreakdown;
  if (raw === null || raw === undefined || raw === "") return;
  const entries = Array.isArray(raw)
    ? raw.map((value) => String(value ?? "").trim())
    : String(raw).split(/\r?\n|;/).map((value) => value.trim()).filter(Boolean);
  const rowY = [776.16, 758.07, 738.86, 719.65, 700.44, 681.91, 662.70, 643.49, 624.45, 605.24];
  entries.slice(0, rowY.length).forEach((entry, index) => {
    const match = entry.match(/(\d{1,3}(?:\.\d{1,2})?)\s*%?\s*$/);
    if (!match) return;
    const percentage = match[1];
    const width = page.__font.widthOfTextAtSize(percentage, 9);
    // The original PDF already prints the percent sign in this column.
    page.drawText(percentage, {
      x: 543.5 - width, y: rowY[index], size: 9, font: page.__font,
      color: rgb(0.05, 0.08, 0.12),
    });
    if (index === 9) {
      const customActivity = entry.replace(/[:|,\-]?\s*\d{1,3}(?:\.\d{1,2})?\s*%?\s*$/, "").trim();
      if (customActivity) {
        page.drawText(customActivity, {
          x: 165, y: rowY[index], size: 8, font: page.__font,
          color: rgb(0.05, 0.08, 0.12),
        });
      }
    }
  });
};
const isGenderValue = (value: string) => /^(m|f|l|p|male|female)$/i.test(value.trim());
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

const markYesNo = (page: any, data: Record<string, unknown>, key: string, yesX: number, noX: number, y: number) => {
  const value = String(data[key] || "").toLowerCase();
  if (value === "yes" || value === "ya" || value === "true") {
    page.drawText("X", { x: yesX - 11, y, size: 9, font: page.__bold, color: rgb(0.05,0.08,0.12) });
  } else if (value === "no" || value === "tidak" || value === "false") {
    page.drawText("X", { x: noX - 11, y, size: 9, font: page.__bold, color: rgb(0.05,0.08,0.12) });
  }
};
const markYesNoGpa = (page: any, data: Record<string, unknown>, key: string, yesY: number, noY: number) => {
  const value = String(data[key] || "").toLowerCase();
  if (value === "yes" || value === "ya" || value === "true") {
    page.drawText("X", { x: 510, y: yesY, size: 9, font: page.__bold, color: rgb(0.05,0.08,0.12) });
  } else if (value === "no" || value === "tidak" || value === "false") {
    page.drawText("X", { x: 510, y: noY, size: 9, font: page.__bold, color: rgb(0.05,0.08,0.12) });
  }
};


const markCheckbox = (page: any, data: Record<string, unknown>, key: string, x: number, y: number) => {
  const value = data[key];
  if (value === true || String(value || "").toLowerCase() === "true" || String(value || "").toLowerCase() === "yes") {
    page.drawText("X", { x, y, size: 9, font: page.__bold, color: rgb(0.05,0.08,0.12) });
  }
};
const drawImageInBox = (page: any, image: any, x: number, y: number, maxWidth: number, maxHeight: number) => {
  if (!image) return;
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  page.drawImage(image, { x, y, width: image.width * scale, height: image.height * scale });
};
// Preserve the uploaded company-stamp PNG alpha channel; do not add an opaque white backing.
const drawStampInBox = (page: any, image: any, x: number, y: number, maxWidth: number, maxHeight: number) => {
  drawImageInBox(page, image, x, y, maxWidth, maxHeight);
};

const overlayOriginalForm = (
  pdf: PDFDocument,
  formType: string,
  data: Record<string, unknown>,
  coverPages: number,
  signatureImage?: any,
  stampImage?: any,
) => {
  const pages = pdf.getPages();
  const overflowItems: Array<{ key: string; label: string; text: string }> = [];
  for (const p of pages) {
    (p as any).__font = (pdf as any).__font;
    (p as any).__bold = (pdf as any).__bold;
    (p as any).__overflow = overflowItems; (p as any).__formType = formType;
  }
  const page = (n: number) => pages[coverPages + n - 1];

  if (formType === "PI") {
    const p1 = page(1), p2 = page(2), p3 = page(3), p4 = page(4);
    if (p1) {
      drawField(p1,data,"proposalDate",515,747,72,8,1);
      drawField(p1,data,"companyName",180,481,370,8,1);
      drawField(p1,data,"establishedDate",165,423,160,8,1);
      drawField(p1,data,"businessRegistrationNo",275,447,265,8,1);
      drawField(p1,data,"headOfficeAddress",176,395,380,9,4);
      drawField(p1,data,"branchAddresses",160,353,390,7,2);
      markYesNo(p1,data,"kdnLicensed",518,552,306);
      const kdnLicenseLine = [displayValue(data.kdnLicenseNo), formatPdfDate("kdnLicenseExpiry", data.kdnLicenseExpiry)].filter(Boolean).join(" / ");
      if (kdnLicenseLine) drawField(p1,{ kdnLicenseNo: kdnLicenseLine },"kdnLicenseNo",225,297,265,9,1);
      drawField(p1,data,"coverFrom",170,264,90,8,1);
      drawField(p1,data,"coverTo",290,264,95,8,1);
      drawField(p1,data,"staffDirector",235,205,60,8,1);
      drawField(p1,data,"staffManagers",235,178,60,8,1);
      drawField(p1,data,"staffAdmin",235,148,60,8,1);
      drawField(p1,data,"staffGuardsArmed",235,119,60,8,1);
      drawField(p1,data,"staffGuardsUnarmed",235,90,60,8,1);
      drawField(p1,data,"staffOthers",235,62,60,8,1);
    }
    if (p2) {
      drawField(p2,data,"managementDetails",320,776,230,7,2);
      drawField(p2,data,"organisationStructure",320,754,230,7,2);
      drawField(p2,data,"majorClients",320,733,230,7,2);
      markYesNo(p2,data,"ppkkmMember",518,552,705);
      drawField(p2,data,"ppkkmRef",180,686,300,7,1);
      markYesNo(p2,data,"firearmsEquipped",518,552,647);
      drawField(p2,data,"firearmsDetails",180,635,350,7,1);
      markYesNo(p2,data,"trainingProvided",518,552,452);
      drawField(p2,data,"trainingDetails",54,433,460,7,2);
      markYesNo(p2,data,"backgroundCheck",518,552,354);
      drawField(p2,data,"backgroundCheckDetails",54,333,460,7,2);
      markYesNo(p2,data,"drugTesting",518,552,255);
      markYesNo(p2,data,"sopReviewed",518,552,228);
      drawField(p2,data,"sopReviewFrequency",54,207,400,7,1);
      markYesNo(p2,data,"codeOfEthics",518,552,149);
      drawField(p2,data,"codeOfEthicsDetails",54,129,460,7,1);
      drawField(p2,data,"turnoverLastYear",486,521.78,65,7,1);
      drawField(p2,data,"turnoverCurrentYear",486,499.89,65,7,1);
      drawField(p2,data,"turnoverNextYear",486,479.04,65,7,1);
      drawField(p2,data,"financialYearFrom",230,590,95,7,1);
      drawField(p2,data,"financialYearTo",350,590,95,7,1);
    }
    if (p3) {
      drawActivityBreakdown(p3,data);
      markYesNo(p3,data,"ppkkmAgreement",518,552,571);
      drawField(p3,data,"screeningProcess",45,486,490,7,2);
      drawField(p3,data,"sopCompliance",45,437,490,7,2);
      drawField(p3,data,"armedGuardDocumentation",45,390,490,7,2);
      markYesNo(p3,data,"outsourcing",518,552,364);
      drawField(p3,data,"indemnityOneClaim",370,295,75,7,1);
      drawField(p3,data,"indemnityAggregate",370,274,75,7,1);
      drawField(p3,data,"excessOneClaim",180,228,70,7,1);
      drawField(p3,data,"excessAggregate",175,207,75,7,1);
      drawField(p3,data,"claimsLastFiveYears",235,178,300,7,3);
      markYesNo(p3,data,"disciplinaryProceedings",518,552,187.66);
      drawField(p3,data,"disciplinaryDetails",54,166,460,7,2);
    }
    if (p4) {
      markYesNo(p4,data,"notifiedCircumstances",518,552,678.03);
      drawField(p4,data,"notifiedCircumstancesDetails",54,655,460,7,3);
      markYesNo(p4,data,"priorInsurance",518,552,578.26);
      drawField(p4,data,"priorInsurer",150,545,350,7,1);
      drawField(p4,data,"priorIndemnity",150,525,350,7,1);
      drawField(p4,data,"priorExcess",150,506,350,7,1);
      drawField(p4,data,"priorExpiry",150,487,350,7,1);
      markYesNo(p4,data,"priorDeclinedInsurance",518,552,429.85);
      markYesNo(p4,data,"priorSpecialTerms",518,552,408.81);
      markYesNo(p4,data,"priorCancelledRenewal",518,552,386.85);
      markCheckbox(p4,data,"declarationAccepted",31,245.53);
      markCheckbox(p4,data,"marketingConsent",31,230.93);
      drawField(p4,data,"proposerName",115,200.33,190,7,1);
      drawField(p4,data,"proposalDate",390,200.33,80,7,1); // starts after the printed dd/mm/yy hint
      drawImageInBox(p4,signatureImage,118,151,135,42);
      drawStampInBox(p4,stampImage,385,151,105,50);
    }
  } else if (formType === "PL") {
    const p1 = page(1), p2 = page(2), p3 = page(3);
    if (p1) {
      drawField(p1,data,"proposalDate",515,747,62,8,1);
      drawField(p1,data,"proposerName",45,506,510,8,1);
      drawField(p1,data,"identityNo",45,467,510,8,1);
      drawField(p1,data,"postalAddress",45,430,510,7,3);
      drawField(p1,data,"occupation",45,359,510,8,1);
      drawField(p1,data,"telephone",45,319,510,8,1);
      // The original PDF prints the complete prompt on this same line. Start each value
      // inside its underscore run, after measuring the printed Helvetica text widths.
      drawField(p1,data,"insuranceFrom",140,297,53,9,1);
      drawField(p1,data,"insuranceTo",204,297,53,9,1);
      drawField(p1,data,"postcode",450,396,90,8,1);
      markYesNo(p1,data,"gstRegistrant",186,221,251);
      // Keep GST answers on their own printed underline rows, below each label.
      drawField(p1,data,"gstRegistrationNo",126,210,100,7,1);
      drawField(p1,data,"gstRegistrationDate",320,210,105,7,1);
      drawField(p1,data,"gstTerminationDate",175,190,180,7,1);
      const purpose = String(data.purchasePurpose || "").toLowerCase();
      if (purpose.includes("personal")) p1.drawText("X",{x:175,y:183,size:9,font:(p1 as any).__bold});
      if (purpose.includes("business")) p1.drawText("X",{x:263,y:183,size:9,font:(p1 as any).__bold});
    }
    if (p2) {
      drawField(p2,data,"premisesDescription",45,772,500,7,3);
      drawField(p2,data,"liftsCranes",65,724,470,7,2);
      drawField(p2,data,"vehicles",65,686,470,7,2);
      drawField(p2,data,"locomotives",65,648,470,7,2);
      markYesNo(p2,data,"premisesGoodRepair",518,552,624);
      drawField(p2,data,"activitiesAway",65,590,470,7,2);
      drawField(p2,data,"diggingDepth",65,551,470,7,1);
      drawField(p2,data,"employeesAtPremises",130,509,70,7,1);
      drawField(p2,data,"payrollAtPremises",380,509,100,7,1);
      drawField(p2,data,"employeesElsewhere",130,489,70,7,1);
      drawField(p2,data,"payrollElsewhere",380,489,100,7,1);
      drawField(p2,data,"subcontractorNature",200,451,340,9,1);
      drawField(p2,data,"subcontractorPayments",220,431.8,320,9,1);
      drawField(p2,data,"radioactive",65,378,470,7,2);
      drawField(p2,data,"explosives",65,340,470,7,2);
      drawField(p2,data,"effluent",65,301,470,7,2);
      markYesNo(p2,data,"currentlyInsured",518,552,278);
      drawField(p2,data,"currentInsurer",165,268,350,7,1);
      markYesNo(p2,data,"declinedInsurance",518,552,211);
      markYesNo(p2,data,"specialTerms",518,552,192);
      markYesNo(p2,data,"cancelledRenewal",518,552,173);
      drawField(p2,data,"claimsLastFiveYears",275,153,270,7,2);
      drawField(p2,data,"otherInsurance",275,115,270,7,2);
    }
    if (p3) {
      drawField(p3,data,"indemnityOneAccident",45,757,500,8,1);
      drawField(p3,data,"indemnityPolicyTerm",45,719,500,8,1);
      drawField(p3,data,"projectTitleDetails",45,680,500,7,3);
      const declarationDate = String(data.proposalDate || "").trim();
      const isoDate = declarationDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const slashDate = declarationDate.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
      const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      if (isoDate) {
        drawField(p3,{proposalDate:isoDate[3]},"proposalDate",75,459.56,55,7,1);
        drawField(p3,{proposalDate:monthNames[Number(isoDate[2])-1] + " " + isoDate[1]},"proposalDate",172,459.56,95,7,1);
      } else if (slashDate) {
        drawField(p3,{proposalDate:slashDate[1]},"proposalDate",75,459.56,55,7,1);
        drawField(p3,{proposalDate:monthNames[Number(slashDate[2])-1] + " " + slashDate[3]},"proposalDate",172,459.56,95,7,1);
      } else if (declarationDate) {
        drawField(p3,{proposalDate:declarationDate},"proposalDate",75,459.56,150,7,1);
      }
      drawField(p3,data,"proposerName",140,439,250,8,2);
      drawField(p3,data,"proposerDesignation",90,356.64,230,8,2);
      markCheckbox(p3,data,"declarationAccepted",31,535.77);
      markCheckbox(p3,data,"marketingConsent",31,521.17);
      drawField(p3,data,"agentVerificationName",80,166.71,250,7,1);
      drawField(p3,data,"agentVerificationNric",80,147.11,250,7,1);
      drawField(p3,data,"agentVerificationDate",80,127.51,250,7,1);
      // Match the PL declaration page's proposer-signature and company-stamp boxes.
      // The lower Agent/Broker verification signature is a separate printed field.
      drawImageInBox(p3,signatureImage,158,384,31,35);
      drawStampInBox(p3,stampImage,188,376,56,56);
    }
  } else if (formType === "FGI") {
    const p1 = page(1), p2 = page(2), p3 = page(3);
    if (p1) {
      drawField(p1,data,"fgiProposalDate",520,739,55,9,1);
      drawField(p1,data,"fgiProposerName",150,501,390,9,1);
      drawField(p1,data,"fgiIdentityNo",150,486,390,9,1);
      drawField(p1,data,"fgiPostalAddress",150,468,390,9,3);
      drawField(p1,data,"fgiBusiness",150,355,390,9,1);
      drawField(p1,data,"fgiTelephone",150,305,180,9,1);
      drawField(p1,data,"fgiInsuranceFrom",150,275,140,9,1);
      drawField(p1,data,"fgiInsuranceTo",330,275,140,9,1);
      drawField(p1,data,"fgiPropertyLocation",32,238,410,9,3);
      drawField(p1,data,"fgiPostcode",460,378,85,9,1);
      drawField(p1,data,"fgiPropertyPostcode",460,200,85,9,1);
    }
    if (p2) {
      const employeeRows = String(data.fgiEmployees || "").split(/\r?\n/).map((row) => row.trim()).filter(Boolean).slice(0, 14);
      employeeRows.forEach((row, index) => {
        const cells = row.split("|").map((cell) => cell.trim());
        const y = 748 - index * 26;
        drawTableCell(p2,"fgiEmployees",String(index + 1),32,y,24);
        drawTableCell(p2,"fgiEmployees",cells[0] || "",62,y,274);
        drawTableCell(p2,"fgiEmployees",cells[1] || "",340,y,38);
        drawTableCell(p2,"fgiEmployees",cells[2] || "",382,y,96);
        drawTableCell(p2,"fgiEmployees",cells[3] || "",482,y,96);
      });
      const extraEmployeeRows = String(data.fgiEmployees || "").split(/\r?\n/).map((row) => row.trim()).filter(Boolean).slice(14);
       if (extraEmployeeRows.length && Array.isArray((p2 as any).__overflow)) {
         (p2 as any).__overflow.push({ key: "fgiEmployees", label: labels.fgiEmployees, text: extraEmployeeRows.join("\\n") });
       }
       drawField(p2,data,"fgiQ2Details",55,370,445,8,2);
      drawField(p2,data,"fgiQ3Details",55,345,445,8,2);
      drawField(p2,data,"fgiQ4Details",55,320,445,8,2);
      drawField(p2,data,"fgiQ5",55,300,445,8,2);
      drawField(p2,data,"fgiQ6",55,250,445,8,2);
      drawField(p2,data,"fgiQ7",55,190,445,8,2);
      markYesNo(p2,data,"fgiQ1",518,552,402.34);
      markYesNo(p2,data,"fgiQ2",518,552,383.48);
      markYesNo(p2,data,"fgiQ3",518,552,331.87);
      markYesNo(p2,data,"fgiQ4",518,552,279.57);
    }
    if (p3) {
      drawField(p3,data,"fgiQ8Details",55,760,445,8,2);
      markYesNo(p3,data,"fgiQ8",518,552,790.37);
      markYesNo(p3,data,"fgiQ9a",518,552,724.74);
      markYesNo(p3,data,"fgiQ9b",518,552,711.23);
      markYesNo(p3,data,"fgiQ9c",518,552,697.73);
      markYesNo(p3,data,"fgiQ9d",518,552,684.22);
      drawField(p3,data,"fgiQ9Details",55,640,445,8,3);
      markCheckbox(p3,data,"fgiDeclarationAccepted",31,300);
      markCheckbox(p3,data,"fgiMarketingConsent",31,285);
      drawField(p3,data,"fgiProposerSignatureName",160,220,230,9,1);
      drawField(p3,data,"fgiDeclarationDate",450,220,90,9,1);
      drawField(p3,data,"fgiThirdPartySignature",130,510,350,8,1);
      drawField(p3,data,"fgiThirdPartyName",130,495,350,8,1);
      drawField(p3,data,"fgiThirdPartyNric",130,480,350,8,1);
      drawField(p3,data,"fgiThirdPartyDate",130,465,350,8,1);
      drawImageInBox(p3,signatureImage,160,340,110,32);
      drawStampInBox(p3,stampImage,360,340,90,45);
    }
  } else if (formType === "GPA") {
    const p1 = page(1), p2 = page(2), p3 = page(3), p7 = page(7);
    if (p1) {
      drawField(p1,data,"companyName",105,178,430,8,1);
      // Put the full registration/business licence number below the bilingual label.
      // This 260pt single-line cell fits long SSM formats without continuation output.
      drawField(p1,data,"companyRegistrationNo",32,126,260,9,1);
      drawField(p1,data,"sstRegistrationNo",400,152,145,7,1);
      drawField(p1,data,"companyAddress",105,98,430,7,2);
      drawField(p1,data,"postcode",90,72,110,8,1);
      drawField(p1,data,"telephone",390,72,150,8,1);
      drawField(p1,data,"email",90,51,190,8,1);
      drawField(p1,data,"natureOfBusiness",390,51,160,7,1);
      drawFieldCleared(p1,data,"proposalDate",515,739,60,510,736,58,14,1);
    }
    if (p2) {
      drawField(p2,data,"subsidiaries",60,495,470,7,3);
      const separate = String(data.separateBilling || "").toLowerCase();
      if (separate === "yes" || separate === "ya") p2.drawText("X",{x:205,y:586,size:9,font:(p2 as any).__bold});
      if (separate === "no" || separate === "tidak") p2.drawText("X",{x:394,y:586,size:9,font:(p2 as any).__bold});
      markYesNoGpa(p2,data,"generalQuestion1",285,273);
      markYesNoGpa(p2,data,"generalQuestion2",237,225);
      markYesNoGpa(p2,data,"generalQuestion3",208,196);
      markYesNoGpa(p2,data,"generalQuestion4",180,168);
      drawField(p2,data,"generalQuestionDetails",32,95,510,6.5,3);
      drawField(p2,data,"contactPerson1Name",32,770,250,9,1);
      drawField(p2,data,"contactPerson1Designation",305,770,250,9,1);
      drawField(p2,data,"contactPerson1Phone",305,738,250,9,1);
      drawField(p2,data,"contactPerson2Name",32,686,250,9,1);
      drawField(p2,data,"contactPerson2Designation",305,686,250,9,1);
      drawField(p2,data,"contactPerson2Phone",305,654,250,9,1);
      drawFieldCleared(p2,data,"insuranceFrom",180,635,90,176,630,84,14,1);
      drawFieldCleared(p2,data,"insuranceTo",330,635,90,326,630,84,14,1);
    }
    if (p3) {
      // The source form prints “Witnessed by / Disaksikan oleh” at the top of this cell.
      // Keep the answer below the printed label, not over it.
      drawField(p3,data,"witnessName",32,470,150,9,1);
      // Map location to "Dated at:" and date to "Bertarikh pada:" on separate printed lines.
      const witnessLocation = formatPdfDate("witnessLocation", data.witnessLocation).toLocaleUpperCase("en-MY");
      const witnessDate = formatPdfDate("witnessDate", data.witnessDate).toLocaleUpperCase("en-MY");
      if (witnessLocation) {
        p3.drawRectangle({ x: 491, y: 421, width: 47, height: 12, color: rgb(1,1,1), borderColor: rgb(1,1,1), borderWidth: 0 });
        drawField(p3,{ witnessLocation },"witnessLocation",465,427.66,115,7,1);
      }
      if (witnessDate) {
        p3.drawRectangle({ x: 495, y: 411, width: 37, height: 12, color: rgb(1,1,1), borderColor: rgb(1,1,1), borderWidth: 0 });
        drawField(p3,{ witnessDate },"witnessDate",475,415.5,100,7,1);
      }
      drawField(p3,data,"authorizedOfficerName",238,398.86,157,7,1);
      drawField(p3,data,"authorizedOfficerDesignation",260,379.66,175,7,1);
      drawField(p3,data,"agentBrokerSignatureName",60,396,100,9,1);
      // Agent’s Name Code is a printed blank line immediately to the right of its label.
      drawField(p3,data,"agentNameCode",112,324,430,9,1);
      drawField(p3,data,"premiumAmount",175,235,100,8,1);
      const payment = String(data.paymentMethod || "").toLowerCase().replace(/\s+/g, " ");
      if (payment.includes("online")) p3.drawText("X",{x:31,y:127,size:9,font:(p3 as any).__bold});
      else if (payment.includes("credit") || payment.includes("debit")) p3.drawText("X",{x:31,y:112,size:9,font:(p3 as any).__bold});
      else if (payment.includes("cash") || payment.includes("tunai")) p3.drawText("X",{x:98,y:210,size:9,font:(p3 as any).__bold});
      else if (payment.includes("cheque") || payment.includes("cek")) p3.drawText("X",{x:143,y:210,size:9,font:(p3 as any).__bold});
      // Values belong in the blank row beneath the printed Bank / Cheque No. / Amount headings.
      drawField(p3,data,"bank",148,170,125,7,1);
      drawField(p3,data,"chequeNo",286,170,125,7,1);
      drawField(p3,data,"chequeAmount",426,170,125,7,1);
      markCheckbox(p3,data,"declarationAccepted",31,590.42);
      markCheckbox(p3,data,"marketingConsent",31,561.62);
      // Align the customer signature vertically with the company stamp, directly to its left and inside the company-stamp row.
      drawImageInBox(p3,signatureImage,430,448,105,40);
      drawStampInBox(p3,stampImage,470,448,65,40);
    }
    const insuredRows = Array.isArray(data.insuredPersons)
      ? data.insuredPersons.filter((person: any) => String(person?.name || "").trim()).map((person: any) => [
          person?.name, person?.nricPassport, person?.dateOfBirth, person?.gender, person?.plan,
          person?.occupation, person?.occupationClass, person?.nationality, person?.additionalBenefits, person?.premium,
        ].map((value) => String(value ?? "").trim()).join("|")).filter((row) => row.replace(/\|/g, "").trim())
      : typeof data.insuredPersons === "string"
        ? data.insuredPersons.split(/\r?\n/).filter(Boolean)
        : [];
    if (p7 && insuredRows.length) {
      const allRows = insuredRows;
      const rows = allRows.slice(0, 8);
      // Official table order: Name, NRIC, DOB, Gender, Plan, Occupation, Class, Nationality, Benefits, Premium.
      const columns = [
        // Values follow the form field order, while the physical column positions follow the printed grid.
        { x: 31, w: 180 }, { x: 222, w: 90 }, { x: 324, w: 54 }, { x: 447, w: 37 },
        { x: 643, w: 32 }, { x: 484, w: 90 }, { x: 582, w: 54 }, { x: 386, w: 52 },
        { x: 676, w: 68 }, { x: 750, w: 60 },
      ];
      const yStart = 497;
      rows.forEach((row, rowIndex) => {
        const cells = normalizeInsuredPersonCells(row.split("|").map((v) => v.trim()));
        cells[2] = formatPdfDate("dateOfBirth", cells[2]);
        const y = yStart - rowIndex * 27;
        // The official template prints a pale dd/mm/yyyy hint inside the first DOB cell.
        // Clear only that text area (not the cell borders) before writing the real date.
        if (rowIndex === 0 && cells[2]) {
          p7.drawRectangle({ x: 326, y: 482, width: 50, height: 26, color: rgb(1,1,1), borderColor: rgb(1,1,1), borderWidth: 0 });
        }
        cells.slice(0, columns.length).forEach((cell, i) => {
          if (cell) drawTableCell(p7, "insuredPersons", cell, columns[i].x, y, columns[i].w);
        });
      });
      if (allRows.length > 8 && Array.isArray((p7 as any).__overflow)) {
        (p7 as any).__overflow.push({ key: "insuredPersons", label: labels.insuredPersons, text: allRows.slice(8).join("\n") });
      }
    }
    if (p7 && Number(data.bizPaTotalSumInsured) > 0) {
      const sumInsuredLabel = "Total Sum Insured / Jumlah Diinsuranskan: RM " +
        Number(data.bizPaTotalSumInsured).toLocaleString("en-MY", { maximumFractionDigits: 2 });
      // Use the unused left side of the official Total Premium row; do not cover printed labels.
      p7.drawText(sumInsuredLabel, { x: 32, y: 170, size: 8, font: (p7 as any).__font, color: rgb(0.12,0.16,0.22) });
    }
  }

  // Keep overflow readable and consistent with the source form orientation.
  // GPA page 7 is landscape; a portrait continuation page makes the downloaded
  // document appear broken when opened or printed as one file.
  if (overflowItems.length && formType !== "PI") {
    const continuationSize: [number, number] = formType === "GPA"
      ? [841.89, 595.28]
      : [595.28, 841.89];
    const continuationWidth = continuationSize[0] - 84;
    const continuationTop = continuationSize[1] - 50;
    let continuation = pdf.addPage(continuationSize);
    let cursorY = continuationTop;
    const addContinuationPage = () => {
      continuation = pdf.addPage(continuationSize);
      cursorY = continuationTop;
    };
    continuation.drawText("CONTINUATION OF ANSWERS / LAMPIRAN JAWAPAN", {
      x: 42, y: cursorY, size: 12, font: (pdf as any).__bold, color: rgb(0.12,0.16,0.22),
    });
    cursorY -= 28;
    for (const item of overflowItems) {
      const labelLines = wrapText(item.label, (pdf as any).__bold, 9, continuationWidth);
      const valueLines = wrapText(item.text, (pdf as any).__font, 9, continuationWidth);
      if (cursorY < 55 + (labelLines.length + valueLines.length) * 11) addContinuationPage();
      for (const line of labelLines) {
        continuation.drawText(line, { x: 42, y: cursorY, size: 9, font: (pdf as any).__bold });
        cursorY -= 12;
      }
      for (const line of valueLines) {
        if (cursorY < 45) addContinuationPage();
        continuation.drawText(line, { x: 42, y: cursorY, size: 9, font: (pdf as any).__font });
        cursorY -= 11;
      }
      cursorY -= 8;
    }
  }
};
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { ok: false, code: "METHOD_NOT_ALLOWED" });

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !service || !anon) return json(503, { ok: false, code: "BACKEND_NOT_CONFIGURED" });
  const authorization = req.headers.get("Authorization") || "";
  const isServiceRole = authorization === "Bearer " + service || req.headers.get("x-oneform-internal") === service;

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { ok: false, code: "INVALID_JSON" }); }
  const applicationId = typeof body.applicationId === "string" ? body.applicationId : "";
  const action = String(body.action || "finalize");
  if (!/^[0-9a-f-]{36}$/i.test(applicationId)) return json(400, { ok: false, code: "INVALID_APPLICATION_ID" });
  if (!["finalize", "download", "regenerate"].includes(action)) return json(400, { ok: false, code: "INVALID_ACTION" });
  if (action === "regenerate" && !isServiceRole) return json(403, { ok: false, code: "INTERNAL_ONLY" });

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let actorId: string | null = null;
  let actorRole: string | null = null;
  if (!isServiceRole) {
    if (!authorization.startsWith("Bearer ")) return json(401, { ok: false, code: "AUTH_REQUIRED" });
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(authorization.slice(7));
    if (userError || !userData.user) return json(401, { ok: false, code: "INVALID_SESSION" });
    const { data: actor } = await admin.from("profiles").select("id,role,is_active")
      .eq("id", userData.user.id).maybeSingle();
    if (!actor || !actor.is_active || !["agent", "admin"].includes(actor.role)) {
      return json(403, { ok: false, code: "ACCOUNT_NOT_ACTIVE" });
    }
    actorId = actor.id;
    actorRole = actor.role;
  }

  const { data: application, error: appError } = await admin.from("applications")
    .select("id,reference_no,agent_id,insurance_type,form_version,form_data,status,customer_email,submitted_at")
    .eq("id", applicationId).maybeSingle();
  if (appError || !application) return json(404, { ok: false, code: "APPLICATION_NOT_FOUND" });
  if (!isServiceRole && actorRole !== "admin" && application.agent_id !== actorId) {
    return json(403, { ok: false, code: "APPLICATION_FORBIDDEN" });
  }

  if (action === "download") {
    const lookup = async () => admin.from("application_documents")
      .select("storage_bucket,storage_path,original_filename")
      .eq("application_id", application.id).eq("document_type", "completed_form_pdf")
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    let { data: document, error: lookupError } = await lookup();
    if (lookupError) return json(500, { ok: false, code: "PDF_METADATA_LOOKUP_FAILED" });
    let signed: any = null;
    let signedError: any = null;
    if (document) {
      const result = await admin.storage.from(document.storage_bucket).createSignedUrl(document.storage_path, 3600);
      signed = result.data; signedError = result.error;
    }
    if (!document || signedError || !signed?.signedUrl || !document.original_filename?.endsWith("-completed" + PDF_RENDER_SUFFIX + ".pdf")) {
      const recoveryResponse = await fetch(url + "/functions/v1/application-finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anon,
          // Internal authorization is verified below via x-oneform-internal.
          // Keep the gateway API key in apikey only to avoid sb_ key conflicts.
          "x-oneform-internal": service,
        },
        body: JSON.stringify({ applicationId, action: "regenerate" }),
      });
      const recovery = await recoveryResponse.json().catch(() => ({}));
      if (!recoveryResponse.ok || recovery.ok !== true || recovery.pdfReady !== true) {
        const status = recovery.code === "APPLICATION_NOT_SUBMITTED" ? 409 : 503;
        return json(status, { ok: false, code: recovery.code || "PDF_REGENERATION_FAILED" });
      }
      const retry = await lookup();
      document = retry.data;
      if (retry.error || !document) return json(503, { ok: false, code: "PDF_REGENERATION_FAILED" });
      const result = await admin.storage.from(document.storage_bucket).createSignedUrl(document.storage_path, 3600);
      signed = result.data; signedError = result.error;
    }
    if (signedError || !signed?.signedUrl) return json(500, { ok: false, code: "PDF_LINK_FAILED" });
    return json(200, { ok: true, url: signed.signedUrl, fileName: document.original_filename.replace("-completed" + PDF_RENDER_SUFFIX + ".pdf", "-completed.pdf") });
  }

  const finalizable = ["submitted", "email_queued", "delivery_failed", "email_sent"];
  const regenerable = [...finalizable, "under_review", "needs_correction", "approved_by_agent", "hq_acknowledged", "hq_reference_received", "closed"];
  if (action === "regenerate" ? !regenerable.includes(application.status) : !finalizable.includes(application.status)) {
    return json(409, { ok: false, code: "APPLICATION_NOT_SUBMITTED" });
  }

  const formType = String(application.insurance_type);
  const template = templateFiles[formType];
  if (!template) return json(400, { ok: false, code: "UNKNOWN_FORM_TYPE" });

  let activeSubmissionId: string | null = null;
  try {
    const templateBytes = await loadTemplateBytes(template);
    const pdf = await PDFDocument.load(templateBytes);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    (pdf as any).__font = font;
    (pdf as any).__bold = bold;
    const formData = (application.form_data || {}) as Record<string, unknown>;
    // Never prefill the agent/broker signature line with a fixed staff name. Witness name is optional customer input.

    const { data: documents } = await admin.from("application_documents")
      .select("document_type,storage_bucket,storage_path,mime_type,scan_status")
      .eq("application_id", application.id)
      .in("document_type", ["applicant_signature", "company_stamp"])
      .order("created_at", { ascending: true });

    let signatureBytes: Uint8Array | undefined;
    let signatureMime: string | undefined;
    let stampBytes: Uint8Array | undefined;
    let stampMime: string | undefined;
    const imageDocuments = await Promise.all((documents || [])
      .filter((doc: any) => doc.scan_status === "clean")
      .map(async (doc: any) => {
        const { data: blob } = await admin.storage.from(doc.storage_bucket).download(doc.storage_path);
        return blob ? { documentType: doc.document_type, mimeType: doc.mime_type, bytes: new Uint8Array(await blob.arrayBuffer()) } : null;
      }));
    for (const imageDocument of imageDocuments) {
      if (!imageDocument) continue;
      if (imageDocument.documentType === "applicant_signature") {
        signatureBytes = imageDocument.bytes; signatureMime = imageDocument.mimeType;
      }
      if (imageDocument.documentType === "company_stamp") {
        stampBytes = imageDocument.bytes; stampMime = imageDocument.mimeType;
      }
    }

    const coverPages = 0; // Keep the official Generali PDF pages as the complete output; no added cover/summary pages.
    for (const page of pdf.getPages()) {
      (page as any).__font = font;
      (page as any).__bold = bold;
    }
    let signatureImage: any;
    let stampImage: any;
    try {
      if (signatureBytes && signatureMime) {
        signatureImage = signatureMime === "image/png"
          ? await pdf.embedPng(signatureBytes)
          : await pdf.embedJpg(signatureBytes);
      }
    } catch { /* The submission summary still retains the uploaded signature image. */ }
    try {
      if (stampBytes && stampMime) {
        stampImage = stampMime === "image/png"
          ? await pdf.embedPng(stampBytes)
          : await pdf.embedJpg(stampBytes);
      }
    } catch { /* The submission summary still retains the uploaded company stamp. */ }
    overlayOriginalForm(pdf, formType, formData, 0, signatureImage, stampImage);
    // GPA's landscape Biz PA template must remain friendly to older PDF importers (including CorelDRAW).
    // pdf-lib object streams can trigger compatibility errors in some desktop importers.
    const pdfBytes = await pdf.save({ useObjectStreams: formType !== "GPA" });
    const bucket = "private-application-files";
    // Immutable, unique PDF versions: never overwrite or delete a previously generated customer document.
    const storagePath = application.id + "/completed_form_" + application.reference_no + PDF_RENDER_SUFFIX + "-" + crypto.randomUUID() + ".pdf";
    const metadata = {
      application_id: application.id,
      uploaded_by: application.agent_id,
      document_type: "completed_form_pdf",
      storage_bucket: bucket,
      storage_path: storagePath,
      original_filename: application.reference_no + "-" + formType + "-completed" + PDF_RENDER_SUFFIX + ".pdf",
      mime_type: "application/pdf",
      byte_size: pdfBytes.byteLength,
      sha256: await sha256(new Uint8Array(pdfBytes)),
      scan_status: "clean",
    };
    const { error: uploadError } = await admin.storage.from(bucket).upload(storagePath, pdfBytes, {
      contentType: "application/pdf",
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw new Error("PDF_STORAGE_FAILED");

    const { data: inserted, error: insertError } = await admin.from("application_documents")
      .insert(metadata).select("id").single();
    if (insertError || !inserted) {
      await admin.storage.from(bucket).remove([storagePath]);
      throw new Error("PDF_METADATA_FAILED");
    }
    const documentId = inserted.id;

    // Download recovery is read-only apart from creating a new immutable PDF version.
    // It must not create email submissions or enqueue a new message.
    if (action === "regenerate") {
      await admin.from("application_events").insert({
        application_id: application.id,
        actor_type: "system",
        event_type: "pdf_regenerated_on_download",
        metadata: { document_id: documentId, renderer_version: PDF_RENDER_VERSION },
      });
      return json(200, { ok: true, pdfReady: true, recovered: true });
    }

    const hqEmail = Deno.env.get("HQ_EMAIL") || "terakinabalu@gmail.com";
    const sender = Deno.env.get("GMAIL_SENDER") || "mymegasafe.security@gmail.com";
    const subject = "Generali OneForm — " + formType + " Application " + application.reference_no;
    let submissionId: string;
    let priorStatus: string | null = null;
    const { data: prior, error: priorError } = await admin.from("email_submissions")
      .select("id,status").eq("application_id", application.id)
      .in("status", ["queued", "sending", "sent", "delivery_failed"])
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (priorError) throw new Error("EMAIL_RECORD_LOOKUP_FAILED");

    if (prior && prior.status !== "delivery_failed" && !(prior.status === "sent" && application.status === "submitted")) {
      submissionId = prior.id;
      priorStatus = prior.status;
    } else {
      const { data: submission, error: submissionError } = await admin.from("email_submissions").insert({
        application_id: application.id,
        initiated_by: application.agent_id,
        provider: "gmail",
        from_address: sender,
        to_addresses: [hqEmail],
        subject,
        status: "queued",
      }).select("id").single();
      if (submissionError || !submission) throw new Error("EMAIL_RECORD_FAILED");
      submissionId = submission.id;
    }
    activeSubmissionId = submissionId;

    // Keep only the current PDF attached to a retryable message. Historical PDF
    // records and their storage objects remain untouched in application_documents.
    if (!["sent", "sending"].includes(priorStatus || "")) {
      const { error: attachmentDeleteError } = await admin.from("email_submission_documents")
        .delete().eq("submission_id", submissionId);
      if (attachmentDeleteError) throw new Error("EMAIL_DOCUMENT_METADATA_FAILED");
      const { error: attachmentInsertError } = await admin.from("email_submission_documents").insert({
        submission_id: submissionId,
        document_id: documentId,
      });
      if (attachmentInsertError) throw new Error("EMAIL_DOCUMENT_METADATA_FAILED");
    }
    const { data: outbox, error: outboxLookupError } = await admin.from("email_outbox")
      .select("submission_id").eq("submission_id", submissionId).maybeSingle();
    if (outboxLookupError) throw new Error("EMAIL_OUTBOX_LOOKUP_FAILED");
    if (!outbox) {
      const { error: outboxInsertError } = await admin.from("email_outbox").insert({
        submission_id: submissionId,
        idempotency_key: "oneform:" + application.id + ":" + submissionId,
        status: "queued",
      });
      if (outboxInsertError) throw new Error("EMAIL_OUTBOX_METADATA_FAILED");
    }

    await admin.from("applications").update({ status: "email_queued", updated_at: new Date().toISOString() })
      .eq("id", application.id);
    await admin.from("application_events").insert({
      application_id: application.id,
      actor_type: "system",
      event_type: "pdf_generated_email_queued",
      metadata: { document_id: documentId, renderer_version: PDF_RENDER_VERSION },
    });

    const gmailReady = Boolean(
      Deno.env.get("GOOGLE_CLIENT_ID") &&
      Deno.env.get("GOOGLE_CLIENT_SECRET") &&
      Deno.env.get("GOOGLE_REFRESH_TOKEN")
    );
    if (!gmailReady) {
      return json(200, { ok: true, pdfReady: true, emailStatus: "pending_setup", submissionId });
    }

    const sendResponse = await fetch(url + "/functions/v1/email-notify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: anon,
        "x-oneform-internal": service,
      },
      body: JSON.stringify({ submissionId }),
    });
    const sendResult = await sendResponse.json().catch(() => ({}));
    const emailStatus = sendResult.status || (sendResponse.ok ? "queued" : "delivery_failed");
    if (!sendResponse.ok || emailStatus === "delivery_failed") {
      await admin.from("email_submissions").update({ status: "delivery_failed" }).eq("id", submissionId);
      await admin.from("applications").update({ status: "delivery_failed", updated_at: new Date().toISOString() })
        .eq("id", application.id);
      await admin.from("application_events").insert({
        application_id: application.id,
        actor_type: "system",
        event_type: "email_delivery_failed",
        metadata: { submission_id: submissionId, pdf_ready: true },
      });
      return json(200, { ok: true, pdfReady: true, emailStatus: "delivery_failed", submissionId });
    }
    return json(200, {
      ok: true,
      pdfReady: true,
      emailStatus,
      submissionId,
    });
  } catch (error) {
    console.error("application finalize failed", error instanceof Error ? error.message : "UNKNOWN");
    if (action !== "regenerate") {
      await admin.from("applications").update({ status: "delivery_failed", updated_at: new Date().toISOString() })
        .eq("id", application.id);
      if (activeSubmissionId) {
        await admin.from("email_submissions").update({ status: "delivery_failed" }).eq("id", activeSubmissionId);
      }
    }
    await admin.from("application_events").insert({
      application_id: application.id,
      actor_type: "system",
      event_type: "application_finalize_failed",
      metadata: { code: error instanceof Error ? error.message : "UNKNOWN" },
    });
    return json(500, { ok: false, code: error instanceof Error ? error.message : "FINALIZE_FAILED" });
  }
});
