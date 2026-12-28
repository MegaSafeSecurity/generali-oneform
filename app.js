/* Generali OneForm — single client entry point.
   Auth is handled by Supabase JS. Public customer links are capability-token based.
   Never place service-role keys or Gmail OAuth secrets in this file. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const languagePack = {
    ms: {
      eyebrow: "PORTAL PERMOHONAN PELANGGAN", headline: "Borang insurans,<br><em>lebih mudah.</em>",
      subheadline: "Lengkapkan permohonan insurans Generali secara dalam talian dengan mudah dan selamat.",
      f1: "Permohonan dalam talian", f2: "Maklumat disimpan dengan selamat", f3: "Borang rasmi Generali",
      tabLogin: "Log masuk", tabSignup: "Daftar", portal: "PORTAL EJEN & HQ", loginTitle: "Selamat kembali",
      google: "Teruskan dengan Google", orWith: "atau", fullName: "Nama penuh", email: "Emel",
      password: "Kata laluan", loginBtn: "Log masuk", forgot: "Lupa kata laluan?", custNote: "Akses selamat untuk ejen dan pasukan HQ.",
      pendingTitle: "Akaun menunggu kelulusan", refresh: "Semak semula", logout: "Log keluar",
      createTitle: "Cipta pautan pelanggan", createBtn: "Cipta pautan", custEmail: "Emel pelanggan (pilihan)",
      linkLabel: "Pautan selamat (sah 7 hari)", copy: "Salin", linkNote: "Kongsi pautan ini dengan pelanggan untuk melengkapkan borang.",
      tabApps: "Permohonan", tabAgents: "Ejen", tabArchived: "Dipadam", recent: "Permohonan", custWelcome: "Selamat datang",
      refLabel: "NOMBOR RUJUKAN", custValid: "Pautan sah sehingga", custContinue: "Teruskan borang",
      back: "Kembali", sourcePdf: "Borang asal Generali", downloadBlank: "Muat turun template kosong",
      previous: "Sebelumnya", nextBtn: "Seterusnya", backEdit: "Kembali ke borang",
      reviewTitle: "Semak sebelum dihantar", reviewSub: "Pastikan maklumat betul. Tandatangan dan cop dimasukkan sebagai imej sokongan.",
      signature: "Tandatangan pemohon", clear: "Padam", chooseFile: "Pilih imej", stamp: "Cop syarikat",
      stampHelp: "Muat naik cop rasmi syarikat dalam format PNG/JPG.", uploadStamp: "Muat naik cop syarikat",
      confirm: "Saya mengesahkan maklumat yang diberikan adalah tepat dan telah membaca notis serta persetujuan yang berkenaan dalam borang asal.",
      downloadPdf: "Muat turun PDF lengkap", submit: "Hantar permohonan", received: "Permohonan diterima",
      doneText: "Permohonan anda telah diterima.", navHome: "Utama", footer: "Portal permohonan insurans",
      skip: "Langkau ke kandungan", brandSub: "PORTAL EJEN INSURANS", inviteHq: "＋ Jemput HQ",
      application: "PERMOHONAN", applicationStep: "Sila isi maklumat seperti dalam dokumen rasmi.",
      draw: "Lukis", upload: "Muat naik", supportTitle: "Dokumen syarikat & rekod insurans terdahulu",
      supportDesc: "Lampirkan dokumen untuk rujukan HQ dan ejen. Financial Statements dan Financial Reports adalah pilihan sahaja (tidak wajib). Semua fail disimpan secara peribadi.",
      documentCategory: "Kategori dokumen", priorPolicy: "Polisi insurans terdahulu / pembaharuan / jadual",
      companyProfile: "Profil syarikat", kdnLicense: "Lesen KDN", ssm: "Dokumen SSM",
      pikkm: "Keahlian PIKM / PPKKM", financialStatement: "Penyata kewangan (Pilihan)",
      financialReport: "Laporan kewangan / akaun pengurusan (Pilihan)", otherDoc: "Dokumen lain",
      chooseAttach: "Pilih dan lampirkan dokumen", noDocs: "Belum ada dokumen dilampirkan.",
      fileLimit: "PDF / JPG / PNG · Maksimum 4MB setiap fail", stampLimit: "PNG / JPG · Maksimum 4MB",
      originalPdfAria: "Muat turun PDF asal", formTypeAria: "Jenis borang",
      skipContent: "Langkau ke kandungan utama", finalReview: "SEMAKAN AKHIR",
      applicationReceived: "PERMOHONAN DITERIMA", saveSendCustomer: "Simpan & Hantar kepada Customer untuk Tandatangan dan Cop", pageTitle: "Generali OneForm | Portal Ejen", metaDescription: "Generali OneForm - portal ejen, HQ dan pelanggan untuk borang PI, PL dan Biz PA", maxSupport: "Maksimum 12 dokumen bagi satu permohonan."
    },
    en: {
      eyebrow: "CUSTOMER APPLICATION PORTAL", headline: "Insurance forms,<br><em>made easier.</em>",
      subheadline: "Complete your Generali insurance application online with ease and security.",
      f1: "Online application", f2: "Secure information handling", f3: "Official Generali forms",
      tabLogin: "Sign in", tabSignup: "Register", portal: "AGENT & HQ PORTAL", loginTitle: "Welcome back",
      google: "Continue with Google", orWith: "or", fullName: "Full name", email: "Email",
      password: "Password", loginBtn: "Sign in", forgot: "Forgot password?", custNote: "Secure access for agents and the HQ team.",
      pendingTitle: "Account pending approval", refresh: "Refresh", logout: "Sign out",
      createTitle: "Create customer link", createBtn: "Create link", custEmail: "Customer email (optional)",
      linkLabel: "Secure link (valid for 7 days)", copy: "Copy", linkNote: "Share this link with your customer to complete the form.",
      tabApps: "Applications", tabAgents: "Agents", tabArchived: "Archive", recent: "Applications", custWelcome: "Welcome",
      refLabel: "REFERENCE NUMBER", custValid: "Link valid until", custContinue: "Continue application",
      back: "Back", sourcePdf: "Original Generali form", downloadBlank: "Download blank template",
      previous: "Previous", nextBtn: "Next", backEdit: "Back to application",
      reviewTitle: "Review before submission", reviewSub: "Check your details. Your signature and company stamp will be added as supporting images.",
      signature: "Applicant signature", clear: "Clear", chooseFile: "Choose image", stamp: "Company stamp",
      stampHelp: "Upload the official company stamp in PNG/JPG format.", uploadStamp: "Upload company stamp",
      confirm: "I confirm that the information provided is accurate and that I have read the notices and declarations in the original form.",
      downloadPdf: "Download completed PDF", submit: "Submit application", received: "Application received",
      doneText: "Your application has been received.", navHome: "Home", footer: "Insurance application portal",
      skip: "Skip to content", brandSub: "INSURANCE AGENT PORTAL", inviteHq: "＋ Invite HQ",
      application: "APPLICATION", applicationStep: "Please enter the information as shown in the official document.",
      draw: "Draw", upload: "Upload", supportTitle: "Company documents & previous insurance records",
      supportDesc: "Attach documents for HQ and agent reference. Financial Statements and Financial Reports are optional. All files are stored privately.",
      documentCategory: "Document category", priorPolicy: "Previous insurance policy / renewal / schedule",
      companyProfile: "Company profile", kdnLicense: "KDN licence", ssm: "SSM document",
      pikkm: "PIKKM / PPKKM membership", financialStatement: "Financial statements (Optional)",
      financialReport: "Financial reports / management accounts (Optional)", otherDoc: "Other document",
      chooseAttach: "Choose and attach documents", noDocs: "No documents attached yet.",
      fileLimit: "PDF / JPG / PNG · Maximum 4MB per file", stampLimit: "PNG / JPG · Maximum 4MB",
      originalPdfAria: "Download original PDF", formTypeAria: "Form type",
      skipContent: "Skip to main content", finalReview: "FINAL REVIEW",
      applicationReceived: "APPLICATION RECEIVED", saveSendCustomer: "Save & Send to Customer for Signature and Stamp", pageTitle: "Generali OneForm | Agent Portal", metaDescription: "Generali OneForm - agent, HQ and customer portal for PI, PL and Biz PA forms", maxSupport: "Maximum 12 documents per application."
    }
  };
  let currentLanguage = "ms";
  const applyLanguage = (language) => {
    currentLanguage = language === "en" ? "en" : "ms";
    const pack = languagePack[currentLanguage];
    document.documentElement.lang = currentLanguage === "en" ? "en" : "ms";
    document.title = pack.pageTitle;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = pack.metaDescription;
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      if (element.id === "supportFileList" && element.childElementCount > 0) return;
      const value = pack[element.dataset.i18n];
      if (value !== undefined) {
        if (element.dataset.i18n === "headline") element.innerHTML = value;
        else element.textContent = value;
      }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
      const value = pack[element.dataset.i18nAria];
      if (value !== undefined) element.setAttribute("aria-label", value);
    });
    const button = $("langBtn");
    if (button) { button.textContent = currentLanguage === "ms" ? "EN" : "BM"; button.setAttribute("aria-label", currentLanguage === "ms" ? "EN — Switch to English" : "BM — Tukar ke Bahasa Melayu"); }
    try { localStorage.setItem("generali_oneform_language", currentLanguage); } catch (_) {}
    if (customerState?.formType) {
      if ($("formView") && !$("formView").classList.contains("hidden")) renderCustomerForm();
      else if ($("reviewView") && !$("reviewView").classList.contains("hidden")) renderReview();
    }
  };

  const cfg = window.GENERALI_ONEFORM_CONFIG || {};
  const validConfig = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.supabaseUrl || "") &&
    typeof cfg.supabaseAnonKey === "string" && cfg.supabaseAnonKey.length > 20 &&
    !/YOUR_|PLACEHOLDER/i.test(cfg.supabaseAnonKey);
  const STORE = "generali_oneform_session_v1";
  const schemas = window.GENERALI_FORM_SCHEMAS || {};
  const formTranslations = window.GENERALI_FORM_TRANSLATIONS || {};
  const formText = (ms, en) => currentLanguage === "en" ? en : ms;
  const bizPaReason = (reason) => {
    if (currentLanguage !== "en") return reason;
    const known = {
      "Sila pilih Plan 1 hingga Plan 7.": "Please select Plan 1 to Plan 7.",
      "Masukkan bilangan pekerja bagi kedua-dua kelas. Minimum keseluruhan ialah 5 orang.": "Enter the number of employees in both classes. The overall minimum is 5 people."
    };
    const match = String(reason || "").match(/^Plan (\d+) tidak tersedia untuk Class 3\. Pilih Plan 1 hingga Plan 5\.$/);
    return known[reason] || (match ? "Plan " + match[1] + " is not available for Class 3. Please select Plan 1 to Plan 5." : reason);
  };
  const fieldLabel = (id, fallback) => currentLanguage === "en" ? (formTranslations.en?.fields?.[id] || fallback) : fallback;
  const sectionLabel = (title) => currentLanguage === "en" ? (formTranslations.en?.sections?.[title] || title) : title;
  const formTitleLabel = (type, fallback) => currentLanguage === "en" ? (formTranslations.en?.titles?.[type] || fallback) : fallback;
  const optionLabel = (option) => currentLanguage === "en" ? (formTranslations.en?.options?.[option.label] || formTranslations.en?.options?.[option.value] || option.label) : option.label;
  let session = null;
  let profile = null;
  let authMode = "login";
  let supabaseClient = null;
  let customerState = null;
  let pendingCreateKey = null;
  let hasSignature = false;
  let signatureUploaded = false;
  let stampUploaded = false;
  let uploadedSupport = [];
  let activeDashboardTab = "apps";
  let activeCustomerPack = null;

  const notify = (message) => {
    const toast = $("toast");
    if (!toast) return console.info("[Generali OneForm]", message);
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 4200);
  };
  const authMessage = (message, error = false) => {
    const target = $("authMsg");
    if (!target) return;
    target.textContent = message;
    target.hidden = !message;
    target.dataset.state = error ? "error" : "info";
    target.classList.toggle("ok", Boolean(message) && !error);
  };
  const safeText = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);
  const showOnly = (id) => {
    ["bootView","authView","pendingView","dashView","custHomeView","formView","reviewView","doneView"]
      .forEach((key) => $(key)?.classList.toggle("hidden", key !== id));
    document.body.dataset.mode = id === "authView" ? "auth" : (id === "pendingView" ? "pending" : "app");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const api = async (path, options = {}, token) => {
    if (!validConfig) throw new Error(formText("Konfigurasi Supabase belum lengkap.", "Supabase configuration is incomplete."));
    const headers = {
      apikey: cfg.supabaseAnonKey,
      ...(token || session?.access_token ? { Authorization: "Bearer " + (token || session.access_token) } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    };
    const response = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + path, { ...options, headers });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.msg || body.message || body.error_description || body.error || "Permintaan gagal (" + response.status + ")");
      error.status = response.status;
      error.code = body.code || body.error || null;
      throw error;
    }
    return body;
  };
  const getSupabaseClient = () => {
    if (!window.supabase?.createClient) throw new Error(formText("Komponen Supabase Auth belum dimuatkan. Muat semula halaman.", "Supabase Auth has not loaded. Refresh the page."));
    if (!supabaseClient) {
      supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
      });
    }
    return supabaseClient;
  };
  const saveSession = (value) => {
    session = value || null;
    if (!value) {
      try { sessionStorage.removeItem(STORE); } catch (_) {}
    }
  };
  const isHqProfile = (value) => String(value?.role || "").toLowerCase() === "admin";
  const setMode = (mode) => {
    authMode = mode;
    $("tabLogin")?.setAttribute("aria-selected", String(mode === "login"));
    $("tabSignup")?.setAttribute("aria-selected", String(mode === "signup"));
    $("authTitle")?.replaceChildren(document.createTextNode(mode === "login" ? formText("Selamat kembali", "Welcome back") : formText("Daftar akaun ejen", "Register agent account")));
    $("authSubmit")?.replaceChildren(document.createTextNode(mode === "login" ? formText("Log masuk", "Sign in") : formText("Daftar akaun", "Create account")));
    $("nameField")?.classList.toggle("hidden", mode !== "signup");
    $("authPass")?.setAttribute("autocomplete", mode === "login" ? "current-password" : "new-password");
    authMessage("");
  };

  const staffDocumentLabels = {
    applicant_signature: ["Tandatangan pemohon", "Applicant signature"], company_stamp: ["Cop syarikat", "Company stamp"],
    supporting_document: ["Dokumen sokongan", "Supporting document"], company_registration: ["Dokumen pendaftaran syarikat", "Company registration document"],
    prior_policy: ["Polisi insurans terdahulu", "Previous insurance policy"], company_profile: ["Profil syarikat", "Company Profile"],
    kdn_license: ["Lesen KDN", "KDN licence"], ssm_certificate: ["Dokumen SSM", "SSM document"],
    pikkm_membership: ["Keahlian PIKM / PPKKM", "PIKKM / PPKKM membership"], financial_statement: ["Penyata kewangan", "Financial statements"],
    financial_report: ["Laporan kewangan", "Financial reports"], other: ["Dokumen lain", "Other document"], completed_form_pdf: ["PDF borang lengkap", "Completed form PDF"],
  };

  const loadStaffDocuments = async (applicationId, host) => {
    host.textContent = formText("Memuatkan dokumen secara selamat...", "Loading documents securely...");
    try {
      const result = await customerPortalRequest({ action: "staff_documents", applicationId }, session.access_token);
      const allDocuments = Array.isArray(result.documents) ? result.documents : [];
      // Keep only the newest generated PDF for this application; retain every other attachment.
      const completedPdfs = allDocuments
        .filter((doc) => doc.documentType === "completed_form_pdf")
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      const latestPdf = completedPdfs[0];
      const documents = allDocuments.filter((doc) => doc.documentType !== "completed_form_pdf");
      if (latestPdf) documents.push(latestPdf);
      documents.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      if (!documents.length) { host.textContent = formText("Tiada dokumen dilampirkan.", "No documents attached."); return; }
      host.replaceChildren();
      documents.forEach((doc) => {
        const item = document.createElement("div"); item.className = "staff-document-row";
        const meta = document.createElement("div"); meta.className = "staff-document-meta";
        const title = document.createElement("b");
        const label = staffDocumentLabels[doc.documentType];
        title.textContent = label ? label[currentLanguage === "en" ? 1 : 0] : doc.documentType;
        const detail = document.createElement("small");
        const dateTime = doc.createdAt
          ? new Date(doc.createdAt).toLocaleString(currentLanguage === "en" ? "en-MY" : "ms-MY", {
              timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short"
            })
          : formText("Tarikh dan masa tidak tersedia", "Date and time unavailable");
        detail.textContent = doc.fileName + " · " + Math.max(1, Math.round(doc.byteSize / 1024)) + " KB · " +
          dateTime + " · " + (doc.scanStatus === "clean" ? "Disemak" : "Menunggu semakan keselamatan");
        meta.append(title, detail); item.appendChild(meta);
        if (doc.url) {
          const actions = document.createElement("div"); actions.className = "staff-document-actions";
          const open = document.createElement("a"); open.href = doc.url; open.target = "_blank"; open.rel = "noopener"; open.textContent = formText("Buka / Cetak", "Open / Print");
          const download = document.createElement("a"); download.href = doc.url; download.target = "_blank"; download.rel = "noopener"; download.download = doc.fileName; download.textContent = formText("Muat turun", "Download");
          actions.append(open, download); item.appendChild(actions);
        } else {
          const unavailable = document.createElement("small"); unavailable.textContent = formText("Pautan fail tidak tersedia.", "File link is unavailable."); item.appendChild(unavailable);
        }
        host.appendChild(item);
      });
    } catch (error) { host.textContent = formText("Dokumen tidak dapat dimuatkan: ", "Documents could not be loaded: ") + error.message; }
  };

  const inviteHqTeam = async () => {
    if (!isHqProfile(profile)) return notify(formText("Hanya HQ boleh menjemput akaun HQ.", "Only HQ can invite HQ accounts."));
    if (!window.confirm(formText("Hantar jemputan HQ kepada Kevin Lim dan Cyndy Liew? Mereka akan menerima pautan untuk menetapkan kata laluan sendiri.", "Send HQ invitations to Kevin Lim and Cyndy Liew? They will receive a link to set their own passwords."))) return;
    const button = $("inviteHqTeam"); if (button) button.disabled = true;
    const outcomes = [];
    try {
      for (const email of ["kevinlim9909@gmail.com", "cyndyliew@gmail.com"]) {
        try {
          const result = await customerPortalRequest({ action: "invite_hq", email }, session.access_token);
          outcomes.push(email + (result.invited ? formText(" — jemputan dihantar", " — invitation sent") : formText(" — akaun sedia ada diaktifkan sebagai HQ", " — existing account activated as HQ")));
        } catch (error) { outcomes.push(email + formText(" — gagal: ", " — failed: ") + error.message); }
      }
      window.alert(outcomes.join("\\n"));
    } finally { if (button) button.disabled = false; }
  };

  const APPLICATION_STATUS_LABELS = {
    draft: ["Draf", "Draft"],
    submitted: ["Dihantar", "Submitted"],
    under_review: ["Dalam semakan", "Under review"],
    needs_correction: ["Pembetulan diperlukan", "Correction required"],
    approved_by_agent: ["Diluluskan ejen", "Agent approved"],
    email_queued: ["E-mel dalam giliran", "Email queued"],
    email_sent: ["E-mel dihantar", "Email sent"],
    delivery_failed: ["Penghantaran gagal", "Delivery failed"],
    hq_acknowledged: ["Diterima HQ", "Acknowledged by HQ"],
    hq_reference_received: ["Rujukan HQ diterima", "HQ reference received"],
    closed: ["Ditutup", "Closed"],
    archived: ["Dipadam", "Deleted"],
  };
  const applicationStatusText = (status) => {
    const labels = APPLICATION_STATUS_LABELS[status];
    return labels ? formText(labels[0], labels[1]) : status.replaceAll("_", " ");
  };
  const PDF_READY_STATUSES = new Set([
    "submitted", "under_review", "needs_correction", "approved_by_agent", "email_queued",
    "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed",
  ]);
  const EDITABLE_STATUSES = new Set([
    "draft", "needs_correction", "submitted", "under_review", "approved_by_agent", "email_queued",
    "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received",
  ]);
  const REPAIR_LINK_BLOCKED_STATUSES = new Set([
    "submitted", "under_review", "approved_by_agent", "email_queued", "email_sent",
    "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed",
  ]);
  const RETRYABLE_STATUSES = new Set(["delivery_failed", "email_queued"]);

  const loadApplications = async (archived = false) => {
    const archiveFilter = archived ? "not.is.null" : "is.null";
    const host = $("appList");
    if (!host) return;
    const applicationsRequest = api("/rest/v1/applications?select=id,reference_no,insurance_type,status,customer_email,created_at,archived_at&archived_at=" + archiveFilter + "&order=created_at.desc&limit=100");
    const packsRequest = !archived && session?.access_token
      ? customerPortalRequest({ action: "staff_list_packs" }, session.access_token)
      : Promise.resolve({ packs: [] });
    let [rows, packResult] = await Promise.all([applicationsRequest, packsRequest]);
    const packs = Array.isArray(packResult.packs) ? packResult.packs : [];
    if (packs.length) {
      const packedIds = new Set(packs.flatMap((pack) => (pack.forms || []).map((form) => form.applicationId)));
      rows = rows.filter((row) => !packedIds.has(row.id));
    }
    if (!rows.length && !packs.length) {
      host.textContent = archived
        ? formText("Tiada rekod dipadam.", "No deleted records.")
        : formText("Belum ada permohonan. Cipta pautan pelanggan untuk memulakan permohonan baharu.", "No applications yet. Create a customer link to start a new application.");
      return;
    }
    const packMarkup = packs.map((pack) => {
      const forms = (pack.forms || []).map((form) => {
        const status = String(form.status || "draft");
        const statusText = applicationStatusText(status);
        const pdf = !archived && PDF_READY_STATUSES.has(status)
          ? '<button class="row-pdf" type="button" data-app-pdf="' + safeText(form.applicationId) + '">PDF</button>' : "";
        const edit = !archived && EDITABLE_STATUSES.has(status)
          ? '<button class="row-btn neutral" type="button" data-app-edit="' + safeText(form.applicationId) + '" data-app-status="' + safeText(status) + '">' + formText("Edit / Pembetulan","Edit / Correction") + '</button>' : "";
        const repairLink = !archived && status !== "archived" && !form.customerLinkAvailable && !REPAIR_LINK_BLOCKED_STATUSES.has(status)
          ? '<button class="row-btn neutral" type="button" data-app-repair-link="' + safeText(form.applicationId) + '">' + formText("Baiki Pautan Customer","Repair Customer Link") + '</button>' : "";
        const archive = status !== "archived"
          ? '<button class="row-btn neutral" type="button" data-app-archive="' + safeText(form.applicationId) + '">' + formText("Padam","Delete") + '</button>'
          : '<button class="row-btn neutral" type="button" data-app-restore="' + safeText(form.applicationId) + '">' + formText("Pulihkan","Restore") + '</button>';
        return '<div class="pack-dashboard-form"><div><b>' + safeText(form.formType) + '</b><small>' + safeText(form.referenceNo) + '</small><span class="pill st-' + safeText(status) + '">' + safeText(statusText) + '</span></div><div class="row-actions">' + pdf + edit + repairLink + archive + '<button class="row-btn neutral" type="button" data-app-docs="' + safeText(form.applicationId) + '">' + formText("Dokumen","Documents") + '</button></div></div>';
      }).join("");
      return '<article class="app-row pack-dashboard-row"><div class="app-row-head"><b class="app-ref">PI + PL + GPA</b><span class="app-type">APPLICATION PACK</span><span class="pill st-' + safeText(pack.status || "open") + '">' + formText("Pakej", "Pack") + '</span></div><div class="app-row-meta"><small class="app-email">' + safeText(pack.customerEmail || formText("Tiada e-mel pelanggan","No customer email")) + '</small><small class="app-date">' + safeText(new Date(pack.createdAt).toLocaleDateString(currentLanguage === "en" ? "en-MY" : "ms-MY")) + '</small></div><div class="pack-dashboard-forms">' + forms + '</div></article>';
    }).join("");
    host.innerHTML = packMarkup + rows.map((row) => {
      const status = String(row.status || "draft");
      const statusText = applicationStatusText(status);
      const ref = row.reference_no || String(row.id).slice(0,8).toUpperCase();
      const retry = !archived && RETRYABLE_STATUSES.has(status)
        ? '<button class="row-btn neutral" type="button" data-app-retry="' + safeText(row.id) + '">' + formText("Cuba e-mel","Retry email") + '</button>' : "";
      const pdf = !archived && PDF_READY_STATUSES.has(status)
        ? '<button class="row-pdf" type="button" data-app-pdf="' + safeText(row.id) + '">PDF</button>' : "";
      const edit = !archived && EDITABLE_STATUSES.has(status)
        ? '<button class="row-btn neutral" type="button" data-app-edit="' + safeText(row.id) + '" data-app-status="' + safeText(status) + '">' + formText("Edit / Pembetulan","Edit / Correction") + '</button>' : "";
      const archive = !archived
        ? '<button class="row-btn neutral" type="button" data-app-archive="' + safeText(row.id) + '">' + formText("Padam","Delete") + '</button>'
        : '<button class="row-btn neutral" type="button" data-app-restore="' + safeText(row.id) + '">' + formText("Pulihkan","Restore") + '</button>';
      return '<article class="app-row">' +
        '<div class="app-row-head">' +
          '<b class="app-ref">' + safeText(ref) + '</b>' +
          '<span class="app-type">' + safeText(row.insurance_type) + '</span>' +
          '<span class="pill st-' + safeText(status) + '">' + safeText(statusText) + '</span>' +
        '</div>' +
        '<div class="app-row-meta">' +
          '<small class="app-email">' + safeText(row.customer_email || formText("Tiada e-mel pelanggan","No customer email")) + '</small>' +
          '<small class="app-date">' + safeText(new Date(row.created_at).toLocaleDateString(currentLanguage === "en" ? "en-MY" : "ms-MY")) + '</small>' +
        '</div>' +
        '<div class="row-actions">' + pdf + retry + edit + archive +
        '<button class="row-btn neutral" type="button" data-app-docs="' + safeText(row.id) + '">' + formText("Dokumen","Documents") + '</button></div>' +
      '</article>';
    }).join("");
    host.onclick = async (event) => {
      const docsButton = event.target.closest("[data-app-docs]");
      const pdfButton = event.target.closest("[data-app-pdf]");
      const retryButton = event.target.closest("[data-app-retry]");
      const editButton = event.target.closest("[data-app-edit]");
      const archiveButton = event.target.closest("[data-app-archive]");
      const restoreButton = event.target.closest("[data-app-restore]");
      const repairLinkButton = event.target.closest("[data-app-repair-link]");
      if (docsButton) {
        const row = docsButton.closest(".app-row");
        let panel = row.querySelector(".staff-documents");
        if (!panel) { panel = document.createElement("div"); panel.className = "staff-documents"; row.appendChild(panel); }
        const opening = panel.classList.contains("hidden") || !panel.dataset.loaded;
        panel.classList.toggle("hidden", !opening);
        if (opening) { await loadStaffDocuments(docsButton.dataset.appDocs, panel); panel.dataset.loaded = "true"; }
      } else if (pdfButton) {
        pdfButton.disabled = true;
        const originalLabel = pdfButton.textContent;
        const pdfWindow = openPdfLoadingWindow();
        pdfButton.textContent = formText("Membuka PDF…", "Opening PDF…");
        try { await applicationAction(pdfButton.dataset.appPdf, "download", pdfWindow); }
        catch (error) { if (pdfWindow && !pdfWindow.closed) pdfWindow.close(); notify(error.message); }
        finally { pdfButton.disabled = false; pdfButton.textContent = originalLabel; }
      } else if (retryButton) {
        retryButton.disabled = true;
        try { await applicationAction(retryButton.dataset.appRetry, "finalize"); await loadApplications(archived); }
        catch (error) { notify(error.message); }
        finally { retryButton.disabled = false; }
      } else if (editButton) {
        editButton.disabled = true;
        try {
          const applicationId = editButton.dataset.appEdit;
          const result = await customerPortalRequest({ action: "staff_load", applicationId }, session.access_token);
          customerState = {
            token: null, staffEdit: true, applicationId,
            formType: result.formType, formData: result.formData || {}, sharedProfile: result.sharedProfile || {},
            customerEmail: result.customerEmail || "", referenceNo: result.referenceNo,
            editable: true, status: result.status, updatedAt: result.updatedAt,
            signatureDocuments: result.signatureDocuments || [],
          };
          signatureUploaded = (result.signatureDocuments || []).some((doc) => doc.document_type === "applicant_signature" && doc.scan_status === "clean");
          stampUploaded = (result.signatureDocuments || []).some((doc) => doc.document_type === "company_stamp" && doc.scan_status === "clean");
          hasSignature = signatureUploaded;
          renderCustomerForm();
          notify(formText("Mod suntingan staf dibuka. Gunakan Simpan atau Simpan & Hantar kepada Customer selepas selesai.", "Staff edit mode opened. Use Save or Save & Send to Customer when finished."));
          return;
        } catch (error) { notify(error.message); }
        finally { editButton.disabled = false; }
      } else if (archiveButton) {
        if (!window.confirm(formText("Padam rekod permohonan ini? Rekod dan PDF akan disimpan dan boleh dipulihkan; data tidak dipadam kekal.", "Delete this application from the active list? Its records and PDFs will be retained and can be restored; no data will be permanently deleted."))) return;
        archiveButton.disabled = true;
        try {
          await customerPortalRequest({ action: "archive_application", applicationId: archiveButton.dataset.appArchive, reason: "Archived from staff portal" }, session.access_token);
          notify(formText("Permohonan dipadam daripada senarai aktif. Rekod asal dikekalkan.", "Application moved out of the active list. Original records are retained."));
          await loadApplications(archived);
        } catch (error) { notify(error.message); }
        finally { archiveButton.disabled = false; }
      } else if (repairLinkButton) {
        if (!window.confirm(formText("Jana pautan Customer baharu? Pautan lama kekal tidak sah dan rekod tidak akan diubah.", "Generate a new customer link? The old link stays invalid and the application record will not be changed."))) return;
        repairLinkButton.disabled = true;
        try {
          await customerPortalRequest({ action: "repair_customer_link", applicationId: repairLinkButton.dataset.appRepairLink }, session.access_token);
          notify(formText("Pautan Customer baharu berjaya dijana. Pakej pelanggan telah dikemas kini.", "A new customer link was generated successfully. The customer pack has been updated."));
          await loadApplications(archived);
        } catch (error) { notify(error.message); }
        finally { repairLinkButton.disabled = false; }
      } else if (restoreButton) {
        restoreButton.disabled = true;
        try {
          await customerPortalRequest({ action: "restore_application", applicationId: restoreButton.dataset.appRestore }, session.access_token);
          notify(formText("Permohonan berjaya dipulihkan.", "Application restored."));
          await loadApplications(true);
        } catch (error) { notify(error.message); }
        finally { restoreButton.disabled = false; }
      }
    };
  };

  const PDF_LOADING_HTML = { ms: "<!doctype html><html lang=\"ms\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Menyediakan PDF — Generali OneForm</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f7f9;color:#202633;font:15px Arial,sans-serif}.card{width:min(440px,calc(100% - 32px));padding:34px 28px;border:1px solid #e5e7eb;border-radius:20px;background:#fff;text-align:center;box-shadow:0 16px 48px #18243a12}.mark{width:48px;height:48px;margin:0 auto 18px;border-radius:14px;background:#a43027;color:white;display:grid;place-items:center;font-weight:800;font-size:20px}.spin{width:34px;height:34px;margin:0 auto 18px;border:3px solid #f2deda;border-top-color:#a43027;border-radius:50%;animation:spin .8s linear infinite}.bar{height:5px;margin:20px 0 12px;overflow:hidden;border-radius:9px;background:#f1e8e6}.bar:after{content:\"\";display:block;width:38%;height:100%;background:#a43027;border-radius:9px;animation:move 1.25s ease-in-out infinite alternate}p{margin:8px 0;color:#697386;line-height:1.55;font-size:13px}small{color:#8a93a2}@keyframes spin{to{transform:rotate(360deg)}}@keyframes move{to{transform:translateX(165%)}}@media(prefers-reduced-motion:reduce){.spin,.bar:after{animation:none}}</style><main class=\"card\" role=\"status\" aria-live=\"polite\"><div class=\"mark\">G</div><div class=\"spin\" aria-hidden=\"true\"></div><h2>Menyediakan PDF anda</h2><p>Permohonan sedang diproses dengan selamat. PDF akan dibuka secara automatik sebaik sahaja sedia.</p><div class=\"bar\" aria-hidden=\"true\"></div><small>Generali OneForm · Sila tunggu sebentar</small></main></html>", en: "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Preparing PDF — Generali OneForm</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f7f9;color:#202633;font:15px Arial,sans-serif}.card{width:min(440px,calc(100% - 32px));padding:34px 28px;border:1px solid #e5e7eb;border-radius:20px;background:#fff;text-align:center;box-shadow:0 16px 48px #18243a12}.mark{width:48px;height:48px;margin:0 auto 18px;border-radius:14px;background:#a43027;color:white;display:grid;place-items:center;font-weight:800;font-size:20px}.spin{width:34px;height:34px;margin:0 auto 18px;border:3px solid #f2deda;border-top-color:#a43027;border-radius:50%;animation:spin .8s linear infinite}.bar{height:5px;margin:20px 0 12px;overflow:hidden;border-radius:9px;background:#f1e8e6}.bar:after{content:\"\";display:block;width:38%;height:100%;background:#a43027;border-radius:9px;animation:move 1.25s ease-in-out infinite alternate}p{margin:8px 0;color:#697386;line-height:1.55;font-size:13px}small{color:#8a93a2}@keyframes spin{to{transform:rotate(360deg)}}@keyframes move{to{transform:translateX(165%)}}@media(prefers-reduced-motion:reduce){.spin,.bar:after{animation:none}}</style><main class=\"card\" role=\"status\" aria-live=\"polite\"><div class=\"mark\">G</div><div class=\"spin\" aria-hidden=\"true\"></div><h2>Preparing your PDF</h2><p>Your application is being processed securely. The PDF will open automatically as soon as it is ready.</p><div class=\"bar\" aria-hidden=\"true\"></div><small>Generali OneForm · Please wait</small></main></html>" };
  const openPdfLoadingWindow = () => {
    const popup = window.open("about:blank", "_blank");
    if (!popup) return null;
    popup.document.open();
    popup.document.write(PDF_LOADING_HTML[currentLanguage]);
    popup.document.close();
    return popup;
  };

  const applicationAction = async (applicationId, action, pdfWindow = null) => {
    const response = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/functions/v1/application-finalize", {
      method: "POST",
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, applicationId }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) {
      const errors = {
        PDF_METADATA_FAILED: formText("PDF telah dijana tetapi metadata tidak dapat disimpan. Cuba sekali lagi; PDF terdahulu masih dikekalkan.", "The PDF was generated but its metadata could not be saved. Retry; the previous PDF is retained."),
        PDF_STORAGE_FAILED: formText("PDF tidak dapat disimpan ke storan selamat. Cuba sekali lagi.", "The PDF could not be saved to secure storage. Please retry."),
        EMAIL_RECORD_FAILED: formText("Rekod e-mel tidak dapat disediakan. Cuba sekali lagi.", "The email record could not be prepared. Please retry."),
        EMAIL_DOCUMENT_METADATA_FAILED: formText("Lampiran PDF belum berjaya dipautkan kepada e-mel. Cuba sekali lagi.", "The PDF attachment could not be linked to the email. Please retry."),
        EMAIL_OUTBOX_METADATA_FAILED: formText("Barisan penghantaran e-mel tidak dapat disediakan. Cuba sekali lagi.", "The email delivery queue could not be prepared. Please retry."),
      };
      throw new Error(errors[result.code] || result.code || formText("Tindakan permohonan gagal.", "Application action failed."));
    }
    if (action === "download") {
      if (pdfWindow && !pdfWindow.closed) pdfWindow.location.replace(result.url);
      else {
        const anchor = document.createElement("a");
        anchor.href = result.url; anchor.target = "_blank"; anchor.rel = "noopener";
        anchor.download = result.fileName || "Generali-OneForm.pdf";
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
      }
    } else {
      const status = result.emailStatus || "queued";
      const message = status === "sent"
        ? formText("E-mel berjaya dihantar.", "Email sent successfully.")
        : status === "delivery_failed"
          ? formText("PDF tersedia tetapi penghantaran e-mel gagal. Tekan Cuba E-mel untuk mencuba semula.", "The PDF is ready but email delivery failed. Press Retry email to try again.")
          : status === "pending_setup"
            ? formText("PDF tersedia tetapi konfigurasi Gmail OAuth belum lengkap.", "The PDF is ready but Gmail OAuth is not fully configured.")
            : formText("PDF berjaya dijana. Status e-mel: ", "PDF generated. Email status: ") + status;
      notify(message);
    }
    return result;
  };

  const loadAgents = async () => {
    const host = $("appList");
    if (!host) return;
    const rows = await api("/rest/v1/profiles?select=id,full_name,role,is_active,created_at&order=full_name.asc");
    if (!rows.length) { host.textContent = formText("Tiada akaun ejen.", "No agent accounts found."); return; }
    host.innerHTML = rows.map((row) =>
      '<article class="agent-row"><b>' + safeText(row.full_name || "Tanpa nama") + '</b>' +
      '<span>' + safeText(row.role) + '</span>' +
      '<span class="pill ' + (row.is_active ? "st-active" : "st-pending") + '">' + (row.is_active ? "Aktif" : "Menunggu") + '</span>' +
      '<small>' + safeText(row.id.slice(0,8).toUpperCase()) + '</small></article>'
    ).join("");
  };

  const loadProfile = async () => {
    const rows = await api("/rest/v1/profiles?select=id,full_name,role,is_active&id=eq." + encodeURIComponent(session.user.id), {}, session.access_token);
    profile = rows[0] || null;
    if (!profile || !profile.is_active) {
      $("pendingText").textContent = formText("Akaun anda telah didaftarkan tetapi belum diaktifkan oleh pentadbir HQ. Jika ini akaun yang baru diluluskan, log keluar dan log masuk semula.", "Your account is registered but has not yet been activated by the HQ administrator. If it was just approved, sign out and sign in again.");
      showOnly("pendingView");
      return;
    }
    $("dashName").textContent = (profile.full_name || session.user.email || "Pengguna") + " · " + (isHqProfile(profile) ? "HQ" : formText("Ejen", "Agent"));
    $("hqTabs")?.classList.toggle("hidden", !isHqProfile(profile));
    showOnly("dashView");
    try { await loadApplications(); }
    catch (error) {
      $("appList").textContent = formText("Log masuk berjaya, tetapi senarai permohonan belum dapat dimuatkan: ", "Sign-in succeeded, but the application list could not be loaded: ") + error.message;
      console.error("[Generali OneForm] applications:", error);
    }
  };

  const login = async (email, password) => {
    const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error(formText("Log masuk belum menghasilkan sesi.", "Sign-in did not create a session."));
    saveSession(data.session);
    await loadProfile();
  };
  const signup = async (name, email, password) => {
    const { data, error } = await getSupabaseClient().auth.signUp({
      email, password,
      options: { data: { full_name: name }, emailRedirectTo: cfg.appBaseUrl || (location.origin + location.pathname) }
    });
    if (error) throw error;
    if (data.session?.access_token) {
      saveSession(data.session);
      await loadProfile();
    } else {
      authMessage(formText("Pendaftaran diterima. Sahkan alamat e-mel melalui pautan yang dihantar. Akaun ejen akan menunggu kelulusan HQ.", "Registration received. Verify your email using the link sent to you. Agent accounts require HQ approval."));
    }
  };
  const logout = async () => {
    try { const { error } = await getSupabaseClient().auth.signOut(); if (error) throw error; }
    catch (error) { console.warn("[Generali OneForm] sign-out:", error.message); }
    saveSession(null); profile = null; showOnly("authView"); setMode("login");
  };

  const customerPortalRequest = async (payload, accessToken) => {
    const response = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/functions/v1/customer-portal", {
      method: "POST",
      headers: {
        apikey: cfg.supabaseAnonKey,
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}),
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) {
      const messages = {
        PACK_LINK_INVALID_OR_EXPIRED: currentLanguage === "en" ? "This application pack link is invalid or expired." : "Pautan pakej permohonan tidak sah atau telah tamat tempoh.",
        APPLICATION_PACK_UNAVAILABLE: currentLanguage === "en" ? "This application pack is no longer available." : "Pakej permohonan ini tidak lagi tersedia.",
        LINK_SUBMISSION_LIMIT_REACHED: currentLanguage === "en" ? "This link has reached its submission limit. Contact your agent for a new correction link." : "Pautan ini telah mencapai had penghantaran. Hubungi ejen untuk pautan pembetulan baharu.",
        LINK_INVALID_OR_EXPIRED: "Pautan pelanggan tidak sah atau telah tamat tempoh.",
        LINK_ALREADY_USED: "Pautan ini telah digunakan. Hubungi ejen jika perlu pembetulan.",
        APPLICATION_LOCKED: "Permohonan ini telah dihantar dan tidak boleh diubah.",
        APPLICATION_ARCHIVED: currentLanguage === "en" ? "This application was removed from the active list. Ask HQ or your agent to restore it." : "Permohonan ini telah dipadam daripada senarai aktif. Hubungi HQ atau ejen untuk memulihkannya.",
        APPLICATION_NOT_READY_FOR_CORRECTION: currentLanguage === "en" ? "This application cannot be reopened for correction while email delivery is pending or it is closed." : "Permohonan belum boleh dibuka untuk pembetulan kerana e-mel masih diproses atau permohonan telah ditutup.",
        APPLICATION_NOT_ARCHIVED: currentLanguage === "en" ? "This application is not archived." : "Rekod ini bukan rekod yang dipadam.",
        STAFF_EDIT_NOT_ALLOWED: currentLanguage === "en" ? "This application cannot be edited directly in its current status. Use the customer correction link instead." : "Permohonan ini tidak boleh disunting terus dalam status semasa. Gunakan pautan pembetulan pelanggan.",
        STAFF_EDIT_SAVE_FAILED: currentLanguage === "en" ? "The changes could not be saved. Refresh and try again." : "Perubahan tidak dapat disimpan. Muat semula dan cuba lagi.",
        STAFF_EDIT_CONFLICT: currentLanguage === "en" ? "This application was changed by another user. Reload it before editing again." : "Permohonan ini telah diubah oleh pengguna lain. Muat semula sebelum menyunting semula.",
        CUSTOMER_EDIT_CONFLICT: currentLanguage === "en" ? "This application changed while you were editing. Reload the link and reapply your changes." : "Permohonan ini berubah semasa anda menyunting. Muat semula pautan dan masukkan semula perubahan anda.",
        INVALID_FORM_DATA: currentLanguage === "en" ? "The form data is invalid." : "Maklumat borang tidak sah.",
        ACCOUNT_NOT_ACTIVE: "Akaun ejen belum aktif.",
        PDF_NOT_READY: currentLanguage === "en" ? "The application has not been submitted yet. Complete and submit the form first." : "Permohonan belum dihantar. Sila lengkapkan dan hantar borang dahulu.",
        PDF_GENERATION_FAILED: currentLanguage === "en" ? "The completed PDF could not be generated. Please try again or contact your agent." : "PDF lengkap belum berjaya dijana. Sila cuba lagi atau hubungi ejen anda.",
        PDF_LINK_FAILED: currentLanguage === "en" ? "The secure PDF link could not be created. Please try again." : "Pautan PDF selamat tidak dapat dibuat. Sila cuba lagi.",
      };
      const error = new Error(messages[result.code] || result.message || result.code || formText("Permintaan pelanggan gagal.", "Customer request failed."));
      error.code = result.code || null;
      error.status = response.status;
      throw error;
    }
    return result;
  };

  const createCustomerLink = async () => {
    if (!session?.access_token || !profile?.is_active) return notify(formText("Sila log masuk semula.", "Please sign in again."));
    const button = $("createLink");
    if (button) button.disabled = true;
    try {
      const idempotencyKey = pendingCreateKey || (pendingCreateKey = crypto.randomUUID());
      const result = await customerPortalRequest({
        action: $("linkForm")?.value === "PACK" ? "create_pack" : "create",
        idempotencyKey,
        formType: $("linkForm")?.value || "FGI",
        customerEmail: $("customerEmail")?.value.trim() || null,
      }, session.access_token);
      const displayRef = $("linkForm")?.value === "PACK" ? "PI + PL + GPA" : result.referenceNo;
      if (!/^[A-Za-z0-9_-]{16}$/.test(String(result.shortCode || ""))) {
        throw new Error(formText("Pautan pendek Generali OneForm tidak dapat dijana. Sila cuba semula; pautan token panjang tidak akan digunakan.", "Generali OneForm short link could not be generated. Please retry; a long token URL will not be used."));
      }
      const url = new URL("https://megasafesecurity.github.io/generali-oneform/");
      url.searchParams.set("l", result.shortCode);
      const brandedCustomerUrl = url.toString();
      $("guestUrl").value = brandedCustomerUrl;
      $("linkResult").classList.remove("hidden");
      $("linkLabel").textContent = formText("Pautan selamat untuk rujukan ", "Secure link for reference ") + displayRef + formText(" (sah sehingga ", " (valid until ") + new Date(result.expiresAt).toLocaleString(currentLanguage === "en" ? "en-MY" : "ms-MY") + ")";
      let share = $("shareWhatsapp");
      if (!share) {
        share = document.createElement("a");
        share.id = "shareWhatsapp";
        share.className = "secondary file-btn";
        share.target = "_blank";
        share.rel = "noopener noreferrer";
        share.textContent = formText("Kongsi WhatsApp", "Share on WhatsApp");
        $("linkResult").appendChild(share);
      }
      share.href = "https://wa.me/?text=" + encodeURIComponent("Sila lengkapkan permohonan Generali OneForm " + displayRef + ": " + brandedCustomerUrl);
      await loadApplications();
      pendingCreateKey = null;
      notify(formText("Pautan pelanggan berjaya dicipta.", "Customer link created successfully."));
    } catch (error) {
      notify(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  };

  const customerTokenFromUrl = () => {
    const query = new URLSearchParams(location.search);
    if (query.get("l")) return query.get("l");
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    return hash.get("customer") || "";
  };

  const renderPackHome = () => {
    if (!activeCustomerPack) return;
    customerState = null;
    showOnly("custHomeView");
    $("custTitle").textContent = formText("Permohonan Insurans Generali", "Generali Insurance Applications");
    $("custRef")?.parentElement?.classList.add("hidden");
    $("custValidDate")?.parentElement?.classList.add("hidden");
    $("custContinue")?.classList.add("hidden");
    const host = $("packCards");
    if (!host) return;
    host.classList.remove("hidden");
    host.replaceChildren();

    const statusLabel = (form) => {
      const submitted = ["submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed"].includes(form.status);
      if (form.status === "archived") return formText("Diarkibkan", "Archived");
      if (form.status === "needs_correction") return formText("Pembetulan diperlukan", "Correction required");
      if (submitted) return formText("Telah dihantar", "Submitted");
      if (form.progressCount > 0) return formText("Dalam proses", "In progress");
      return formText("Belum mula", "Not started");
    };

    activeCustomerPack.forms.forEach((form, index) => {
      const card = document.createElement("article");
      card.className = "pack-form-card";
      const heading = document.createElement("div");
      heading.className = "pack-form-heading";
      const title = document.createElement("h3");
      title.textContent = formTitleLabel(form.formType, schemas[form.formType]?.title || form.formType);
      const status = document.createElement("span");
      status.className = "pack-status";
      status.textContent = statusLabel(form);
      heading.append(title, status);
      const reference = document.createElement("p");
      reference.className = "pack-reference";
      reference.textContent = formText("No. rujukan: ", "Reference: ") + form.referenceNo;
      const progress = document.createElement("small");
      progress.className = "pack-progress";
      progress.textContent = formText("Maklumat diisi: ", "Fields entered: ") + String(form.progressCount || 0);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary pack-open";
      button.disabled = !form.token;
      const isSubmitted = ["submitted", "under_review", "approved_by_agent", "email_queued", "email_sent", "delivery_failed", "hq_acknowledged", "hq_reference_received", "closed"].includes(form.status);
      button.textContent = form.token
        ? (isSubmitted ? formText("Edit / Lihat borang", "Edit / View form") : form.progressCount > 0 ? formText("Teruskan borang", "Continue form") : formText("Mula borang", "Start form"))
        : formText("Pautan tidak tersedia", "Link unavailable");
      button.addEventListener("click", () => {
        if (form.token) void startCustomerPortal(form.token, activeCustomerPack);
      });
      card.append(heading, reference, progress, button);
      host.appendChild(card);
    });
  };

  const startCustomerPortal = async (token, packContext = null) => {
    if (!packContext) {
      try {
        const pack = await customerPortalRequest({ action: "load_pack", token });
        activeCustomerPack = { token, ...pack };
        renderPackHome();
        return;
      } catch (error) {
        if (!["PACK_LINK_INVALID_OR_EXPIRED", "INVALID_PACK_TOKEN"].includes(error.code)) {
          showCustomerAccessError(error);
          return;
        }
        activeCustomerPack = null;
      }
    } else {
      activeCustomerPack = packContext;
    }
    customerState = { token, formType: null, formData: {}, customerEmail: "", packContext };
    document.body.dataset.mode = "app";
    $("packCards")?.classList.add("hidden");
    $("custRef")?.parentElement?.classList.remove("hidden");
    $("custValidDate")?.parentElement?.classList.remove("hidden");
    $("custContinue")?.classList.remove("hidden");
    showOnly("custHomeView");
    $("custTitle").textContent = formText("Memuatkan borang pelanggan…", "Loading customer form…");
    try {
      const result = await customerPortalRequest({ action: "load", token });
      customerState.formType = result.formType;
      customerState.formData = result.formData || {};
      customerState.sharedProfile = result.sharedProfile || {};
      customerState.customerEmail = result.customerEmail || "";
      customerState.referenceNo = result.referenceNo;
      customerState.expiresAt = result.expiresAt;
      customerState.editable = result.editable;
      customerState.status = result.status;
      customerState.documents = result.documents || [];
      signatureUploaded = customerState.documents.some((doc) => doc.document_type === "applicant_signature");
      stampUploaded = customerState.documents.some((doc) => doc.document_type === "company_stamp");
      customerState.updatedAt = result.updatedAt;
      const correction = result.status === "needs_correction";
      $("custTitle").textContent = (schemas[result.formType]?.title || result.formType) +
        (correction ? formText(" · Pembetulan diperlukan", " · Correction requested") : result.editable ? "" : formText(" · Telah dihantar", " · Submitted"));
      $("custRef").textContent = result.referenceNo;
      $("custValidDate").textContent = new Date(result.expiresAt).toLocaleString(currentLanguage === "en" ? "en-MY" : "ms-MY");
      $("custContinue").disabled = false;
      $("custContinue").textContent = result.editable
        ? (correction ? formText("Buat pembetulan", "Make corrections") : (["submitted","under_review","approved_by_agent","email_queued","email_sent","delivery_failed","hq_acknowledged","hq_reference_received"].includes(result.status) ? formText("Edit Borang", "Edit Application") : formText("Teruskan borang", "Continue application")))
        : formText("Muat turun PDF akhir", "Download final PDF");
      if (!result.editable) notify(formText("Permohonan telah dihantar. Anda boleh memuat turun PDF akhir jika sudah tersedia.", "This application has been submitted. You can download the final PDF if it is ready."));
    } catch (error) {
      showCustomerAccessError(error);
    }
  };

  const showCustomerAccessError = (error) => {
    activeCustomerPack = null;
    customerState = null;
    showOnly("custHomeView");
    $("custTitle").textContent = formText("Pautan pelanggan tidak dapat dibuka", "Customer link could not be opened");
    $("custRef")?.parentElement?.classList.add("hidden");
    $("custValidDate")?.parentElement?.classList.add("hidden");
    $("custContinue")?.classList.add("hidden");
    const cards = $("packCards");
    if (cards) { cards.classList.add("hidden"); cards.replaceChildren(); }
    let message = $("customerAccessError");
    if (!message) {
      message = document.createElement("p");
      message.id = "customerAccessError";
      message.className = "auth-msg";
      message.setAttribute("role", "alert");
      $("custHomeView")?.querySelector(".selection-card")?.appendChild(message);
    }
    const code = String(error?.code || "");
    message.textContent = ["LINK_INVALID_OR_EXPIRED", "LINK_ALREADY_USED", "PACK_LINK_INVALID_OR_EXPIRED", "INVALID_PACK_TOKEN", "APPLICATION_PACK_UNAVAILABLE"].includes(code)
      ? formText("Pautan ini telah tamat tempoh atau tidak lagi aktif. Sila hubungi ejen untuk mendapatkan pautan baharu.", "This link has expired or is no longer active. Please contact your agent for a new link.")
      : formText("Borang pelanggan tidak dapat dimuatkan buat sementara waktu. Sila cuba lagi atau hubungi ejen.", "The customer form could not be loaded right now. Please try again or contact your agent.");
  };

  const isTextEntryField = (type) => ["text","textarea","tel"].includes(type);
  const isNumericEntryField = (fieldId, type) => type === "tel" || /(^|_)(phone|telephone|mobile|postcode|postalcode|nric|ic|identitynumber|registrationnumber)$/i.test(fieldId) || /^(contactPerson[12]Phone|agentVerificationNric|nricPassport|postcode|fgiPostcode|fgiPropertyPostcode)$/i.test(fieldId);
  const uppercaseEntry = (value) => typeof value === "string" ? value.toLocaleUpperCase("en-MY") : value;
  const birthDateFromMalaysianIc = (value) => {
    const digits = String(value || "").replace(/[^0-9]/g, "");
    if (!/^\d{12}$/.test(digits)) return "";
    const yearPart = Number(digits.slice(0, 2));
    const month = Number(digits.slice(2, 4));
    const day = Number(digits.slice(4, 6));
    const now = new Date();
    const year = yearPart > now.getFullYear() % 100 ? 1900 + yearPart : 2000 + yearPart;
    const date = new Date(Date.UTC(year, month - 1, day));
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || date > today) return "";
    return [String(day).padStart(2, "0"), String(month).padStart(2, "0"), String(year)].join("/");
  };
  const displayBirthDate = (value) => {
    const raw = String(value || "").trim();
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? [match[3], match[2], match[1]].join("/") : raw;
  };
  const normalizeFormDataForSchema = (formType, data) => {
    const schema = schemas[formType];
    if (!schema || !data || typeof data !== "object") return data;
    schema.sections.forEach((section) => section.fields.forEach((field) => {
      const value = data[field.id];
      if (isTextEntryField(field.type) && typeof value === "string") data[field.id] = uppercaseEntry(value);
      else if (field.type === "insuredPersons" && Array.isArray(value)) data[field.id] = value.map((person) => Object.fromEntries(Object.entries(person || {}).map(([key, cell]) => [key, typeof cell === "string" && key !== "dateOfBirth" ? uppercaseEntry(cell) : cell])));
    }));
    return data;
  };

  const makeInsuredPersonsField = (field, wrap) => {
    wrap.className = "field insured-person-field";
    const keys = ["name", "nricPassport", "dateOfBirth", "gender", "plan", "occupation", "occupationClass", "nationality", "additionalBenefits", "premium"];
    const labels = [
      formText("Nama", "Name"), formText("No. KP / Pasport", "NRIC / Passport"),
      formText("Tarikh lahir", "Date of birth"), formText("Jantina", "Gender"),
      formText("Pelan", "Plan"), formText("Pekerjaan", "Occupation"),
      formText("Kelas", "Class"), formText("Warganegara", "Nationality"),
      formText("Faedah tambahan", "Additional benefits"), formText("Premium (RM)", "Premium (RM)")
    ];
    const isGender = (value) => /^(m|f|l|p|male|female)$/i.test(String(value || "").trim());
    const normalizeLegacy = (cells) => {
      if (cells.length === 4 && isGender(cells[1])) return [cells[0], "", "", cells[1], "", cells[2], "", cells[3], "", ""];
      if (cells.length === 5 && isGender(cells[2])) return [cells[0], cells[1], "", cells[2], "", cells[3], "", cells[4], "", ""];
      if (cells.length === 6 && isGender(cells[3])) return [cells[0], cells[1], cells[2], cells[3], "", cells[4], "", cells[5], "", ""];
      if (cells.length === 7 && isGender(cells[3])) return [cells[0], cells[1], cells[2], cells[3], cells[4], cells[5], "", cells[6], "", ""];
      return [...cells.slice(0, 10), ...Array(Math.max(0, 10 - cells.length)).fill("")];
    };
    const saved = customerState.formData[field.id];
    let people = Array.isArray(saved)
      ? saved.map((person) => Object.fromEntries(keys.map((key) => [key, String(person?.[key] ?? "")])))
      : typeof saved === "string"
        ? saved.split(/\\r?\\n/).filter((row) => row.trim()).map((row) =>
            Object.fromEntries(keys.map((key, index) => [key, normalizeLegacy(row.split("|").map((cell) => cell.trim()))[index]])))
        : [];
    people.forEach((person) => {
      if (/^CLASS [12]$/i.test(String(person.occupationClass || "").trim())) person.occupationClass = "CLASS 1 & 2";
      if (/^CLASS 3$/i.test(String(person.occupationClass || "").trim())) person.occupationClass = "CLASS 3";
    });
    if (!people.length) people = [Object.fromEntries(keys.map((key) => [key, ""]))];
    customerState.formData[field.id] = people;
    const list = document.createElement("div");
    list.className = "insured-person-list";
    const add = document.createElement("button");
    add.type = "button";
    add.className = "secondary insured-person-add";
    add.textContent = formText("+ Tambah orang diinsuranskan", "+ Add insured person");
    customerState.bizPaPersonControls = customerState.bizPaPersonControls || new WeakMap();
    const renderPeople = () => {
      list.replaceChildren();
      people.forEach((person, index) => {
        const card = document.createElement("fieldset");
        card.className = "insured-person-card";
        const heading = document.createElement("div");
        heading.className = "insured-person-heading";
        const title = document.createElement("strong");
        title.textContent = formText("Orang diinsuranskan ", "Insured person ") + (index + 1);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "linkish insured-person-remove";
        remove.textContent = formText("Buang", "Remove");
        remove.disabled = people.length === 1;
        remove.addEventListener("click", () => {
          if (people.length === 1) return;
          people.splice(index, 1);
          customerState.formData[field.id] = people;
          renderPeople();
          customerState.bizPaRecalculate?.();
        });
        heading.append(title, remove);
        const grid = document.createElement("div");
        grid.className = "insured-person-grid";
        const personControls = {};
        customerState.bizPaPersonControls.set(person, personControls);
        keys.forEach((key, fieldIndex) => {
          const fieldWrap = document.createElement("label");
          fieldWrap.className = "insured-person-cell";
          fieldWrap.textContent = labels[fieldIndex] + ((key === "name" || key === "nricPassport") ? " *" : "");
          const autoKeys = ["plan","additionalBenefits","premium"];
          const control = (key === "gender" || key === "occupationClass") ? document.createElement("select") : document.createElement("input");
          if (key === "gender") {
            [["",""],["M",formText("Lelaki","Male")],["F",formText("Perempuan","Female")],["Other",formText("Lain-lain","Other")]].forEach(([value,text]) => {
              const option = document.createElement("option"); option.value = value; option.textContent = text || formText("Pilih","Select"); control.appendChild(option);
            });
          } else if (key === "occupationClass") {
            [["",formText("Pilih kelas pekerjaan","Select occupation class")],["CLASS 1",formText("Class 1 — Staf pejabat / pentadbiran","Class 1 — Office / administrative staff")],["CLASS 2",formText("Class 2 — Penyelia lapangan / pengawal tidak bersenjata","Class 2 — Field supervisor / unarmed security guard")],["CLASS 3",formText("Class 3 — Pengawal bersenjata / tugas risiko tinggi","Class 3 — Armed guard / high-risk duties")],["CLASS 1 & 2",formText("Class 1 & 2 — Pilihan rekod lama; sila semak","Class 1 & 2 — Legacy selection; please review")]].forEach(([value,text]) => {
              const option = document.createElement("option"); option.value = value; option.textContent = text; control.appendChild(option);
            });
            control.title = formText("Class 1: Staf pejabat / pentadbiran. Class 2: Penyelia lapangan / pengawal tidak bersenjata. Class 3: Pengawal bersenjata / tugas risiko tinggi.", "Class 1: Office / administrative staff. Class 2: Field supervisor / unarmed security guard. Class 3: Armed guard / high-risk duties.");
            control.setAttribute("aria-label", formText("Kelas pekerjaan. Class 1: pentadbiran; Class 2: penyelia lapangan atau pengawal tidak bersenjata; Class 3: pengawal bersenjata atau tugas risiko tinggi.", "Occupation class. Class 1: administration; Class 2: field supervisor or unarmed guard; Class 3: armed guard or high-risk duties."));
          } else control.type = "text";
          if (key === "dateOfBirth") control.placeholder = "DD/MM/YYYY";
          control.value = key === "dateOfBirth" ? displayBirthDate(person[key]) : uppercaseEntry(person[key] || "");
          if (key === "nricPassport") control.inputMode = "numeric";
          control.required = key === "name" || key === "nricPassport" || key === "occupationClass";
          control.maxLength = 180;
          personControls[key] = control;
          if (autoKeys.includes(key)) {
            control.readOnly = true;
            control.classList.add("auto-filled-field");
            control.placeholder = formText("Diisi automatik daripada pilihan Biz PA","Auto-filled from Biz PA selections");
          }
          control.addEventListener("input", () => {
            if (key !== "dateOfBirth" && key !== "gender" && key !== "occupationClass") control.value = uppercaseEntry(control.value);
            person[key] = control.value;
            if (key === "nricPassport") {
              const inferredBirthDate = birthDateFromMalaysianIc(control.value);
              if (inferredBirthDate) {
                person.dateOfBirth = inferredBirthDate;
                personControls.dateOfBirth.value = inferredBirthDate;
              }
            }
            customerState.bizPaRecalculate?.();
          });
          control.addEventListener("change", () => { person[key] = control.value; customerState.bizPaRecalculate?.(); });
          fieldWrap.appendChild(control);
          grid.appendChild(fieldWrap);
        });
        card.append(heading, grid);
        list.appendChild(card);
      });
    };
    add.addEventListener("click", () => {
      people.push(Object.fromEntries(keys.map((key) => [key, ""])));
      customerState.formData[field.id] = people;
      renderPeople();
      customerState.bizPaRecalculate?.();
    });
    renderPeople();
    wrap.append(list, add);
    return wrap;
  };

  const makeField = (field) => {
    const wrap = document.createElement("div");
    wrap.className = "field";
    const label = document.createElement("label");
    label.htmlFor = "customer_" + field.id;
    label.textContent = fieldLabel(field.id, field.label) + (field.required ? " *" : "");
    wrap.appendChild(label);
    if (field.type === "insuredPersons") return makeInsuredPersonsField(field, wrap);
    let input;
    if (field.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 4;
      input.maxLength = 8000;
    } else if (field.type === "select") {
      input = document.createElement("select");
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = formText("Pilih jawapan", "Choose an answer");
      input.appendChild(empty);
      (field.options || []).forEach((option) => {
        const item = document.createElement("option");
        item.value = option.value;
        item.textContent = optionLabel(option);
        input.appendChild(item);
      });
    } else {
      input = document.createElement("input");
      input.type = ["date","number","email","tel"].includes(field.type) ? field.type : "text";
      input.maxLength = 500;
      if (field.type === "number") input.step = "any";
    }
    input.id = "customer_" + field.id;
    input.name = field.id;
    input.required = Boolean(field.required);
    const value = customerState.formData[field.id];
    if (field.type === "checkbox") {
      input.type = "checkbox";
      input.checked = value === true;
      label.htmlFor = input.id;
      label.textContent = fieldLabel(field.id, field.label) + (field.required ? " *" : "");
      wrap.replaceChildren(input, label);
    } else {
      input.value = value === null || value === undefined ? "" : (isTextEntryField(field.type) ? uppercaseEntry(String(value)) : String(value));
      if (isTextEntryField(field.type)) customerState.formData[field.id] = input.value;
      wrap.appendChild(input);
    }
    const update = () => {
      customerState.formData[field.id] = field.type === "checkbox" ? input.checked : input.value;
    };
    input.addEventListener("input", update);
    input.addEventListener("change", update);
    return wrap;
  };

  const renderBizPaPlanSelector = (host) => {
    const calculator = window.GENERALI_BIZ_PA;
    if (!calculator) throw new Error(formText("Kalkulator Biz PA tidak dapat dimuat. Muat semula halaman.", "Biz PA calculator could not load. Refresh the page."));
    const data = customerState.formData;
    const existingPlan = String(data.bizPaPlan || "1").replace(/^PLAN\s*/i, "");
    data.bizPaPlan = ["1", "2", "3"].includes(existingPlan) ? existingPlan : "1";
    data.bizPaAdditionalBenefit = data.bizPaAdditionalBenefit === "A" || data.bizPaWeeklyComp === "Yes" ? "A" : "B";
    data.bizPaWeeklyComp = data.bizPaAdditionalBenefit === "A" ? "Yes" : "No";
    if (!data.bizPaCashless) data.bizPaCashless = "No";

    const section = document.createElement("fieldset");
    section.className = "form-section bizpa-plan-section";
    const legend = document.createElement("legend");
    legend.textContent = formText("Pilihan pelan perlindungan Biz PA", "Biz PA protection plan selection");
    section.appendChild(legend);

    const intro = document.createElement("p");
    intro.className = "bizpa-intro";
    intro.textContent = formText("Pilih satu pelan untuk semua pekerja. Plan 1 dipilih secara lalai; Plan 2 dan Plan 3 tersedia untuk pilihan seterusnya.", "Choose one plan for all employees. Plan 1 is selected by default; Plan 2 and Plan 3 are available as future options.");
    section.appendChild(intro);

    const planGrid = document.createElement("div");
    planGrid.className = "bizpa-plan-grid";
    calculator.plans.slice(0, 3).forEach((plan) => {
      const card = document.createElement("label");
      card.className = "bizpa-plan-card";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "bizPaPlan";
      radio.value = String(plan.id);
      radio.checked = data.bizPaPlan === String(plan.id);
      radio.required = true;
      const title = document.createElement("strong");
      title.textContent = "Plan " + plan.id;
      const insured = document.createElement("span");
      insured.className = "bizpa-plan-amount";
      insured.textContent = calculator.money(plan.sumInsured) + formText(" jumlah diinsuranskan / orang", " sum insured / person");
      const detail = document.createElement("small");
      detail.textContent = formText("Jumlah perlindungan bagi setiap pekerja", "Cover amount for each employee");
      card.append(radio, title, insured, detail);
      radio.addEventListener("change", () => {
        data.bizPaPlan = radio.value;
        update();
      });
      planGrid.appendChild(card);
    });
    section.appendChild(planGrid);

    const benefitChoice = document.createElement("fieldset");
    benefitChoice.className = "bizpa-benefit-choice";
    const benefitLegend = document.createElement("legend");
    benefitLegend.textContent = formText("Faedah tambahan", "Additional Benefits");
    benefitChoice.appendChild(benefitLegend);
    const benefitOptions = [
      { code: "B", weekly: "No", ms: "B — Tanpa Faedah Mingguan", en: "B — Without Weekly Benefit" },
      { code: "A", weekly: "Yes", ms: "A — Dengan Faedah Mingguan", en: "A — With Weekly Benefit" },
    ];
    benefitOptions.forEach((item) => {
      const label = document.createElement("label");
      label.className = "bizpa-benefit-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "bizPaAdditionalBenefit";
      radio.value = item.code;
      radio.checked = data.bizPaAdditionalBenefit === item.code;
      radio.required = true;
      const text = document.createElement("span");
      text.textContent = currentLanguage === "en" ? item.en : item.ms;
      label.append(radio, text);
      radio.addEventListener("change", () => {
        data.bizPaAdditionalBenefit = item.code;
        data.bizPaWeeklyComp = item.weekly;
        update();
      });
      benefitChoice.appendChild(label);
    });
    section.appendChild(benefitChoice);

    const scheduleHost = document.createElement("div");
    scheduleHost.className = "bizpa-benefit-schedule";
    section.appendChild(scheduleHost);

    const cashless = document.createElement("label");
    cashless.className = "bizpa-toggle";
    const cashlessInput = document.createElement("input");
    cashlessInput.type = "checkbox";
    cashlessInput.checked = data.bizPaCashless === "Yes";
    cashlessInput.addEventListener("change", () => {
      data.bizPaCashless = cashlessInput.checked ? "Yes" : "No";
      update();
    });
    const cashlessText = document.createElement("span");
    const cashlessTitle = document.createElement("b");
    cashlessTitle.textContent = "Cashless Hospital Facility";
    const cashlessNote = document.createElement("small");
    cashlessNote.textContent = formText("Pilihan tambahan berasingan daripada kod A/B pada borang.", "An optional extra separate from the A/B code printed on the form.");
    cashlessText.append(cashlessTitle, cashlessNote);
    cashless.append(cashlessInput, cashlessText);
    const options = document.createElement("div");
    options.className = "bizpa-options";
    options.appendChild(cashless);
    section.appendChild(options);

    const sumInsuredBox = document.createElement("div");
    sumInsuredBox.className = "bizpa-suminsured";
    sumInsuredBox.setAttribute("aria-live", "polite");
    section.appendChild(sumInsuredBox);

    const classSummary = document.createElement("p");
    classSummary.className = "bizpa-class-summary";
    classSummary.setAttribute("aria-live", "polite");
    section.appendChild(classSummary);

    const estimateBox = document.createElement("div");
    estimateBox.className = "bizpa-estimate";
    estimateBox.setAttribute("aria-live", "polite");
    const estimateTitle = document.createElement("strong");
    estimateTitle.textContent = formText("Anggaran premium", "Premium estimate");
    const estimateMessage = document.createElement("p");
    const estimateTotal = document.createElement("div");
    estimateTotal.className = "bizpa-total";
    estimateBox.append(estimateTitle, estimateMessage, estimateTotal);
    section.appendChild(estimateBox);
    host.appendChild(section);

    const updateSchedule = () => {
      scheduleHost.replaceChildren();
      if (data.bizPaPlan !== "1" || data.bizPaAdditionalBenefit !== "B") {
        const note = document.createElement("p");
        note.className = "bizpa-benefit-note";
        note.textContent = formText(
          "Jadual 18 manfaat yang dipaparkan tersedia untuk Plan 1 — B (Without Weekly Benefit) berdasarkan maklumat yang diberikan.",
          "The 18-benefit schedule shown is for Plan 1 — B (Without Weekly Benefit), based on the supplied details."
        );
        scheduleHost.appendChild(note);
        return;
      }
      const details = document.createElement("details");
      details.className = "bizpa-benefit-details";
      details.open = true;
      const summary = document.createElement("summary");
      summary.textContent = currentLanguage === "en" ? "Protection Benefit Schedule — PLAN 1 (Additional Benefit W/O Weekly Benefit)" : "Jadual Manfaat Perlindungan — PLAN 1 (Additional Benefit W/O Weekly Benefit)";
      details.appendChild(summary);
      const tableWrap = document.createElement("div");
      tableWrap.className = "bizpa-benefit-table-wrap";
      tableWrap.tabIndex = 0;
      tableWrap.setAttribute("role", "region");
      tableWrap.setAttribute("aria-label", formText("Jadual 18 manfaat perlindungan, boleh ditatal secara mendatar", "18-item protection benefit table, horizontally scrollable"));
      const table = document.createElement("table");
      table.className = "bizpa-benefit-table";
      const body = document.createElement("tbody");
      calculator.benefits.forEach((benefit, index) => {
        const row = document.createElement("tr");
        const number = document.createElement("th");
        number.scope = "row";
        number.textContent = String(index + 1);
        const label = document.createElement("td");
        label.textContent = benefit.label;
        const amount = document.createElement("td");
        amount.className = "bizpa-benefit-amount";
        amount.textContent = benefit.amount;
        row.append(number, label, amount);
        body.appendChild(row);
      });
      table.appendChild(body);
      tableWrap.appendChild(table);
      details.appendChild(tableWrap);
      scheduleHost.appendChild(details);
    };

    const update = () => {
      const people = Array.isArray(data.insuredPersons) ? data.insuredPersons : [];
      const insuredPeople = people.filter((person) => String(person?.name || "").trim());
      const class12Count = insuredPeople.filter((person) => /^(CLASS 1(?:\s*&\s*2)?|CLASS 2|CLASS 1 AND 2|1\s*&\s*2)$/i.test(String(person?.occupationClass || "").trim())).length;
      const class3Count = insuredPeople.filter((person) => /^CLASS 3$/i.test(String(person?.occupationClass || "").trim())).length;
      const totalSumInsured = calculator.sumInsuredForMembers(insuredPeople.length, data.bizPaPlan);
      data.bizPaTotalSumInsured = totalSumInsured.toFixed(2);
      data.bizPaClass12Count = String(class12Count);
      data.bizPaClass3Count = String(class3Count);
      people.forEach((person) => {
        person.plan = String(data.bizPaPlan);
        person.additionalBenefits = data.bizPaAdditionalBenefit;
      });
      sumInsuredBox.textContent = formText("Jumlah pekerja: ", "Employees: ") + insuredPeople.length +
        " · " + formText("Jumlah Diinsuranskan: ", "Total Sum Insured: ") + calculator.money(totalSumInsured);
      classSummary.textContent = formText("Kelas pekerjaan: ", "Occupation classes: ") +
        "Class 1 & 2: " + class12Count + " · Class 3: " + class3Count;
      updateSchedule();

      const result = calculator.estimate({
        plan: data.bizPaPlan, class12Count, class3Count,
        weekly: data.bizPaAdditionalBenefit === "A",
        cashless: data.bizPaCashless === "Yes",
      });
      if (!result.ok) {
        estimateMessage.textContent = bizPaReason(result.reason);
        estimateTotal.textContent = formText("Lengkapkan sekurang-kurangnya 5 pekerja dan kelas pekerjaan untuk anggaran premium.", "Enter at least 5 employees and their occupation classes to estimate the premium.");
        estimateBox.dataset.valid = "false";
        ["bizPaPremiumBeforeTax","bizPaServiceTax","bizPaStampDuty","bizPaEstimatedTotal"].forEach((key) => delete data[key]);
        people.forEach((person) => {
          person.premium = "";
          const controls = customerState.bizPaPersonControls?.get(person);
          if (controls) {
            ["plan","additionalBenefits","premium"].forEach((key) => {
              if (controls[key]) controls[key].value = person[key] || "";
            });
          }
        });
        return;
      }
      const additionalRates = result.weekly ? calculator.rates.additionalWithWeekly : calculator.rates.additionalWithoutWeekly;
      people.forEach((person) => {
        const isClass3 = /^CLASS 3$/i.test(String(person?.occupationClass || "").trim());
        const index = result.plan - 1;
        const paRate = isClass3 ? calculator.rates.personalAccident.class3[index] : calculator.rates.personalAccident.class12[index];
        const addRate = isClass3 ? additionalRates.class3[index] : additionalRates.class12[index];
        person.premium = paRate === null || addRate === null || paRate === undefined || addRate === undefined
          ? "" : (paRate + addRate + (result.cashless ? 10 : 0)).toFixed(2);
        const controls = customerState.bizPaPersonControls?.get(person);
        if (controls) ["plan","additionalBenefits","premium"].forEach((key) => {
          if (controls[key]) controls[key].value = person[key] || "";
        });
      });
      data.bizPaPremiumBeforeTax = result.subtotal.toFixed(2);
      data.bizPaServiceTax = result.serviceTax.toFixed(2);
      data.bizPaStampDuty = result.stampDuty.toFixed(2);
      data.bizPaEstimatedTotal = result.total.toFixed(2);
      data.premiumAmount = result.total.toFixed(2);
      estimateMessage.textContent = result.totalMembers + formText(" ahli · Plan ", " members · Plan ") + result.plan +
        " · " + (result.weekly ? formText("Dengan", "With") : formText("Tanpa", "Without")) + " Weekly Benefit · " +
        (result.cashless ? formText("Cashless dipilih", "Cashless selected") : formText("Cashless tidak dipilih", "Cashless not selected")) +
        ". " + formText("Premium asas ", "Base premium ") + calculator.money(result.subtotal) + ", Service Tax 8% " +
        calculator.money(result.serviceTax) + ", Stamp Duty " + calculator.money(result.stampDuty) + ".";
      estimateTotal.textContent = calculator.money(result.total);
      estimateBox.dataset.valid = "true";
    };
    customerState.bizPaRecalculate = update;
    update();
  };

  const validateBizPaPlan = () => {
    if (customerState?.formType !== "GPA") return true;
    const data = customerState.formData;
    const people = Array.isArray(data.insuredPersons) ? data.insuredPersons : [];
    if (people.some((person) => !person.occupationClass)) {
      notify(formText("Pilih Kelas Pekerjaan bagi setiap orang diinsuranskan.", "Select an Occupation Class for every insured person."));
      return false;
    }
    const class12Count = people.filter((person) => /^(CLASS 1(?:\s*&\s*2)?|CLASS 2|CLASS 1 AND 2|1\s*&\s*2)$/i.test(String(person?.occupationClass || "").trim())).length;
    const class3Count = people.filter((person) => /^CLASS 3$/i.test(String(person?.occupationClass || "").trim())).length;
    const result = window.GENERALI_BIZ_PA.estimate({
      plan: data.bizPaPlan, class12Count, class3Count, weekly: data.bizPaWeeklyComp === "Yes",
      cashless: data.bizPaCashless === "Yes",
    });
    if (!result.ok) { notify(bizPaReason(result.reason)); return false; }
    return true;
  };

  // Customer-approved company profile reuse. Only non-sensitive business fields
  // are stored locally, and only after the customer explicitly saves them.
  // Registration identifiers are intentionally form-specific. PI business-registration,
  // PL identity/company number and GPA company-registration/business-licence fields can
  // represent different authorities or numbering systems. Never cross-fill them blindly.
  const sharedProfileFields = {
    // Only fields with equivalent destinations are shared. Regulatory identifiers
    // remain form-specific; PI's official template has no phone/email/postcode/nature fields.
    PI: { companyName: "companyName", proposalDate: "proposalDate", piBusinessRegistrationNo: "businessRegistrationNo", kdnEsimsNo: "kdnLicenseNo", address: "headOfficeAddress" },
    PL: { companyName: "proposerName", proposalDate: "proposalDate", plIdentityNo: "identityNo", address: "postalAddress", postcode: "postcode", telephone: "telephone", natureOfBusiness: "occupation" },
    GPA: { companyName: "companyName", proposalDate: "proposalDate", gpaCompanyRegistrationNo: "companyRegistrationNo", address: "companyAddress", postcode: "postcode", telephone: "telephone", email: "email", natureOfBusiness: "natureOfBusiness" },
  };
  const readSharedProfile = () => {
    const value = customerState?.sharedProfile;
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  };
  const applySharedProfile = () => {
    if (!customerState || customerState.sharedProfileApplied) return false;
    customerState.sharedProfileApplied = true;
    const saved = readSharedProfile();
    const mapping = sharedProfileFields[customerState.formType] || {};
    if (!saved) return false;
    let applied = false;
    Object.entries(mapping).forEach(([profileKey, fieldId]) => {
      const current = customerState.formData[fieldId];
      const value = saved[profileKey];
      if ((current === undefined || current === null || String(current).trim() === "") &&
          typeof value === "string" && value.trim()) {
        customerState.formData[fieldId] = value;
        applied = true;
      }
    });
    return applied;
  };
  const renderCustomerForm = () => {
    const schema = schemas[customerState?.formType];
    if (!schema) return notify(formText("Definisi borang tidak ditemui. Sila hubungi HQ.", "Form definition not found. Please contact HQ."));
    const translatedTitle = formTitleLabel(customerState.formType, schema.title);
    const sharedProfileApplied = applySharedProfile();
    normalizeFormDataForSchema(customerState.formType, customerState.formData);
    $("formTitle").textContent = translatedTitle;
    $("formSubtitle").textContent = customerState.staffEdit
      ? formText("Suntingan staf · Rujukan ", "Staff edit · Reference ") + customerState.referenceNo
      : customerState.status === "needs_correction"
        ? formText("Pembetulan diminta · Sila semak dan kemas kini maklumat yang diperlukan. Rujukan ", "Correction requested · Review and update the required information. Reference ") + customerState.referenceNo
        : formText("Rujukan ", "Reference ") + customerState.referenceNo + formText(" · Sila lengkapkan semua maklumat yang berkenaan.", " · Complete all applicable information.");
    $("stepEyebrow").textContent = formText("BORANG PELANGGAN", "CUSTOMER FORM");
    $("stepTitle").textContent = translatedTitle;
    $("stepDescription").textContent = formText("Maklumat disimpan dengan pautan selamat. Medan bertanda * wajib diisi.", "Your information is saved using a secure link. Fields marked * are required.");
    const grid = $("fieldGrid");
    grid.replaceChildren();
    const emailWrap = document.createElement("div");
    emailWrap.className = "field";
    const emailLabel = document.createElement("label");
    emailLabel.htmlFor = "portalCustomerEmail";
    emailLabel.textContent = formText("E-mel pelanggan", "Customer email");
    const emailInput = document.createElement("input");
    emailInput.id = "portalCustomerEmail";
    emailInput.type = "email";
    emailInput.maxLength = 254;
    emailInput.required = true;
    emailInput.value = customerState.customerEmail;
    emailInput.addEventListener("input", () => customerState.customerEmail = emailInput.value);
    emailWrap.append(emailLabel, emailInput);
    grid.appendChild(emailWrap);

    {
      const profileNote = document.createElement("p");
      profileNote.className = "hint shared-profile-tools";
      profileNote.textContent = sharedProfileApplied
        ? formText("Maklumat bersama daripada permohonan terdahulu telah diisi secara automatik. Anda masih boleh mengubahnya.", "Shared details from a previous application have been filled automatically. You can still edit them.")
        : formText("Gunakan e-mel pelanggan yang sama. Maklumat bersama akan diambil daripada permohonan terdahulu untuk ejen ini dan boleh digunakan pada peranti lain.", "Use the same customer email. Shared details are retrieved from previous applications for this agent and work across devices.");
      grid.appendChild(profileNote);
    }


    schema.sections.forEach((section) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "form-section";
      const legend = document.createElement("legend");
      legend.textContent = sectionLabel(section.title);
      fieldset.appendChild(legend);
      section.fields.forEach((field) => {
        if (customerState.formType === "GPA" && field.id === "insuredPersons") renderBizPaPlanSelector(fieldset);
        fieldset.appendChild(makeField(field));
      });
      grid.appendChild(fieldset);
    });
    $("prevStep")?.classList.add("hidden");
    $("nextLabel").textContent = formText("Semak maklumat", "Review information");
    $("nextStep").disabled = false;
    $("downloadTemplate")?.setAttribute("data-template", schema.template);
    showOnly("formView");
  };

  const renderReview = () => {
    const schema = schemas[customerState?.formType];
    const host = $("reviewSummary");
    host.replaceChildren();
    const entries = [];
    schema.sections.forEach((section) => section.fields.forEach((field) => {
      const value = customerState.formData[field.id];
      if (field.id === "insuredPersons" && Array.isArray(value)) {
        value.forEach((person, index) => {
          const details = ["name","nricPassport","dateOfBirth","gender","plan","occupation","occupationClass","nationality","additionalBenefits","premium"]
            .map((key) => String(person?.[key] || "").trim()).filter(Boolean).join(" | ");
          if (details) entries.push([formText("Orang diinsuranskan ", "Insured person ") + (index + 1), details]);
        });
      } else if (value !== undefined && value !== null && String(value).trim() !== "") {
        entries.push([fieldLabel(field.id, field.label), typeof value === "boolean" ? (value ? formText("Ya","Yes") : formText("Tidak","No")) : String(value)]);
      }
    }));
    if (customerState.formType === "GPA") {
      const data = customerState.formData;
      [
        [formText("Pelan Biz PA dipilih", "Selected Biz PA plan"), data.bizPaPlan ? "Plan " + data.bizPaPlan : ""],
        [formText("Bilangan ahli Class 1 & 2", "Class 1 & 2 member count"), data.bizPaClass12Count],
        [formText("Bilangan ahli Class 3", "Class 3 member count"), data.bizPaClass3Count],
        [formText("Faedah tambahan", "Additional Benefits"), data.bizPaAdditionalBenefit],
        ["Weekly Compensation", data.bizPaWeeklyComp],
        [formText("Jumlah keseluruhan diinsuranskan (RM)", "Total Sum Insured (RM)"), data.bizPaTotalSumInsured],
        ["Cashless Hospital Facility", data.bizPaCashless],
        [formText("Premium sebelum cukai (RM)", "Premium before tax (RM)"), data.bizPaPremiumBeforeTax],
        ["Service Tax 8% (RM)", data.bizPaServiceTax],
        ["Stamp Duty (RM)", data.bizPaStampDuty],
        [formText("Anggaran jumlah premium (RM)", "Estimated total premium (RM)"), data.bizPaEstimatedTotal],
      ].forEach(([label, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") entries.push([label, String(value)]);
      });
    }
    entries.unshift([formText("E-mel pelanggan", "Customer email"), customerState.customerEmail || "-"]);
    const list = document.createElement("dl");
    list.className = "review-list";
    entries.forEach(([label, value]) => {
      const dt = document.createElement("dt"); dt.textContent = label;
      const dd = document.createElement("dd"); dd.textContent = value;
      list.append(dt, dd);
    });
    host.appendChild(list);
    const staffEdit = Boolean(customerState.staffEdit);
    $("saveAndSendCustomer")?.classList.toggle("hidden", !staffEdit);
    document.querySelectorAll("#reviewView .signature-grid")
      .forEach((element) => element.classList.toggle("hidden", false));
    document.querySelectorAll("#reviewView .document-library-upload, #reviewView .consent, #reviewView #downloadPdfReview")
      .forEach((element) => element.classList.toggle("hidden", staffEdit));
    if (staffEdit) {
      const signatureGrid = document.querySelector("#reviewView .signature-grid");
      if (signatureGrid && !signatureGrid.querySelector(".staff-signature-note")) {
        const note = document.createElement("p");
        note.className = "muted staff-signature-note";
        note.textContent = formText("HQ / Ejen boleh muat naik tandatangan pemohon dan cop syarikat bagi pihak pelanggan. Fail imej PNG/JPG sahaja, maksimum 4MB.", "HQ / Agents may upload the applicant signature and company stamp on the customer's behalf. PNG/JPG images only, maximum 4MB.");
        signatureGrid.prepend(note);
      }
    }
    $("submitApplication").textContent = staffEdit
      ? formText("Simpan perubahan", "Save changes")
      : formText("Hantar permohonan", "Submit application");
    showOnly("reviewView");
  };

  const fileToDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Fail tidak dapat dibaca."));
    reader.readAsDataURL(file);
  });
  const uploadCustomerFile = async (file, documentType) => {
    const limits = { applicant_signature: 4, company_stamp: 4, supporting_document: 4, company_registration: 4 };
    const max = (limits[documentType] || 4) * 1024 * 1024;
    if (file.size > max) throw new Error("Fail " + file.name + " melebihi had " + (max / 1024 / 1024) + "MB.");
    if (!["image/png","image/jpeg","application/pdf"].includes(file.type)) throw new Error(formText("Format fail tidak disokong: ", "Unsupported file format: ") + file.name);
    const fileBase64 = await fileToDataUrl(file);
    const payload = {
      action: customerState.staffEdit ? "staff_upload" : "upload",
      ...(customerState.staffEdit ? { applicationId: customerState.applicationId } : { token: customerState.token }),
      documentType, fileName: file.name, mimeType: file.type, fileBase64,
    };
    const result = await customerPortalRequest(payload, customerState.staffEdit ? session.access_token : undefined);
    return result.document;
  };

  let backgroundModulePromise = null;
  const ensureBackgroundRemoval = async () => {
    if (window.GeneraliBackgroundRemoval?.process) return window.GeneraliBackgroundRemoval;
    if (!backgroundModulePromise) {
      backgroundModulePromise = import("./background-removal.js?v=20261202c")
        .then(() => window.GeneraliBackgroundRemoval)
        .catch((error) => { backgroundModulePromise = null; throw error; });
    }
    const processor = await backgroundModulePromise;
    if (!processor?.process) throw new Error(formText("Modul AI background remover tidak dapat dimulakan.", "The AI background-removal module could not start."));
    return processor;
  };

  const backgroundUploadState = { applicant_signature: null, company_stamp: null };
  const backgroundPreviewUrls = {};
  const backgroundPreviewHost = (documentType) => $(documentType === "applicant_signature" ? "signaturePreview" : "stampPreview");

  const showBackgroundPreview = (documentType, originalFile, displayFile, processed, statusText) => {
    const host = backgroundPreviewHost(documentType);
    if (!host) return;
    if (backgroundPreviewUrls[documentType]) URL.revokeObjectURL(backgroundPreviewUrls[documentType]);
    host.replaceChildren();
    const previewUrl = URL.createObjectURL(displayFile);
    backgroundPreviewUrls[documentType] = previewUrl;
    const image = document.createElement("img");
    image.className = "bg-remove-image";
    image.alt = documentType === "company_stamp" ? "Pratonton cop syarikat" : "Pratonton tandatangan";
    image.src = previewUrl;
    const caption = document.createElement("small");
    caption.className = "bg-remove-caption";
    caption.textContent = statusText;
    host.append(image, caption);

    const state = { originalFile, displayFile, processed };
    backgroundUploadState[documentType] = state;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary bg-remove-original";
    button.textContent = processed ? "Gunakan imej asal" : "Terus guna imej asal";
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = formText("Memuat naik...", "Uploading...");
      try {
        await uploadCustomerFile(originalFile, documentType);
        state.displayFile = originalFile;
        state.processed = false;
        caption.textContent = formText("Imej asal digunakan dan berjaya dimuat naik.", "Original image used and uploaded successfully.");
        button.remove();
        if (documentType === "applicant_signature") {
          signatureUploaded = true;
          hasSignature = true;
        } else {
          stampUploaded = true;
        }
        notify(formText("Imej asal berjaya dimuat naik.", "Original image uploaded successfully."));
      } catch (error) {
        button.disabled = false;
        button.textContent = processed ? formText("Gunakan imej asal", "Use original image") : formText("Cuba muat naik imej asal", "Try uploading the original image");
        notify(error.message);
      }
    });
    host.append(button);
  };

  const processAndUploadImage = async (file, documentType) => {
    const host = backgroundPreviewHost(documentType);
    if (backgroundPreviewUrls[documentType]) URL.revokeObjectURL(backgroundPreviewUrls[documentType]);
    delete backgroundPreviewUrls[documentType];
    delete backgroundUploadState[documentType];
    if (host) host.textContent = formText("AI sedang menyediakan imej...", "AI is preparing the image...");
    try {
      const processor = await ensureBackgroundRemoval();
      const result = await processor.process(file, (progress) => {
        if (!host) return;
        if (progress.status === "downloading") host.textContent = formText("Muat turun model AI kali pertama: ", "Downloading the AI model for the first time: ") + Math.round(progress.progress || 0) + "%";
        else if (progress.status === "cached") host.textContent = formText("Model AI telah dicache. Sedang memproses imej...", "AI model cached. Processing image...");
        else host.textContent = formText("AI sedang membuang latar belakang...", "AI is removing the background...");
      });
      await uploadCustomerFile(result.file, documentType);
      showBackgroundPreview(documentType, file, result.file, true, "Latar belakang dibuang secara automatik · PNG lutsinar · " + Math.round(result.file.size / 1024) + " KB");
      if (documentType === "applicant_signature") {
        signatureUploaded = true;
        hasSignature = true;
      } else {
        stampUploaded = true;
      }
      notify(documentType === "company_stamp" ? formText("Latar belakang cop berjaya dibuang dan dimuat naik.", "Stamp background removed and uploaded successfully.") : formText("Latar belakang tandatangan berjaya dibuang dan dimuat naik.", "Signature background removed and uploaded successfully."));
    } catch (error) {
      if (!backgroundUploadState[documentType]) showBackgroundPreview(documentType, file, file, false, "AI tidak berjaya. Anda boleh gunakan imej asal.");
      else if (host && !host.querySelector("img")) showBackgroundPreview(documentType, file, file, false, "AI tidak berjaya. Anda boleh gunakan imej asal.");
      throw error;
    }
  };

  const initSignaturePad = () => {
    const canvas = $("signatureCanvas");
    if (!canvas || canvas.dataset.ready) return;
    canvas.dataset.ready = "true";
    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#182033";
    let drawing = false;
    const point = (event) => {
      const rect = canvas.getBoundingClientRect();
      return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
    };
    canvas.addEventListener("pointerdown", (event) => {
      drawing = true; hasSignature = true; canvas.setPointerCapture(event.pointerId);
      const p = point(event); ctx.beginPath(); ctx.moveTo(p.x,p.y);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!drawing) return;
      const p = point(event); ctx.lineTo(p.x,p.y); ctx.stroke();
    });
    ["pointerup","pointercancel","lostpointercapture"].forEach((name) =>
      canvas.addEventListener(name, () => drawing = false)
    );
  };

  const uploadReviewFiles = async () => {
    initSignaturePad();
    if (hasSignature && !signatureUploaded) {
      const canvas = $("signatureCanvas");
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (blob) {
        const file = new File([blob], "applicant-signature.png", { type: "image/png" });
        await uploadCustomerFile(file, "applicant_signature");
        signatureUploaded = true;
      }
    }
    if (!hasSignature && !signatureUploaded) throw new Error(formText("Sila lukis atau muat naik tandatangan pemohon.", "Please draw or upload the applicant signature."));
    if (!stampUploaded) throw new Error(formText("Sila muat naik cop syarikat sebelum menghantar.", "Please upload the company stamp before submitting."));
  };

  const saveCustomer = async () => {
    if (customerState.staffEdit) {
      const result = await customerPortalRequest({
        action: "staff_save",
        applicationId: customerState.applicationId,
        formData: customerState.formData,
        customerEmail: customerState.customerEmail,
        expectedUpdatedAt: customerState.updatedAt,
      }, session.access_token);
      customerState.updatedAt = result.updatedAt;
      return;
    }
    const result = await customerPortalRequest({
      action: "save",
      token: customerState.token,
      formData: customerState.formData,
      customerEmail: customerState.customerEmail,
      expectedUpdatedAt: customerState.updatedAt,
    });
    customerState.updatedAt = result.updatedAt;
  };

  const sendCustomerForSignature = async () => {
    if (!customerState?.staffEdit) return;
    await saveCustomer();
    const result = await customerPortalRequest({ action: "create_correction_link", applicationId: customerState.applicationId }, session.access_token);
    const shortCode = String(result.shortCode || "");
    if (!/^[A-Za-z0-9_-]{16}$/.test(shortCode)) throw new Error(formText("Pautan pendek tidak dapat dijana. Sila cuba semula.", "A secure short link could not be created. Please try again."));
    const customerUrl = new URL(location.pathname, location.origin);
    customerUrl.searchParams.set("l", shortCode);
    const url = customerUrl.toString();
    const message = formText("Sila semak maklumat borang Generali OneForm ", "Please review your Generali OneForm application ") + result.referenceNo + formText(". Lengkapkan tandatangan dan cop syarikat di pautan ini: ", ". Please add the applicant signature and company stamp using this secure link: ") + url;
    try { await navigator.clipboard.writeText(url); } catch (_) {}
    const email = customerState.customerEmail.trim();
    const mailto = email ? "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent("Generali OneForm - Signature and Company Stamp - " + result.referenceNo) + "&body=" + encodeURIComponent(message) : "";
    if (result.emailStatus === "sent") {
      notify(formText("Borang disimpan dan pautan tandatangan/cap berjaya dihantar ke e-mel Customer.", "Form saved and the signature/stamp link was emailed to the customer."));
    } else {
      if (mailto) window.location.href = mailto;
      else window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener");
      notify(formText("Borang disimpan. E-mel automatik belum tersedia; pautan dibuka untuk dihantar secara manual.", "Form saved. Automatic email is unavailable; a manual share draft has been opened."));
    }
    customerState = null; showOnly("dashView"); await loadApplications();
  };

  const pollCustomerSubmission = async (token) => {
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      if (!customerState || customerState.token !== token || $("doneView")?.classList.contains("hidden")) return;
      try {
        const status = await customerPortalRequest({ action: "status", token });
        if (status.pdfReady) {
          const emailText = status.emailStatus === "sent"
            ? formText("E-mel telah dihantar kepada HQ.", "The email has been sent to HQ.")
            : status.emailStatus === "pending_setup"
              ? formText("PDF tersedia, tetapi penghantaran e-mel memerlukan konfigurasi Gmail OAuth.", "The PDF is ready, but email delivery requires Gmail OAuth configuration.")
              : formText("Status e-mel: " + (status.emailStatus || "menunggu"), "Email status: " + (status.emailStatus || "pending"));
          $("doneText").textContent = formText("Permohonan berjaya dihantar. PDF akhir telah dijana.", "Your application was submitted and the final PDF is ready.") + " " + emailText + " " +
            formText("Simpan nombor rujukan untuk semakan seterusnya.", "Keep your reference number for future follow-up.");
          $("downloadPdfDone").classList.remove("hidden");
          return;
        }
        if (status.status === "delivery_failed") {
          $("doneText").textContent = formText("Permohonan diterima, tetapi PDF belum siap. Tekan butang muat turun untuk cuba jana semula.", "Your application was received, but the PDF is not ready. Use the download button to retry generation.");
          $("downloadPdfDone").classList.remove("hidden");
          return;
        }
      } catch (error) {
        console.warn("[Generali OneForm] submission status:", error.message);
      }
    }
    if (customerState?.token === token && !$("doneView")?.classList.contains("hidden")) {
      $("doneText").textContent = formText("Permohonan telah diterima. PDF masih diproses; anda boleh cuba buka semula melalui butang di bawah.", "Your application was received. The PDF is still processing; you can retry using the button below.");
      $("downloadPdfDone").classList.remove("hidden");
    }
  };

  const submitCustomer = async () => {
    if (customerState.staffEdit) {
      await saveCustomer();
      notify(formText("Perubahan berjaya disimpan.", "Changes saved successfully."));
      customerState = null;
      showOnly("dashView");
      await loadApplications();
      return;
    }
    if (!$("confirmAccuracy")?.checked) throw new Error(formText("Sila sahkan pengakuan sebelum menghantar.", "Please confirm the declaration before submitting."));
    await uploadReviewFiles();
    const postSubmitEdit = ["submitted","under_review","approved_by_agent","email_queued","email_sent","delivery_failed","hq_acknowledged","hq_reference_received"].includes(customerState.status);
    if (postSubmitEdit) {
      await saveCustomer();
      $("referenceNo").textContent = customerState.referenceNo;
      $("doneText").textContent = formText("Maklumat, tandatangan dan cop berjaya dikemas kini. PDF akan dikemas kini jika servis PDF tersedia.", "Details, signature and stamp were updated. The PDF will be refreshed if the PDF service is available.");
      $("doneHome").textContent = activeCustomerPack?.token ? formText("Kembali ke senarai borang", "Back to form list") : formText("Utama", "Home");
      $("downloadPdfDone").classList.remove("hidden");
      showOnly("doneView");
      return;
    }
    const result = await customerPortalRequest({
      action: "submit",
      token: customerState.token,
      formData: customerState.formData,
      customerEmail: customerState.customerEmail,
      expectedUpdatedAt: customerState.updatedAt,
    });
    $("referenceNo").textContent = result.referenceNo || customerState.referenceNo;
    customerState.status = "submitted";
    const pdfText = result.processing
      ? formText("Permohonan berjaya dihantar. PDF akhir sedang dijana di latar belakang.", "Your application was submitted. The final PDF is being generated in the background.")
      : result.pdfReady
        ? formText("Permohonan anda berjaya dihantar. PDF akhir telah dijana.", "Your application was submitted and the final PDF is ready.")
        : formText("Permohonan anda berjaya dihantar. PDF akhir sedang diproses.", "Your application was submitted. The final PDF is processing.");
    const emailText = result.processing
      ? formText("Status e-mel akan dikemas kini selepas PDF siap.", "Email status will update after the PDF is ready.")
      : result.emailStatus === "sent"
        ? formText("E-mel telah dihantar kepada HQ.", "The email has been sent to HQ.")
        : result.emailStatus === "pending_setup"
          ? formText("PDF tersedia, tetapi penghantaran e-mel memerlukan konfigurasi Gmail OAuth.", "The PDF is ready, but email delivery requires Gmail OAuth configuration.")
          : formText("Status e-mel: " + (result.emailStatus || "menunggu"), "Email status: " + (result.emailStatus || "pending"));
    $("doneText").textContent = pdfText + " " + emailText + " " + formText("Borang ini telah ditutup daripada mod pengisian. Simpan nombor rujukan untuk semakan seterusnya.", "This form is now closed for editing. Keep your reference number for future follow-up.");
    $("doneHome").textContent = activeCustomerPack?.token ? formText("Kembali ke senarai borang", "Back to form list") : formText("Utama", "Home");
    $("downloadPdfDone").classList.toggle("hidden", !result.pdfReady);
    showOnly("doneView");
    if (result.processing) void pollCustomerSubmission(customerState.token);
  };

  const downloadCustomerPdf = async () => {
    if (!customerState?.token) return;
    const pdfWindow = openPdfLoadingWindow();
    const button = $("downloadPdfDone");
    const originalLabel = button?.textContent || "";
    if (button) { button.disabled = true; button.textContent = formText("Membuka PDF…", "Opening PDF…"); }
    try {
      const result = await customerPortalRequest({ action: "download", token: customerState.token });
      if (pdfWindow && !pdfWindow.closed) pdfWindow.location.replace(result.url);
      else {
        const anchor = document.createElement("a");
        anchor.href = result.url; anchor.target = "_blank"; anchor.rel = "noopener";
        anchor.download = result.fileName || "Generali-OneForm.pdf";
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
      }
    } catch (error) { if (pdfWindow && !pdfWindow.closed) pdfWindow.close(); notify(error.message); }
    finally { if (button) { button.disabled = false; button.textContent = originalLabel; } }
  };

  const showCallbackError = () => {
    const params = new URLSearchParams(location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(location.search);
    const description = params.get("error_description") || query.get("error_description");
    const code = params.get("error_code") || query.get("error_code");
    if (!description && !code) return false;
    authMessage(formText("Pengesahan Google tidak berjaya", "Google authentication failed") + (code ? " (" + code + ")" : "") + ": " +
      String(description || "Sila semak konfigurasi OAuth dan Redirect URLs."), true);
    return true;
  };

  // Auth screens
  $("tabLogin")?.addEventListener("click", () => setMode("login"));
  $("tabSignup")?.addEventListener("click", () => setMode("signup"));
  $("authForm")?.addEventListener("submit", async (event) => {
    event.preventDefault(); authMessage("");
    const email = $("authEmail")?.value.trim();
    const password = $("authPass")?.value || "";
    if (!email || password.length < 8) return authMessage(formText("Masukkan e-mel sah dan kata laluan sekurang-kurangnya 8 aksara.", "Enter a valid email and a password of at least 8 characters."), true);
    const button = $("authSubmit"); if (button) button.disabled = true;
    try {
      if (authMode === "signup") {
        const name = $("authName")?.value.trim();
        if (!name) throw new Error(formText("Sila masukkan nama penuh.", "Please enter your full name."));
        await signup(name, email, password);
      } else await login(email, password);
    } catch (error) { authMessage(error.message, true); }
    finally { if (button) button.disabled = false; }
  });
  $("googleBtn")?.addEventListener("click", async () => {
    if (!validConfig) return authMessage(formText("Konfigurasi Supabase belum lengkap.", "Supabase configuration is incomplete."), true);
    try {
      const { error } = await getSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: cfg.appBaseUrl || (location.origin + location.pathname) }
      });
      if (error) throw error;
    } catch (error) {
      authMessage(formText("Google Sign-In belum berjaya: ", "Google Sign-In failed: ") + error.message + formText(" Jika anda HQ, gunakan log masuk e-mel dan kata laluan.", " If you are HQ, use email and password sign-in."), true);
    }
  });
  $("forgotBtn")?.addEventListener("click", async () => {
    const email = $("authEmail")?.value.trim();
    if (!email) return authMessage(formText("Masukkan e-mel anda dahulu.", "Enter your email address first."));
    try {
      const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email, {
        redirectTo: cfg.appBaseUrl || (location.origin + location.pathname)
      });
      if (error) throw error;
      authMessage(formText("Jika akaun wujud, pautan tetapan semula kata laluan akan dihantar.", "If the account exists, a password-reset link will be sent."));
    } catch (error) { authMessage(error.message, true); }
  });
  ["logoutBtn","pendingLogout"].forEach((id) => $(id)?.addEventListener("click", logout));
  $("pendingRefresh")?.addEventListener("click", async () => { try { await loadProfile(); } catch (e) { notify(e.message); } });
  $("createLink")?.addEventListener("click", createCustomerLink);
  $("linkForm")?.addEventListener("change", () => { pendingCreateKey = null; });
  $("customerEmail")?.addEventListener("input", () => { pendingCreateKey = null; });
  $("copyLink")?.addEventListener("click", async () => {
    const value = $("guestUrl")?.value;
    if (!value) return;
    try { await navigator.clipboard.writeText(value); notify(formText("Pautan disalin.", "Link copied.")); }
    catch (_) { $("guestUrl")?.select(); notify(formText("Sila salin pautan secara manual.", "Please copy the link manually.")); }
  });
  $("inviteHqTeam")?.addEventListener("click", inviteHqTeam);
  $("tabApps")?.addEventListener("click", async () => {
    activeDashboardTab = "apps";
    $("tabApps").setAttribute("aria-selected","true"); $("tabAgents")?.setAttribute("aria-selected","false");
    $("listTitle").textContent = formText("Permohonan", "Applications"); try { await loadApplications(); } catch (e) { notify(e.message); }
  });
  $("tabAgents")?.addEventListener("click", async () => {
    activeDashboardTab = "agents";
    $("tabApps")?.setAttribute("aria-selected","false"); $("tabAgents").setAttribute("aria-selected","true");
    $("listTitle").textContent = formText("Senarai Ejen", "Agent list"); try { await loadAgents(); } catch (e) { notify(e.message); }
  });
  $("tabArchived")?.addEventListener("click", async () => {
    activeDashboardTab = "archive";
    $("listTitle").textContent = formText("Rekod Dipadam", "Deleted Records");
    try { await loadApplications(true); } catch (e) { notify(e.message); }
  });

  // Public customer flow
  $("custContinue")?.addEventListener("click", () => {
    if (!customerState?.editable) return downloadCustomerPdf();
    renderCustomerForm();
    initSignaturePad();
  });
  $("nextStep")?.addEventListener("click", async () => {
    const form = $("dynamicForm");
    if (form && !form.reportValidity()) return;
    if (!validateBizPaPlan()) return;
    try { normalizeFormDataForSchema(customerState.formType, customerState.formData); await saveCustomer(); renderReview(); }
    catch (error) { notify(error.message); }
  });
  $("backForm")?.addEventListener("click", () => showOnly("formView"));
  $("backHome")?.addEventListener("click", async () => {
    if (customerState?.staffEdit) {
      customerState = null;
      showOnly("dashView");
      try { await loadApplications(); } catch (error) { notify(error.message); }
    } else if (customerState?.packContext?.token) {
      await startCustomerPortal(customerState.packContext.token);
    } else showOnly("custHomeView");
  });
  $("saveAndSendCustomer")?.addEventListener("click", async () => {
    const button = $("saveAndSendCustomer"); button.disabled = true;
    try { await sendCustomerForSignature(); }
    catch (error) { notify(error.message); }
    finally { button.disabled = false; }
  });
  $("submitApplication")?.addEventListener("click", async () => {
    const button = $("submitApplication");
    const feedback = $("submitFeedback");
    button.disabled = true;
    if (feedback) {
      feedback.hidden = false;
      feedback.dataset.state = "pending";
      feedback.textContent = formText("Sedang menghantar permohonan dengan selamat. Jangan tutup atau muat semula halaman ini.", "Submitting your application securely. Please do not close or refresh this page.");
    }
    try {
      normalizeFormDataForSchema(customerState.formType, customerState.formData);
      await submitCustomer();
      if (feedback) feedback.hidden = true;
    } catch (error) {
      if (feedback) {
        feedback.hidden = false;
        feedback.dataset.state = "error";
        feedback.textContent = formText("Permohonan belum berjaya dihantar: ", "Your application has not been submitted: ") + error.message + formText(" Sila betulkan perkara ini dan cuba semula.", " Please correct this issue and try again.");
        feedback.focus();
        feedback.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } finally {
      button.disabled = false;
    }
  });
  $("downloadPdfDone")?.addEventListener("click", downloadCustomerPdf);
  $("downloadPdfReview")?.addEventListener("click", () => notify(formText("PDF akhir dijana selepas permohonan dihantar.", "The final PDF is generated after the application is submitted.")));
  $("doneHome")?.addEventListener("click", () => {
    if (activeCustomerPack?.token) { void startCustomerPortal(activeCustomerPack.token); return; }
    history.replaceState(null, "", location.pathname + location.search);
    customerState = null;
    showOnly("authView");
    setMode("login");
  });
  $("clearSignature")?.addEventListener("click", () => {
    const canvas = $("signatureCanvas");
    canvas?.getContext("2d")?.clearRect(0,0,canvas.width,canvas.height);
    hasSignature = false; signatureUploaded = false;
  });
  $("chooseSignature")?.addEventListener("click", () => $("signatureFile")?.click());
  $("signatureFile")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try { await processAndUploadImage(file, "applicant_signature"); }
    catch (error) { notify(error.message); }
  });
  $("stampFile")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try { await processAndUploadImage(file, "company_stamp"); }
    catch (error) { notify(error.message); }
  });
  $("supportFiles")?.addEventListener("change", async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length + uploadedSupport.length > 12) { notify(formText("Maksimum 12 dokumen bagi satu permohonan.", "Maximum 12 documents per application.")); event.target.value = ""; return; }
    const documentType = $("supportDocType")?.value || "other";
    const labels = { prior_policy:"Polisi insurans terdahulu", company_profile:"Company Profile", kdn_license:"Lesen KDN", ssm_certificate:"Dokumen SSM", pikkm_membership:"Keahlian PIKM / PPKKM", financial_statement:"Financial Statements", financial_report:"Financial Reports", other:"Dokumen lain" };
    const host = $("supportFileList");
    for (const file of files) {
      try {
        const uploadedDoc = await uploadCustomerFile(file, documentType);
        uploadedSupport.push(uploadedDoc);
        const line = labels[documentType] + " · " + uploadedDoc.original_filename + " · " + Math.round(uploadedDoc.byte_size / 1024) + " KB · " + uploadedDoc.scan_status;
        const item = window.document.createElement("div"); item.textContent = line; host.appendChild(item);
      } catch (error) { notify(file.name + ": " + error.message); }
    }
    event.target.value = "";
  });
  document.querySelectorAll("[data-signmode]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-signmode]").forEach((item) => item.classList.toggle("active", item === button));
    const upload = button.dataset.signmode === "upload";
    $("signatureCanvas")?.classList.toggle("hidden", upload);
    $("chooseSignature")?.classList.toggle("hidden", !upload);
  }));

  $("langBtn")?.addEventListener("click", async () => {
    applyLanguage(currentLanguage === "ms" ? "en" : "ms");
    if (!$("dashView")?.classList.contains("hidden")) {
      try {
        if (activeDashboardTab === "agents") await loadAgents();
        else await loadApplications(activeDashboardTab === "archive");
      } catch (error) { notify(error.message); }
    }
  });
  $("downloadTemplate")?.addEventListener("click", () => {
    const type = customerState?.formType || $("linkForm")?.value || "PI";
    const template = schemas[type]?.template || ({ PI:"PI-Security-Guards-02-2025.pdf", PL:"Public-Liability-02-2025.pdf", GPA:"Biz-PA-Proposal-12-2025.pdf" })[type];
    const anchor = document.createElement("a");
    anchor.href = "./templates/" + template;
    anchor.download = template;
    anchor.click();
  });

  const start = async () => {
    let savedLanguage = "ms";
    try { savedLanguage = localStorage.getItem("generali_oneform_language") || "ms"; } catch (_) {}
    applyLanguage(savedLanguage);
    if (!validConfig) {
      const note = document.createElement("div");
      note.setAttribute("role","status");
      note.className = "config-warning";
      note.textContent = formText("Konfigurasi Supabase belum lengkap. Pendaftaran dan permohonan tidak boleh digunakan.", "Supabase configuration is incomplete. Registration and applications are unavailable.");
      $("main")?.prepend(note);
      showOnly("authView");
      return;
    }
    const customerToken = customerTokenFromUrl();
    if (customerToken) {
      await startCustomerPortal(customerToken);
      return;
    }
    try {
      if (showCallbackError()) return;
      const client = getSupabaseClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      session = data.session || null;
      if (!session?.access_token) { showOnly("authView"); return; }
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      session.user = userData.user;
      saveSession(session);
      await loadProfile();
    } catch (error) {
      console.error("[Generali OneForm] auth initialization:", error);
      showOnly("authView");
      authMessage(formText("Sesi tidak dapat dipulihkan. ", "The session could not be restored. ") + error.message, true);
    }
  };
  setMode("login");
  start();
})();
