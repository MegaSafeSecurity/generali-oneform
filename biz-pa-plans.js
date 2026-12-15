/* Generali Biz PA / BIZ PA-PR 12/25 plan and benefit data. */
(() => {
  "use strict";
  const plans = [
    { id: 1, sumInsured: 30000, death: 30000, medical: 30000, medicalSublimit: 2000, hospital: 50, dengueDeath: 1000, weeklyTTD: 100, weeklyTPD: 50 },
    { id: 2, sumInsured: 50000, death: 50000, medical: 50000, medicalSublimit: 2000, hospital: 75, dengueDeath: 1000, weeklyTTD: 125, weeklyTPD: 62.5 },
    { id: 3, sumInsured: 100000, death: 100000, medical: 100000, medicalSublimit: 2000, hospital: 100, dengueDeath: 1000, weeklyTTD: 150, weeklyTPD: 75 },
    { id: 4, death: 200000, medical: 5000, hospital: 125, dengueDeath: 20000, weeklyTTD: 200, weeklyTPD: 100 },
    { id: 5, death: 300000, medical: 6000, hospital: 150, dengueDeath: 30000, weeklyTTD: 250, weeklyTPD: 125 },
    { id: 6, death: 400000, medical: 8000, hospital: 175, dengueDeath: 40000, weeklyTTD: 300, weeklyTPD: 150 },
    { id: 7, death: 500000, medical: 10000, hospital: 200, dengueDeath: 50000, weeklyTTD: 500, weeklyTPD: 250 },
  ];
  const benefits = [
    { label: "Accidental Death / Permanent Disablement", amount: "RM 30,000" },
    { label: "Accidental Medical Expenses", amount: "RM 30,000" },
    { label: "Additional Indemnity for Public Conveyance", amount: "RM 30,000" },
    { label: "Accidental Medical Expenses (Sub-limit)", amount: "RM 2,000" },
    { label: "Alternative Medicine (Subject to Accidental Medical Expenses limit)", amount: "RM 50 per visit (Up to RM 500 per accident)" },
    { label: "Ambulance Fees", amount: "RM 500" },
    { label: "Bereavement Allowance", amount: "RM 1,000" },
    { label: "Burns (Second or Third degree)", amount: "RM 3,000" },
    { label: "Daily Hospital Income (per day up to max. 90 days)", amount: "RM 50" },
    { label: "Death Due to Dengue", amount: "RM 1,000" },
    { label: "Dengue Recuperation", amount: "RM 1,000" },
    { label: "Fractured Bones (up to max.)", amount: "RM 5,000" },
    { label: "Medical Report Fees", amount: "RM 100" },
    { label: "Purchase of Prosthesis / Wheelchair", amount: "RM 1,000" },
    { label: "Recruitment Costs", amount: "RM 5,000" },
    { label: "Repatriation Expenses", amount: "RM 5,000" },
    { label: "Snatch Theft Compensation", amount: "RM 250" },
    { label: "Trauma Counselling Compensation (per session up to max. RM3,000 per Policy)", amount: "RM 500" },
  ];
  const rates = {
    personalAccident: { class12: [26, 45, 88, 175, 263, 351, 439], class3: [48, 80, 160, 321, 483, null, null] },
    additionalWithoutWeekly: { class12: [14, 19, 25, 30, 34, 44, 53], class3: [18, 23, 30, 35, 40, null, null] },
    additionalWithWeekly: { class12: [35, 45, 57, 72, 87, 107, 159], class3: [39, 49, 62, 77, 93, null, null] },
  };
  const money = (value) => "RM " + Number(value || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sumInsuredForMembers = (count, plan) => {
    const selected = plans.find((item) => item.id === Number(plan));
    const members = Math.max(0, Number(count) || 0);
    return selected?.sumInsured ? members * selected.sumInsured : 0;
  };
  const estimate = ({ plan, class12Count, class3Count, weekly, cashless }) => {
    const index = Number(plan) - 1, n12 = Number(class12Count), n3 = Number(class3Count);
    if (!Number.isInteger(index) || index < 0 || index > 6) return { ok: false, reason: "Sila pilih Plan 1 hingga Plan 7." };
    if (!Number.isInteger(n12) || !Number.isInteger(n3) || n12 < 0 || n3 < 0 || n12 + n3 < 5) {
      return { ok: false, reason: "Masukkan bilangan pekerja bagi kedua-dua kelas. Minimum keseluruhan ialah 5 orang." };
    }
    const add = weekly ? rates.additionalWithWeekly : rates.additionalWithoutWeekly;
    const pa12 = rates.personalAccident.class12[index], pa3 = rates.personalAccident.class3[index];
    const add12 = add.class12[index], add3 = add.class3[index];
    if (n3 > 0 && [pa3, add3].some((v) => v === null)) {
      return { ok: false, reason: "Plan " + plan + " tidak tersedia untuk Class 3. Pilih Plan 1 hingga Plan 5." };
    }
    const class12PerMember = pa12 + add12, class3PerMember = n3 ? pa3 + add3 : 0;
    const cashlessFee = cashless ? Math.min((n12 + n3) * 10, 2000) : 0;
    const subtotal = n12 * class12PerMember + n3 * class3PerMember + cashlessFee;
    const serviceTax = subtotal * 0.08, stampDuty = 10;
    return { ok: true, plan: Number(plan), class12Count: n12, class3Count: n3, totalMembers: n12 + n3,
      weekly: Boolean(weekly), cashless: Boolean(cashless), class12PerMember, class3PerMember,
      cashlessFee, subtotal, serviceTax, stampDuty, total: subtotal + serviceTax + stampDuty };
  };
  window.GENERALI_BIZ_PA = { plans, benefits, rates, estimate, money, sumInsuredForMembers };
  if (typeof module !== "undefined" && module.exports) module.exports = window.GENERALI_BIZ_PA;
})();
