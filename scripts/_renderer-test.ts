import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'node:fs';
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

const PDF_RENDER_VERSION = "40";
const PDF_RENDER_SUFFIX = "-render" + PDF_RENDER_VERSION;

const templateFiles: Record<string, string> = {
  PI: "PI-Security-Guards-02-2025.pdf",
  PL: "Public-Liability-02-2025.pdf",
  GPA: "Biz-PA-Proposal-12-2025.pdf",
  FGI: "Fidelity Guarantee Insurance.pdf",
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
      drawImageInBox(p3,signatureImage,315,520,105,40);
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

const values: Record<string, unknown> = Object.fromEntries(Object.keys(labels).map((key) => [key, 'TEST ' + key]));
for (const key of ['kdnLicensed','ppkkmMember','firearmsEquipped','trainingProvided','backgroundCheck','drugTesting','sopReviewed','codeOfEthics','ppkkmAgreement','outsourcing','disciplinaryProceedings','notifiedCircumstances','priorInsurance','priorDeclinedInsurance','priorSpecialTerms','priorCancelledRenewal','gstRegistrant','premisesGoodRepair','currentlyInsured','declinedInsurance','specialTerms','cancelledRenewal','separateBilling','generalQuestion1','generalQuestion2','generalQuestion3','generalQuestion4','declarationAccepted','marketingConsent']) values[key]='yes';
values.headOfficeAddress='A10-2, 2ND FLOOR, BLOCK A, GRAND PLAZA, BANDAR PUTATAN, 88200 PUTATAN, SABAH';
values.kdnLicenseNo='01260019';
values.kdnLicenseExpiry='2027-12-31';
values.businessRegistrationNo='200301029068 (631488-P)';
values.turnoverLastYear='1250000'; values.turnoverCurrentYear='1400000'; values.turnoverNextYear='1550000';
values.backgroundCheckDetails='Police record checks, identity verification, criminal background screening, previous-employer reference checks, address verification and identity document validation are completed before every security guard is assigned to a client location.';
values.activityBreakdown=['100%','0%','0%','0%','0%','0%','0%','0%','0%','0%'].join(String.fromCharCode(10));
values.insuranceFrom='2026-12-14';
values.insuranceTo='2027-12-13';
values.proposalDate='2026-11-30';
values.gstRegistrationNo='1234567890';
values.gstRegistrationDate='2026-01-01';
values.gstTerminationDate='2026-12-31';
values.purchasePurpose='Business Use';
values.witnessLocation='KOTA KINABALU, SABAH';
values.witnessDate='2026-11-30';
values.paymentMethod='Cheque';
values.bank='MAYBANK';
values.chequeNo='1234567890';
values.chequeAmount='1250.00';
values.indemnityOneAccident='RM 1,000,000';
values.indemnityPolicyTerm='RM 2,000,000';
values.projectTitleDetails='Security guarding services for commercial premises, including access control and patrols.';
values.insuredPersons='JOHN DOE|123456-78-9012|01/01/1990|M|1|SECURITY GUARD|CLASS 2|MALAYSIAN|B|100.00\nJANE DOE|234567-89-0123|02/02/1991|F|1|SUPERVISOR|CLASS 2|MALAYSIAN|B|100.00\nALICE DOE|345678-90-1234|03/03/1992|F|1|ADMIN|CLASS 1|MALAYSIAN|B|40.00\nBOB DOE|456789-01-2345|04/04/1993|M|1|ARMED GUARD|CLASS 3|MALAYSIAN|B|66.00\nCAROL DOE|567890-12-3456|05/05/1994|F|1|ADMIN|CLASS 1|MALAYSIAN|B|40.00';
values.bizPaTotalSumInsured='150000.00';
values.fgiProposalDate='2026-12-11';
values.fgiProposerName='TEST PROPOSER SDN BHD';
values.fgiIdentityNo='123456-12-1234';
values.fgiPostalAddress='A10-2 GRAND PLAZA, PUTATAN, SABAH';
values.fgiBusiness='SECURITY SERVICES';
values.fgiTelephone='0123456789';
values.fgiInsuranceFrom='2026-12-11';
values.fgiInsuranceTo='2027-12-10';
values.fgiPropertyLocation='HEAD OFFICE, PUTATAN, SABAH';
values.fgiPostcode='88200';
values.fgiPropertyPostcode='88200';
values.fgiEmployees='ALICE GUARD / SECURITY GUARD|5|RM 100,000|RM 500,000\nBOB SUPERVISOR / SUPERVISOR|3|RM 150,000|RM 500,000';
values.fgiOtherExtensions='EXTENSION TEST';
values.fgiQ1='yes'; values.fgiQ1Details='Q1 TEST DETAILS';
values.fgiQ2='no'; values.fgiQ2Details='Q2 TEST DETAILS';
values.fgiQ3='yes'; values.fgiQ3Details='Q3 TEST DETAILS';
values.fgiQ4='no'; values.fgiQ4Details='Q4 TEST DETAILS';
values.fgiQ5='DAILY STOCK RECONCILIATION';
values.fgiQ6='ANNUAL EXTERNAL AUDIT';
values.fgiQ7='SUPERVISOR CHECKS DAILY';
values.fgiQ8='no'; values.fgiQ8Details='NO PRIOR LOSSES';
values.fgiQ9a='no'; values.fgiQ9b='no'; values.fgiQ9c='no'; values.fgiQ9d='no'; values.fgiQ9Details='NO PRIOR INSURER RESTRICTIONS';
values.declarationAccepted=true; values.fgiMarketingConsent=false;
values.fgiProposerSignatureName='TEST PROPOSER'; values.fgiDeclarationDate='2026-12-11';
values.fgiThirdPartySignature=''; values.fgiThirdPartyName='';
values.fgiThirdPartyNric=''; values.fgiThirdPartyDate='';
async function build(type, template, out) {
 const pdf=await PDFDocument.load(new Uint8Array(fs.readFileSync(template)));
 const font=await pdf.embedFont(StandardFonts.Helvetica);
 const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 pdf.__font=font; pdf.__bold=bold;
 for(const p of pdf.getPages()){p.__font=font;p.__bold=bold;}
 overlayOriginalForm(pdf,type,values,0);
 fs.writeFileSync(out,await pdf.save());
 console.log('WROTE',out,'pages',pdf.getPageCount());
}
(async()=>{
 await build('PI','E:/GitHub/generali-oneform/templates/PI-Security-Guards-02-2025.pdf','C:/Users/User/Downloads/pdf-inspect/test-PI.pdf');
 await build('PL','E:/GitHub/generali-oneform/templates/Public-Liability-02-2025.pdf','C:/Users/User/Downloads/pdf-inspect/test-PL.pdf');
 await build('GPA','E:/GitHub/generali-oneform/templates/Biz-PA-Proposal-12-2025.pdf','C:/Users/User/Downloads/pdf-inspect/test-GPA.pdf');
  await build('FGI','E:/GitHub/generali-oneform/templates/Fidelity Guarantee Insurance.pdf','C:/Users/User/Downloads/pdf-inspect/test-FGI.pdf');
})().catch(e=>{console.error(e);process.exit(1)});
