/* ---------- Utilities ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showToast(msg, type = "ok") {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.style.background = type === "error" ? "#ef4444" : type === "warn" ? "#f59e0b" : "#111827";
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function getLS(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function setLS(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

/* ---------- Auth (Login/Signup toggle + demo handling) ---------- */
(function authInit(){
  const loginTab = $("#login-tab");
  const signupTab = $("#signup-tab");
  const loginForm = $("#login-form");
  const signupForm = $("#signup-form");

  if (loginTab && signupTab) {
    loginTab.addEventListener("click", () => {
      loginTab.classList.add("active"); signupTab.classList.remove("active");
      loginForm.classList.remove("hidden"); signupForm.classList.add("hidden");
    });
    signupTab.addEventListener("click", () => {
      signupTab.classList.add("active"); loginTab.classList.remove("active");
      signupForm.classList.remove("hidden"); loginForm.classList.add("hidden");
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      // Demo-only: pretend login success & redirect
      showToast("Welcome back!");
      setTimeout(()=> window.location.href = "index.html", 500);
    });
  }
  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const pass = $("#signup-password").value.trim();
      const confirm = $("#signup-confirm").value.trim();
      if (pass !== confirm) {
        showToast("Passwords do not match", "error");
        return;
      }
      showToast("Account created!");
      setTimeout(()=> window.location.href = "index.html", 500);
    });
  }
})();

/* ---------- Seed data (first run) ---------- */
(function seedDataOnce(){
  const seeded = getLS("__seeded__", false);
  if (!seeded) {
    const demo = [
      { name: "Groceries", category: "Food", amount: 120, date: "2025-08-01" },
      { name: "Taxi", category: "Transport", amount: 35, date: "2025-08-03" },
      { name: "Electricity Bill", category: "Bills", amount: 80, date: "2025-08-05" },
      { name: "Movie", category: "Entertainment", amount: 15, date: "2025-08-07" },
      { name: "Shoes", category: "Shopping", amount: 60, date: "2025-08-10" }
    ];
    if (!getLS("expenses", null)) setLS("expenses", demo);
    setLS("__seeded__", true);
  }
})();

/* ---------- Add Expense Page ---------- */
(function addExpenseInit(){
  const form = $("#add-expense-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#exp-name").value.trim();
    const category = $("#exp-category").value;
    const amount = parseFloat($("#exp-amount").value);
    const date = $("#exp-date").value;

    if (!name || !category || !date || !(amount >= 0)) {
      showToast("Please fill all fields correctly.", "warn");
      return;
    }
    const expenses = getLS("expenses", []);
    expenses.push({ name, category, amount, date });
    setLS("expenses", expenses);
    form.reset();
    showToast("Expense saved!");
  });
})();

/* ---------- Upload Page (drag & drop + status) ---------- */
(function uploadInit(){
  const box = $("#uploadBox");
  const fileInput = $("#invoiceInput");
  const status = $("#uploadStatus");
  if (!box || !fileInput) return;

  function setStatus(text, ok = true) {
    if (!status) return;
    status.textContent = text;
    status.style.color = ok ? "#111827" : "#ef4444";
  }

  function handleFiles(files) {
    if (!files || !files.length) return;
    const f = files[0];
    if (f.size > 15 * 1024 * 1024) { // 15MB
      setStatus("File too large (max 15MB).", false);
      showToast("File too large.", "error");
      return;
    }
    const invoices = getLS("invoices", []);
    invoices.push({ name: f.name, size: f.size, type: f.type, date: new Date().toISOString() });
    setLS("invoices", invoices);
    setStatus(`Uploaded: ${f.name} (${Math.round(f.size/1024)} KB)`);
    showToast("Invoice uploaded!");
  }

  fileInput.addEventListener("change", (e) => handleFiles(e.target.files));

  ["dragenter","dragover"].forEach(ev => {
    box.addEventListener(ev, (e)=>{ e.preventDefault(); e.stopPropagation(); box.classList.add("dragover"); });
  });
  ["dragleave","drop"].forEach(ev => {
    box.addEventListener(ev, (e)=>{ e.preventDefault(); e.stopPropagation(); box.classList.remove("dragover"); });
  });
  box.addEventListener("drop", (e)=> handleFiles(e.dataTransfer.files));
})();

/* ---------- Reports (render + export) ---------- */
(function reportsInit(){
  const tbody = $("#reportBody");
  const totalEl = $("#reportTotal");
  if (!tbody) return;

  function render() {
    const expenses = getLS("expenses", []);
    tbody.innerHTML = "";
    let total = 0;
    expenses.forEach((ex) => {
      total += Number(ex.amount) || 0;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${ex.date}</td>
        <td>${ex.name}</td>
        <td>${ex.category}</td>
        <td class="text-right">$${Number(ex.amount).toFixed(2)}</td>
      `;
      tbody.appendChild(tr);
    });
    totalEl.textContent = `$${total.toFixed(2)}`;
  }

  render();

  const btnCSV = $("#btnExportCSV");
  const btnPDF = $("#btnExportPDF");

  if (btnCSV) {
    btnCSV.addEventListener("click", () => {
      const expenses = getLS("expenses", []);
      const csvRows = [
        ["Date","Expense","Category","Amount"],
        ...expenses.map(e => [e.date, e.name, e.category, e.amount])
      ];
      const csv = csvRows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "fintrack_report.csv"; a.click();
      URL.revokeObjectURL(url);
      showToast("CSV exported");
    });
  }
  if (btnPDF) {
    btnPDF.addEventListener("click", () => {
      // Use browser Print -> Save as PDF for zero dependencies
      window.print();
      showToast("Use Print dialog to save as PDF");
    });
  }
})();

/* ---------- Dashboard Charts (from saved expenses) ---------- */
(function chartsInit(){
  const lineEl = document.getElementById("lineChart");
  const pieEl = document.getElementById("pieChart");
  if (!lineEl && !pieEl) return;

  const expenses = getLS("expenses", []);

  // Build monthly totals for last 6 months
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`, label: d.toLocaleString(undefined, { month: 'short' }) });
  }
  const monthTotals = months.map(m => {
    const sum = expenses
      .filter(e => (e.date || "").startsWith(m.key))
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    return sum;
  });

  // Category totals
  const catMap = {};
  expenses.forEach(e => { catMap[e.category] = (catMap[e.category] || 0) + (Number(e.amount) || 0); });
  const catLabels = Object.keys(catMap).length ? Object.keys(catMap) : ["Food","Transport","Bills","Shopping","Entertainment","Other"];
  const catValues = Object.keys(catMap).length ? Object.values(catMap) : [250,120,180,90,60,40];

  if (lineEl && window.Chart) {
    new Chart(lineEl, {
      type: "line",
      data: {
        labels: months.map(m => m.label),
        datasets: [{
          label: "Expenses ($)",
          data: monthTotals,
          borderWidth: 3,
          borderColor: "#635bff",
          pointRadius: 3,
          fill: false,
          tension: 0.35
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { callback: v => `$${v}` } }
        }
      }
    });
  }
  if (pieEl && window.Chart) {
    new Chart(pieEl, {
      type: "doughnut",
      data: {
        labels: catLabels,
        datasets: [{ data: catValues }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } },
        cutout: "60%"
      }
    });
  }

  // Simple "AI" insight demo
  const insights = document.getElementById("insights");
  if (insights) {
    const last = monthTotals.at(-1) || 0;
    const prev  = monthTotals.at(-2) || 0;
    const pct = prev ? Math.round(((last - prev) / prev) * 100) : 0;
    const dir = pct >= 0 ? "increased" : "decreased";
    insights.textContent = prev ? `📊 This month has ${dir} by ${Math.abs(pct)}% vs last month.` : `📊 Start adding expenses to see insights.`;
  }
})();

/* ---------- Auto Categorization + Voice Input ---------- */
function autoCategorize(text) {
  const t = text.toLowerCase();
  if (t.includes("food") || t.includes("dinner") || t.includes("lunch") || t.includes("snack")) return "Food";
  if (t.includes("taxi") || t.includes("bus") || t.includes("uber") || t.includes("train")) return "Transport";
  if (t.includes("bill") || t.includes("electricity") || t.includes("water") || t.includes("phone")) return "Bills";
  if (t.includes("movie") || t.includes("netflix") || t.includes("game")) return "Entertainment";
  if (t.includes("shop") || t.includes("clothes") || t.includes("shoes")) return "Shopping";
  return "Other";
}

// Voice Input
(function voiceInit(){
  const voiceBtn = document.getElementById("voiceBtn");
  const status = document.getElementById("voiceStatus");
  const expName = document.getElementById("exp-name");
  const expAmount = document.getElementById("exp-amount");
  const expCategory = document.getElementById("exp-category");

  if (!voiceBtn) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    status.textContent = "❌ Voice not supported";
    return;
  }

  const recog = new SpeechRecognition();
  recog.lang = "en-IN";
  recog.continuous = false;
  recog.interimResults = false;

  voiceBtn.addEventListener("click", () => {
    recog.start();
    status.textContent = "🎙️ Listening...";
  });

  recog.onresult = (e) => {
    const speech = e.results[0][0].transcript;
    status.textContent = "✅ Heard: " + speech;
    expName.value = speech;

    // Extract numbers
    const amtMatch = speech.match(/\d+/);
    if (amtMatch) expAmount.value = amtMatch[0];

    // Auto category
    expCategory.value = autoCategorize(speech);
  };

  recog.onerror = () => status.textContent = "⚠️ Try again";
})();
