(() => {
  const STORAGE_KEY = "printx_android_proto_v1";

  const SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

  const DEFAULT_STATE = () => ({
    settings: {
      shopName: "PrintX",
      bwPrice: 2.0,
      colorPrice: 10.0,
      duplexDiscount: 10,
      a3Multiplier: 2.0,
      stapleFee: 5.0,
      spiralFee: 40.0,
      currency: "INR"
    },
    catalog: [
      { id: 1, name: "Photocopy (B&W)", price: 2.0 },
      { id: 2, name: "Color Copy", price: 10.0 },
      { id: 3, name: "Lamination", price: 30.0 },
      { id: 4, name: "Document Scan", price: 10.0 },
      { id: 5, name: "Spiral Binding", price: 50.0 },
      { id: 6, name: "Passport Photo", price: 60.0 }
    ],
    jobs: [],
    serviceEntries: []
  });

  let state = loadState();
  let selectedMode = "BW";
  let toastTimer;

  function loadState() {
    const def = DEFAULT_STATE();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...def,
          ...parsed,
          settings: { ...def.settings, ...(parsed.settings || {}) },
          catalog: Array.isArray(parsed.catalog) ? parsed.catalog : def.catalog,
          jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
          serviceEntries: Array.isArray(parsed.serviceEntries) ? parsed.serviceEntries : []
        };
      }
    } catch (_) {}
    return def;
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function sym() {
    return SYMBOLS[state.settings.currency] || "₹";
  }

  function money(n) {
    return `${sym()}${Number(n || 0).toFixed(2)}`;
  }

  function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function todayKey() {
    return localDateKey();
  }

  function nowLabel() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${localDateKey(d)} ${hh}:${mm}`;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function switchTab(tab) {
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    const view = document.getElementById(`view-${tab}`);
    const nav = document.querySelector(`.nav-item[data-tab="${tab}"]`);
    if (view) view.classList.add("active");
    if (nav) nav.classList.add("active");
    document.getElementById("screen").scrollTop = 0;
  }

  function calcJobTotal(pages, mode, paper, sides, binding) {
    let rate = mode === "COLOR" ? state.settings.colorPrice : state.settings.bwPrice;
    if (paper === "A3") rate *= Math.max(1, Number(state.settings.a3Multiplier ?? 2));
    let total = pages * rate;
    if (sides === "TWO_SIDED" && pages >= 2) {
      total *= (1 - Math.max(0, Math.min(90, Number(state.settings.duplexDiscount ?? 10))) / 100);
    }
    if (binding === "STAPLE") total += Math.max(0, Number(state.settings.stapleFee ?? 5));
    if (binding === "SPIRAL") total += Math.max(0, Number(state.settings.spiralFee ?? 40));
    return Number(total.toFixed(2));
  }

  function updateCostPreview() {
    const pages = Math.max(1, parseInt(document.getElementById("job-pages").value, 10) || 1);
    const paper = document.getElementById("job-paper").value;
    const sides = document.getElementById("job-sides").value;
    const binding = document.getElementById("job-binding").value;
    document.getElementById("cost-preview").textContent = money(calcJobTotal(pages, selectedMode, paper, sides, binding));
  }

  function render() {
    document.getElementById("shop-title").textContent = state.settings.shopName || "PrintX";
    document.getElementById("currency-badge").textContent = `${state.settings.currency} ${sym()}`;

    const today = todayKey();
    const todayJobs = state.jobs.filter(j => j.ts.startsWith(today));
    const todaySvcs = state.serviceEntries.filter(s => s.ts.startsWith(today));
    const todayPrintRev = todayJobs.reduce((a, b) => a + b.total, 0);
    const todaySvcRev = todaySvcs.reduce((a, b) => a + b.amount, 0);
    const todayPages = todayJobs.reduce((a, b) => a + b.pages, 0);

    document.getElementById("kpi-today-total").textContent = money(todayPrintRev + todaySvcRev);
    document.getElementById("kpi-today-jobs").textContent = todayJobs.length;
    document.getElementById("kpi-today-pages").textContent = `${todayPages} pages`;
    document.getElementById("kpi-print-rev").textContent = money(todayPrintRev);
    document.getElementById("kpi-service-rev").textContent = money(todaySvcRev);
    document.getElementById("kpi-service-count").textContent = `${todaySvcs.length} sales`;

    // Recent activity
    const combined = [
      ...state.jobs.map(j => ({ kind: "PRINT", title: j.doc, sub: `${j.printer} · ${j.pages} pg · ${j.mode === "COLOR" ? "COLOR" : "B&W"}`, amount: j.total, ts: j.ts })),
      ...state.serviceEntries.map(s => ({ kind: "SERVICE", title: s.name, sub: s.ts, amount: s.amount, ts: s.ts }))
    ].sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 6);

    document.getElementById("recent-count").textContent = `${combined.length} ${combined.length === 1 ? "item" : "items"}`;
    const recentEl = document.getElementById("recent-list");
    recentEl.innerHTML = combined.length
      ? combined.map(item => `
        <div class="row-item">
          <div class="row-meta">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.sub)}</span>
          </div>
          <span class="price">${money(item.amount)}</span>
        </div>`).join("")
      : `<div class="empty">No activity yet. Tap <strong>+ Add Print Job</strong> or <strong>Simulate Job</strong>.</div>`;

    // Print jobs list
    document.getElementById("jobs-count").textContent = `${state.jobs.length}`;
    const jobsEl = document.getElementById("jobs-list");
    jobsEl.innerHTML = state.jobs.length
      ? state.jobs.map(j => `
        <div class="row-item">
          <div class="row-meta">
            <strong>${escapeHtml(j.doc)}</strong>
            <span>${escapeHtml(j.printer)} · ${j.pages} pg · ${j.ts}</span>
          </div>
          <div class="row-actions">
            <button class="badge-btn ${j.mode === "COLOR" ? "color" : ""}" data-toggle-job="${j.id}">${j.mode === "COLOR" ? "COLOR" : "B&W"}</button>
            <span class="price">${money(j.total)}</span>
            <button class="del-btn" data-del-job="${j.id}" aria-label="Delete">×</button>
          </div>
        </div>`).join("")
      : `<div class="empty">No print jobs logged yet.</div>`;

    // Service tiles
    document.getElementById("service-chips").innerHTML = state.catalog.map(s => `
      <button class="svc-tile" data-add-svc="${s.id}">
        <strong>${escapeHtml(s.name)}</strong>
        <span>+ ${money(s.price)}</span>
      </button>`).join("");

    // Service sales list
    document.getElementById("services-count").textContent = `${state.serviceEntries.length}`;
    const svcEl = document.getElementById("services-list");
    svcEl.innerHTML = state.serviceEntries.length
      ? state.serviceEntries.map(s => `
        <div class="row-item">
          <div class="row-meta">
            <strong>${escapeHtml(s.name)}</strong>
            <span>${s.ts}</span>
          </div>
          <div class="row-actions">
            <span class="price">${money(s.amount)}</span>
            <button class="del-btn" data-del-svc="${s.id}" aria-label="Delete">×</button>
          </div>
        </div>`).join("")
      : `<div class="empty">Tap any service above to log a sale instantly.</div>`;

    // Reports
    const allPrintRev = state.jobs.reduce((a, b) => a + b.total, 0);
    const allSvcRev = state.serviceEntries.reduce((a, b) => a + b.amount, 0);
    const bwPages = state.jobs.filter(j => j.mode !== "COLOR").reduce((a, b) => a + b.pages, 0);
    const colorPages = state.jobs.filter(j => j.mode === "COLOR").reduce((a, b) => a + b.pages, 0);

    document.getElementById("rep-total").textContent = money(allPrintRev + allSvcRev);
    document.getElementById("rep-bw-pages").textContent = bwPages;
    document.getElementById("rep-bw-rate").textContent = `@ ${money(state.settings.bwPrice)} / pg`;
    document.getElementById("rep-color-pages").textContent = colorPages;
    document.getElementById("rep-color-rate").textContent = `@ ${money(state.settings.colorPrice)} / pg`;
    document.getElementById("rep-services-rev").textContent = money(allSvcRev);
    document.getElementById("rep-services-total").textContent = `${state.serviceEntries.length} entries`;

    // Settings inputs
    document.getElementById("set-shop").value = state.settings.shopName;
    document.getElementById("set-bw").value = state.settings.bwPrice;
    document.getElementById("set-color").value = state.settings.colorPrice;
    document.getElementById("set-duplex").value = state.settings.duplexDiscount ?? 10;
    document.getElementById("set-a3").value = state.settings.a3Multiplier ?? 2;
    document.getElementById("set-staple").value = state.settings.stapleFee ?? 5;
    document.getElementById("set-spiral").value = state.settings.spiralFee ?? 40;
    document.getElementById("set-currency").value = state.settings.currency;

    // Update dynamic dropdown labels on Log Print Job form
    const a3Opt = document.querySelector('#job-paper option[value="A3"]');
    if (a3Opt) a3Opt.textContent = `A3 (${state.settings.a3Multiplier ?? 2}×)`;
    const stOpt = document.querySelector('#job-binding option[value="STAPLE"]');
    if (stOpt) stOpt.textContent = `Staple (+${money(state.settings.stapleFee ?? 5)})`;
    const spOpt = document.querySelector('#job-binding option[value="SPIRAL"]');
    if (spOpt) spOpt.textContent = `Spiral Binding (+${money(state.settings.spiralFee ?? 40)})`;

    updateCostPreview();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // Event wiring
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-go]").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.go));
  });

  document.querySelectorAll(".seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedMode = btn.dataset.mode;
      updateCostPreview();
    });
  });

  ["job-pages", "job-paper", "job-sides", "job-binding"].forEach(id => {
    document.getElementById(id).addEventListener("input", updateCostPreview);
    document.getElementById(id).addEventListener("change", updateCostPreview);
  });

  document.getElementById("print-form").addEventListener("submit", e => {
    e.preventDefault();
    const doc = document.getElementById("job-doc").value.trim();
    const printer = document.getElementById("job-printer").value.trim() || "Default Printer";
    const pages = Math.max(1, parseInt(document.getElementById("job-pages").value, 10) || 1);
    const paper = document.getElementById("job-paper").value;
    const sides = document.getElementById("job-sides").value;
    const binding = document.getElementById("job-binding").value;
    const rate = selectedMode === "COLOR" ? state.settings.colorPrice : state.settings.bwPrice;
    state.jobs.unshift({
      id: Date.now(),
      doc,
      printer,
      pages,
      mode: selectedMode,
      paper,
      sides,
      binding,
      rate,
      total: calcJobTotal(pages, selectedMode, paper, sides, binding),
      ts: nowLabel()
    });
    saveState();
    document.getElementById("job-doc").value = "";
    document.getElementById("job-pages").value = "1";
    document.getElementById("job-paper").value = "A4";
    document.getElementById("job-sides").value = "ONE_SIDED";
    document.getElementById("job-binding").value = "NONE";
    render();
    showToast("Print job added");
  });

  document.getElementById("btn-demo-job").addEventListener("click", () => {
    const samples = [
      { doc: "Assignment_Final.pdf", printer: "HP LaserJet", pages: 6, mode: "BW" },
      { doc: "Poster_A4.png", printer: "Epson EcoTank", pages: 2, mode: "COLOR" },
      { doc: "Invoice_Copy.pdf", printer: "Canon LBP", pages: 3, mode: "BW" }
    ];
    const pick = samples[Math.floor(Math.random() * samples.length)];
    const rate = pick.mode === "COLOR" ? state.settings.colorPrice : state.settings.bwPrice;
    state.jobs.unshift({
      id: Date.now(),
      doc: pick.doc,
      printer: pick.printer,
      pages: pick.pages,
      mode: pick.mode,
      rate,
      total: Number((pick.pages * rate).toFixed(2)),
      ts: nowLabel()
    });
    saveState();
    render();
    showToast(`Simulated ${pick.doc}`);
  });

  document.getElementById("jobs-list").addEventListener("click", e => {
    const toggleId = e.target.dataset.toggleJob;
    const delId = e.target.dataset.delJob;
    if (toggleId) {
      const job = state.jobs.find(j => String(j.id) === toggleId);
      if (job) {
        job.mode = job.mode === "COLOR" ? "BW" : "COLOR";
        job.rate = job.mode === "COLOR" ? state.settings.colorPrice : state.settings.bwPrice;
        job.total = calcJobTotal(job.pages, job.mode, job.paper || "A4", job.sides || "ONE_SIDED", job.binding || "NONE");
        saveState();
        render();
      }
    } else if (delId) {
      state.jobs = state.jobs.filter(j => String(j.id) !== delId);
      saveState();
      render();
      showToast("Job removed");
    }
  });

  document.getElementById("service-chips").addEventListener("click", e => {
    const tile = e.target.closest("[data-add-svc]");
    if (!tile) return;
    const svc = state.catalog.find(s => String(s.id) === tile.dataset.addSvc);
    if (!svc) return;
    state.serviceEntries.unshift({
      id: Date.now(),
      name: svc.name,
      amount: svc.price,
      ts: nowLabel()
    });
    saveState();
    render();
    showToast(`Recorded ${svc.name}`);
  });

  document.getElementById("custom-service-form").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("custom-svc-name").value.trim();
    const price = Math.max(0, parseFloat(document.getElementById("custom-svc-price").value) || 0);
    if (!name) return;
    state.catalog.push({ id: Date.now(), name, price });
    saveState();
    render();
    document.getElementById("custom-svc-name").value = "";
    document.getElementById("custom-svc-price").value = "";
    showToast(`Added ${name}`);
  });

  document.getElementById("services-list").addEventListener("click", e => {
    const delId = e.target.dataset.delSvc;
    if (delId) {
      state.serviceEntries = state.serviceEntries.filter(s => String(s.id) !== delId);
      saveState();
      render();
      showToast("Service removed");
    }
  });

  document.getElementById("settings-form").addEventListener("submit", e => {
    e.preventDefault();
    state.settings = {
      shopName: document.getElementById("set-shop").value.trim() || "PrintX",
      bwPrice: Math.max(0, parseFloat(document.getElementById("set-bw").value) || 0),
      colorPrice: Math.max(0, parseFloat(document.getElementById("set-color").value) || 0),
      duplexDiscount: Math.max(0, Math.min(90, parseFloat(document.getElementById("set-duplex").value) || 0)),
      a3Multiplier: Math.max(1, Math.min(10, parseFloat(document.getElementById("set-a3").value) || 2)),
      stapleFee: Math.max(0, parseFloat(document.getElementById("set-staple").value) || 0),
      spiralFee: Math.max(0, parseFloat(document.getElementById("set-spiral").value) || 0),
      currency: document.getElementById("set-currency").value
    };
    saveState();
    render();
    showToast("Settings saved");
  });

  function csvCell(val) {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  }

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const rows = ["Type,Timestamp,Item,Details,Pages,Mode,Amount"];
    state.jobs.forEach(j => rows.push(["PRINT", j.ts, j.doc, j.printer, j.pages, j.mode, j.total.toFixed(2)].map(csvCell).join(",")));
    state.serviceEntries.forEach(s => rows.push(["SERVICE", s.ts, s.name, "Counter", 1, "SERVICE", s.amount.toFixed(2)].map(csvCell).join(",")));
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `printx-android-report-${todayKey()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("CSV exported");
  });

  document.getElementById("btn-clear-data").addEventListener("click", () => {
    if (!confirm("Reset all local prototype data?")) return;
    state = DEFAULT_STATE();
    saveState();
    render();
    showToast("Data reset");
  });

  render();
})();
