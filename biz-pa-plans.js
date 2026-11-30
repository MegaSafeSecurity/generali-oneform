/* Generali Biz PA brochure 012026 — customer plan selection and premium estimate.
   Rates are per insured member, in RM, transcribed from brochure pages 6–7.
   This is an indicative estimate only; insurer underwriting and final quotation prevail. */
(() => {
  "use strict";
  const plans = [
    { id: 1, death: 30000, medical: 2000, hospital: 50, dengueDeath: 3000, weeklyTTD: 100, weeklyTPD: 50 },
    { id: 2, death: 50000, medical: 3000, hospital: 75, dengueDeath: 5000, weeklyTTD: 125, weeklyTPD: 62.5 },
    { id: 3, death: 100000, medical: 4000, hospital: 100, dengueDeath: 10000, weeklyTTD: 150, weeklyTPD: 75 },
    { id: 4, death: 200000, medical: 5000, hospital: 125, dengueDeath: 20000, weeklyTTD: 200, weeklyTPD: 100 },
    { id: 5, death: 300000, medical: 6000, hospital: 150, dengueDeath: 30000, weeklyTTD: 250, weeklyTPD: 125 },
    { id: 6, death: 400000, medical: 8000, hospital: 175, dengueDeath: 40000, weeklyTTD: 300, weeklyTPD: 150 },
    { id: 7, death: 500000, medical: 10000, hospital: 200, dengueDeath: 50000, weeklyTTD: 500, weeklyTPD: 250 },
  ];
  const rates = {
    personalAccident: { class12: [26, 45, 88, 175, 263, 351, 439], class3: [48, 80, 160, 321, 483, null, null] },
    additionalWithoutWeekly: { class12: [14, 19, 25, 30, 34, 44, 53], class3: [18, 23, 30, 35, 40, null, null] },
    additionalWithWeekly: { class12: [35, 45, 57, 72, 87, 107, 159], class3: [39, 49, 62, 77, 93, null, null] },
  };
  const money = (value) => "RM " + Number(value || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
  window.GENERALI_BIZ_PA = { plans, rates, estimate, money };
  if (typeof module !== "undefined" && module.exports) module.exports = window.GENERALI_BIZ_PA;
})();
