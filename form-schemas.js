/* Generali OneForm — versioned form definitions for the original Generali proposal PDFs.
   Keep IDs stable: they are stored in applications.form_data and mapped by the PDF generator. */
(() => {
  const yesNo = [{ value: "Yes", label: "Ya / Yes" }, { value: "No", label: "Tidak / No" }];
  const field = (id, label, type = "text", required = false, extra = {}) => ({ id, label, type, required, ...extra });
  const group = (title, fields) => ({ title, fields });

  window.GENERALI_FORM_SCHEMAS = {
    PI: {
      title: "Professional Indemnity — Security Guards",
      version: "PI-SECURITY-GUARDS-02-2025-v2",
      template: "PI-Security-Guards-02-2025.pdf",
      sections: [
        group("Maklumat syarikat / General data", [
          field("companyName", "Nama firma / syarikat", "text", true),
          field("proposalDate", "Tarikh borang cadangan", "date"),
          field("establishedDate", "Tarikh firma ditubuhkan", "date"),
          field("businessRegistrationNo", "Nombor pendaftaran perniagaan", "text", true),
          field("headOfficeAddress", "Alamat ibu pejabat", "textarea", true),
          field("branchAddresses", "Alamat pejabat cawangan (jika ada)", "textarea"),
          field("kdnLicensed", "Adakah syarikat mempunyai lesen Kementerian Dalam Negeri (KDN)?", "select", true, { options: yesNo }),
          field("kdnLicenseNo", "Nombor lesen KDN", "text"),
          field("kdnLicenseExpiry", "Tarikh tamat lesen KDN", "date"),
          field("coverFrom", "Tempoh perlindungan — dari", "date", true),
          field("coverTo", "Tempoh perlindungan — hingga", "date", true),
          field("staffDirector", "Bilangan Pengarah / CEO / Principal Officer", "number"),
          field("staffManagers", "Bilangan Pengurus / Penyelia", "number"),
          field("staffAdmin", "Bilangan kakitangan pentadbiran / kerani", "number"),
          field("staffGuardsArmed", "Bilangan pengawal bersenjata", "number"),
          field("staffGuardsUnarmed", "Bilangan pengawal tidak bersenjata", "number"),
          field("staffOthers", "Bilangan kakitangan lain", "number")
        ]),
        group("Pengurusan, lesen dan operasi", [
          field("ppkkmMember", "Ahli PPKKM?", "select", false, { options: yesNo }),
          field("ppkkmRef", "Nombor keahlian PPKKM", "text"),
          field("managementDetails", "Nama pengarah / pengurusan dan pengalaman", "textarea"),
          field("organisationStructure", "Struktur organisasi", "textarea"),
          field("majorClients", "Senarai pelanggan utama", "textarea"),
          field("firearmsEquipped", "Adakah pengawal dibekalkan senjata api ketika bertugas?", "select", false, { options: yesNo }),
          field("firearmsDetails", "Bilangan dan jenis senjata api", "textarea"),
          field("trainingProvided", "Adakah latihan diberikan kepada pengawal?", "select", false, { options: yesNo }),
          field("trainingDetails", "Jenis latihan dan pihak yang mengendalikan", "textarea"),
          field("backgroundCheck", "Adakah pemeriksaan latar belakang dibuat sebelum pengambilan?", "select", false, { options: yesNo }),
          field("backgroundCheckDetails", "Butiran pemeriksaan latar belakang", "textarea"),
          field("drugTesting", "Adakah ujian dadah rawak dan berterusan dijalankan?", "select", false, { options: yesNo }),
          field("sopReviewed", "Adakah prosedur operasi disemak secara berkala?", "select", false, { options: yesNo }),
          field("sopReviewFrequency", "Kekerapan semakan SOP", "text"),
          field("codeOfEthics", "Adakah kod etika pengawal diwujudkan?", "select", false, { options: yesNo }),
          field("codeOfEthicsDetails", "Butiran kod etika", "textarea"),
          field("turnoverLastYear", "Hasil / pendapatan tahun kewangan lepas (RM)", "number"),
          field("turnoverCurrentYear", "Anggaran hasil tahun kewangan semasa (RM)", "number"),
          field("turnoverNextYear", "Anggaran hasil tahun kewangan berikutnya (RM)", "number"),
          field("financialYearFrom", "Tahun kewangan — dari", "date"),
          field("financialYearTo", "Tahun kewangan — hingga", "date")
        ]),
        group("Aktiviti, perlindungan dan tuntutan", [
          field("activityBreakdown", "Pecahan aktiviti dan peratus (pengawal statik, escort, transit tunai, payroll, guard dogs, CMS, vaulting dan lain-lain)", "textarea"),
          field("ppkkmAgreement", "Adakah pelanggan menandatangani kontrak standard PPKKM?", "select", false, { options: yesNo }),
          field("screeningProcess", "Proses saringan dan syarat sebelum pengambilan pengawal", "textarea"),
          field("sopCompliance", "Cara memastikan SOP dipatuhi sebelum pengambilan", "textarea"),
          field("armedGuardDocumentation", "Dokumen, lesen dan prosedur pengambilan pengawal bersenjata", "textarea"),
          field("outsourcing", "Adakah pengawal disumber luar / menggunakan pengawal syarikat lain?", "select", false, { options: yesNo }),
          field("indemnityOneClaim", "Had indemniti bagi satu tuntutan (RM)", "text"),
          field("indemnityAggregate", "Had indemniti keseluruhan sepanjang tempoh polisi (RM)", "text"),
          field("excessOneClaim", "Excess ditanggung bagi satu tuntutan (RM)", "text"),
          field("excessAggregate", "Excess bagi semua tuntutan (RM)", "text"),
          field("claimsLastFiveYears", "Tuntutan dalam tempoh lima tahun terakhir", "textarea"),
          field("priorInsurance", "Pernah memohon atau pernah dilindungi di bawah insurans indemniti profesional sebelum ini?", "select", false, { options: yesNo }),
          field("priorInsurer", "Nama insurer terdahulu", "text"),
          field("priorIndemnity", "Had indemniti terdahulu (RM)", "text"),
          field("priorExcess", "Excess terdahulu (RM)", "text"),
          field("priorExpiry", "Tarikh tamat polisi terdahulu", "date"),
          field("priorDeclinedInsurance", "Pernah ditolak untuk insurans indemniti profesional?", "select", false, { options: yesNo }),
          field("priorSpecialTerms", "Pernah dikenakan terma khas oleh insurer?", "select", false, { options: yesNo }),
          field("priorCancelledRenewal", "Pernah dibatalkan atau tidak diperbaharui oleh insurer?", "select", false, { options: yesNo }),
          field("notifiedCircumstances", "Adakah keadaan yang boleh menimbulkan tuntutan telah dimaklumkan kepada insurer?", "select", false, { options: yesNo }),
          field("notifiedCircumstancesDetails", "Butiran keadaan yang boleh menimbulkan tuntutan", "textarea"),
          field("disciplinaryProceedings", "Pernahkah pengarah / prinsipal / kakitangan dikenakan tindakan tatatertib?", "select", false, { options: yesNo }),
          field("disciplinaryDetails", "Butiran tindakan tatatertib", "textarea"),
          field("proposerName", "Nama pegawai yang diberi kuasa", "text", true),
          field("declarationAccepted", "Saya mengesahkan maklumat adalah benar dan bersetuju dengan perisytiharan borang asal.", "checkbox", true),
          field("marketingConsent", "Saya bersetuju menerima promosi dan maklumat produk (pilihan).", "checkbox")
        ])
      ]
    },
    PL: {
      title: "Public Liability Insurance",
      version: "PUBLIC-LIABILITY-02-2025-v2",
      template: "Public-Liability-02-2025.pdf",
      sections: [
        group("Maklumat pencadang", [
          field("proposerName", "Nama pencadang / syarikat", "text", true),
          field("proposalDate", "Tarikh borang cadangan", "date"),
          field("identityNo", "No. KP / No. pendaftaran syarikat", "text", true),
          field("postalAddress", "Alamat surat-menyurat", "textarea", true),
          field("postcode", "Poskod", "text"),
          field("occupation", "Pekerjaan / jenis perniagaan", "text", true),
          field("telephone", "Nombor telefon", "tel", true),
          field("insuranceFrom", "Tempoh insurans — dari", "date", true),
          field("insuranceTo", "Tempoh insurans — hingga", "date", true),
          field("gstRegistrant", "Adakah anda berdaftar GST?", "select", false, { options: yesNo }),
          field("gstRegistrationNo", "Nombor pendaftaran GST", "text"),
          field("gstRegistrationDate", "Tarikh pendaftaran GST", "date"),
          field("gstTerminationDate", "Tarikh penamatan GST (jika berkenaan)", "date"),
          field("purchasePurpose", "Insurans ini dibeli untuk", "select", false, { options: [{ value: "Personal Use", label: "Kegunaan peribadi" }, { value: "Business Use", label: "Kegunaan perniagaan" }] })
        ]),
        group("Premis dan aktiviti", [
          field("premisesDescription", "Alamat dan penerangan semua premis operasi", "textarea"),
          field("liftsCranes", "Lif penumpang, eskalator, kren atau hoist", "textarea"),
          field("vehicles", "Kenderaan mekanikal tidak berlesen", "textarea"),
          field("locomotives", "Lokomotif yang perlu dilindungi", "textarea"),
          field("premisesGoodRepair", "Adakah premis, loji dan mesin berada dalam keadaan baik?", "select", false, { options: yesNo }),
          field("activitiesAway", "Aktiviti yang dijalankan di luar premis", "textarea"),
          field("diggingDepth", "Jika kerja menggali terlibat, nyatakan kedalaman", "text"),
          field("employeesAtPremises", "Bilangan pekerja di premis", "number"),
          field("payrollAtPremises", "Anggaran gaji pekerja di premis (RM)", "number"),
          field("employeesElsewhere", "Bilangan pekerja di lokasi lain", "number"),
          field("payrollElsewhere", "Anggaran gaji pekerja di lokasi lain (RM)", "number"),
          field("subcontractorNature", "Jenis kerja subkontraktor", "textarea"),
          field("subcontractorPayments", "Bayaran tahunan kepada subkontraktor (RM)", "number"),
          field("radioactive", "Bahan radioaktif digunakan atau disimpan", "textarea"),
          field("explosives", "Bahan letupan / mudah terbakar digunakan atau disimpan", "textarea"),
          field("effluent", "Efluen, asap atau bahan berbahaya dilepaskan dari premis", "textarea")
        ]),
        group("Insurans terdahulu dan pengakuan", [
          field("currentlyInsured", "Adakah anda mempunyai atau pernah memohon insurans liabiliti awam?", "select", false, { options: yesNo }),
          field("currentInsurer", "Nama insurer", "text"),
          field("declinedInsurance", "Pernah ditolak untuk insurans?", "select", false, { options: yesNo }),
          field("specialTerms", "Pernah dikenakan terma khas?", "select", false, { options: yesNo }),
          field("cancelledRenewal", "Pernah dibatalkan / tidak diperbaharui?", "select", false, { options: yesNo }),
          field("claimsLastFiveYears", "Tuntutan dalam tempoh lima tahun terakhir", "textarea"),
          field("otherInsurance", "Insurans lain dengan syarikat ini", "textarea"),
          field("indemnityOneAccident", "Had indemniti bagi satu kemalangan (RM)", "text"),
          field("indemnityPolicyTerm", "Had indemniti bagi keseluruhan tempoh (RM)", "text"),
          field("projectTitleDetails", "Tajuk dan butiran projek / kontrak", "textarea"),
          field("proposerDesignation", "Jawatan penandatangan bagi pihak pencadang", "text"),
          field("declarationAccepted", "Saya mengesahkan maklumat adalah benar dan bersetuju dengan perisytiharan borang asal.", "checkbox", true),
          field("marketingConsent", "Saya bersetuju menerima promosi dan maklumat produk (pilihan).", "checkbox"),
          field("agentVerificationName", "Nama ejen / kakitangan yang mengesahkan dokumen asal", "text"),
          field("agentVerificationNric", "No. KP ejen / kakitangan", "text"),
          field("agentVerificationDate", "Tarikh pengesahan", "date")
        ])
      ]
    },
    FGI: {
      title: "Fidelity Guarantee Insurance",
      version: "FIDELITY-GUARANTEE-INSURANCE-v1",
      template: "Fidelity Guarantee Insurance.pdf",
      sections: [
        group("Proposer and insurance details", [
          field("fgiProposalDate", "Date (top of original form)", "date", true),
          field("fgiProposerName", "1. Name of Proposer", "text", true),
          field("fgiIdentityNo", "2. I/C or Company No.", "text", true),
          field("fgiPostalAddress", "3. Postal Address", "textarea", true),
          field("fgiBusiness", "4. Proposer Business", "textarea", true),
          field("fgiTelephone", "5. Tel No.", "tel", true),
          field("fgiInsuranceFrom", "6. Period of Insurance — From", "date", true),
          field("fgiInsuranceTo", "Period of Insurance — To", "date", true),
          field("fgiPropertyLocation", "Location Of Property Insured", "textarea"),
          field("fgiPostcode", "Post Code", "text"),
          field("fgiPropertyPostcode", "Property Post Code", "text")
        ]),
        group("Particulars of employees to be insured", [
          field("fgiEmployees", "One employee per line: Name / Designation | Year of Service | Limit per Employee (RM) | Aggregate Limit (RM)", "textarea"),
          field("fgiOtherExtensions", "Other Extensions Required", "textarea")
        ]),
        group("Risk and control questions", [
          field("fgiQ1", "1. Employee risk / control question — Yes or No", "select", false, { options: yesNo }),
          field("fgiQ1Details", "Particulars for Question 1", "textarea"),
          field("fgiQ2", "2. Are employees at present in debt?", "select", false, { options: yesNo }),
          field("fgiQ2Details", "Particulars for Question 2", "textarea"),
          field("fgiQ3", "3. Employee checks and supervision — Yes or No", "select", false, { options: yesNo }),
          field("fgiQ3Details", "Particulars for Question 3", "textarea"),
          field("fgiQ4", "4. Security / reference checks — Yes or No", "select", false, { options: yesNo }),
          field("fgiQ4Details", "Particulars for Question 4", "textarea"),
          field("fgiQ5", "5. Systems of check on stock and how often", "textarea"),
          field("fgiQ6", "6. Professional audit — by whom and at what intervals", "textarea"),
          field("fgiQ7", "7. Other control and supervision particulars", "textarea"),
          field("fgiQ8", "8. Have you ever sustained any loss from the risk to be insured against?", "select", false, { options: yesNo }),
          field("fgiQ8Details", "Particulars for Question 8", "textarea"),
          field("fgiQ9a", "9(a). Has any insurer declined to insure you?", "select", false, { options: yesNo }),
          field("fgiQ9b", "9(b). Has any insurer required special terms?", "select", false, { options: yesNo }),
          field("fgiQ9c", "9(c). Has any insurer cancelled or refused renewal?", "select", false, { options: yesNo }),
          field("fgiQ9d", "9(d). Other insurer action / restrictions?", "select", false, { options: yesNo }),
          field("fgiQ9Details", "Full particulars for Question 9", "textarea")
        ]),
        group("Declaration and verification", [
          field("declarationAccepted", "I/We confirm the answers are true and agree to the declaration in the original form", "checkbox", true),
          field("fgiMarketingConsent", "Optional marketing consent", "checkbox"),
          field("fgiProposerSignatureName", "Signature of Proposer — Name", "text"),
          field("fgiDeclarationDate", "Date", "date"),
          field("fgiThirdPartySignature", "Third Party verification — Signature", "text"),
          field("fgiThirdPartyName", "Third Party verification — Name", "text"),
          field("fgiThirdPartyNric", "Third Party verification — NRIC No.", "text"),
          field("fgiThirdPartyDate", "Third Party verification — Date", "date")
        ])
      ]
    },
    GPA: {
      title: "Biz PA Proposal Form",
      version: "BIZ-PA-PR-12-2025-v2",
      template: "Biz-PA-Proposal-12-2025.pdf",
      sections: [
        group("Butiran pencadang", [
          field("companyRegistrationNo", "No. pendaftaran syarikat / lesen perniagaan", "text", true),
          field("sstRegistrationNo", "No. pendaftaran SST", "text"),
          field("companyName", "Nama syarikat", "text", true),
          field("companyAddress", "Alamat syarikat", "textarea", true),
          field("postcode", "Poskod", "text"),
          field("telephone", "Nombor telefon", "tel", true),
          field("email", "Alamat e-mel", "email", true),
          field("natureOfBusiness", "Sifat perniagaan", "textarea", true),
          field("proposalDate", "Tarikh borang cadangan", "date", true)
        ]),
        group("Anak syarikat dan soalan umum", [
          field("subsidiaries", "Senarai anak syarikat (nama | nombor pendaftaran | alamat)", "textarea"),
          field("separateBilling", "Bil berasingan untuk anak syarikat?", "select", false, { options: yesNo }),
          field("generalQuestion1", "Pernah insurer menangguh / menolak / tidak memperbaharui / menamatkan insurans kemalangan?", "select", false, { options: yesNo }),
          field("generalQuestion2", "Adakah terdapat insurans lain dengan manfaat serupa?", "select", false, { options: yesNo }),
          field("generalQuestion3", "Adakah tuntutan dibuat dalam tempoh lima tahun lepas?", "select", false, { options: yesNo }),
          field("generalQuestion4", "Adakah mana-mana orang yang diinsuranskan mempunyai kecacatan / keadaan perubatan yang perlu didedahkan?", "select", false, { options: yesNo }),
          field("generalQuestionDetails", "Butiran penuh jika jawapan Ya", "textarea"),
          field("insuranceFrom", "Tempoh insurans — dari", "date"),
          field("insuranceTo", "Tempoh insurans — hingga", "date")
        ]),
        group("Maklumat Orang Untuk Dihubungi (Contact Persons)", [
          field("contactPerson1Name", "Nama orang untuk dihubungi 1", "text"),
          field("contactPerson1Designation", "Jawatan orang untuk dihubungi 1", "text"),
          field("contactPerson1Phone", "No. telefon orang untuk dihubungi 1", "tel")
        ]),
        group("Orang Untuk Dihubungi 2 (Contact Person 2)", [
          field("contactPerson2Name", "Nama orang untuk dihubungi 2", "text"),
          field("contactPerson2Designation", "Jawatan orang untuk dihubungi 2", "text"),
          field("contactPerson2Phone", "No. telefon orang untuk dihubungi 2", "tel")
        ]),
                group("Pengakuan, bayaran dan orang diinsuranskan", [
          field("agentNameCode", "Nama / kod ejen", "text"),
          field("authorizedOfficerName", "Nama pegawai yang diberi kuasa", "text"),
          field("authorizedOfficerDesignation", "Jawatan pegawai yang diberi kuasa", "text"),
          field("witnessName", "Nama saksi / Disaksikan oleh (pilihan)", "text"),
          field("witnessLocation", "Tempat tandatangan / disaksikan", "text"),
          field("witnessDate", "Tarikh tandatangan", "date"),
          field("paymentMethod", "Kaedah bayaran", "select", false, { options: [{ value: "Online Transfer", label: "Pemindahan dalam talian" }, { value: "Credit/Debit Card", label: "Kad kredit / debit" }, { value: "Cash", label: "Tunai" }, { value: "Cheque", label: "Cek" }] }),
          field("premiumAmount", "Premium / jumlah bayaran (RM)", "number"),
          field("bank", "Nama bank", "text"),
          field("chequeNo", "Nombor cek", "text"),
          field("chequeAmount", "Jumlah cek (RM)", "number"),
          field("insuredPersons", "Senarai orang diinsuranskan", "insuredPersons", true),
          field("declarationAccepted", "Saya mengesahkan maklumat adalah benar dan bersetuju dengan perisytiharan borang asal.", "checkbox", true),
          field("marketingConsent", "Saya bersetuju menerima promosi dan maklumat produk (pilihan).", "checkbox")
        ])
      ]
    }
  };
})();
