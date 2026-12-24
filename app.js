/* SSC 2027 - 100 Days Action Plan Web App */
const STORAGE_KEY = "ssc2027_action_plan_v1";
const MAX_MARKS = 20;

const SUBJECTS = [
  { key: "TELUGU", name: "TELUGU", short: "TEL", maxST: 9 },
  { key: "HINDI (L2)", name: "HINDI (L2)", short: "HIN", maxST: 8 },
  { key: "ENGLISH", name: "ENGLISH", short: "ENG", maxST: 7 },
  { key: "MATHEMATICS", name: "MATHEMATICS", short: "MAT", maxST: 9 },
  { key: "PHYSICAL SCIENCE", name: "PHYSICAL SCIENCE", short: "PHY", maxST: 7 },
  { key: "BIOLOGICAL SCIENCE", name: "BIOLOGICAL SCIENCE", short: "BIO", maxST: 5 },
  { key: "SOCIAL STUDIES", name: "SOCIAL STUDIES", short: "SOC", maxST: 9 }
];

const DEFAULT_STUDENTS = [
  "Ch.Alekhya", "M.Likhitha", "V.Manisha", "D.Nitya", "SK.Rizwana",
  "Ch.Srilakshmi", "K.Pravallika", "N.Pravitha", "M.Ajay kumar", "K.Akhil karthik",
  "D.Nagamanikanta", "A.Prathyush", "G.prem akhil", "G.Rajesh", "A.Santhosh",
  "V.Y.S.Rajasekhar", "A.Shyam Kishore", "K.Yeswanth", "G.Ashok"
];

const DEFAULT_DATES = {
  1: "2026-12-07",
  2: "2026-12-14",
  3: "2026-12-21",
  4: "2026-12-28",
  5: "2027-01-18",
  6: "2027-01-25",
  7: "2027-02-01",
  8: "2027-02-22",
  9: "2027-03-08"
};

// Exact holiday rows from Sheet 1 (1. Daily Slip Test Log)
const HOLIDAYS = [
  { date: "2026-12-06", label: "— SUNDAY (Holiday) —" },
  { date: "2026-12-12", label: "— 2nd SATURDAY (Holiday) —" },
  { date: "2026-12-13", label: "— SUNDAY (Holiday) —" },
  { date: "2026-12-20", label: "— SUNDAY (Holiday) —" },
  { date: "2026-12-25", label: "— CHRISTMAS (Holiday) —" },
  { date: "2026-12-27", label: "— SUNDAY (Holiday) —" },
  { date: "2027-01-03", label: "— SUNDAY (Holiday) —" },
  { date: "2027-01-09", label: "— 2nd SATURDAY (Holiday) —" },
  { date: "2027-01-10", label: "— SUNDAY (Holiday) —" },
  { date: "2027-01-11", label: "— SELF STUDY @ HOME —" },
  { date: "2027-01-12", label: "— SELF STUDY @ HOME —" },
  { date: "2027-01-13", label: "— SELF STUDY @ HOME —" },
  { date: "2027-01-14", label: "— BHOGI (Holiday) —" },
  { date: "2027-01-15", label: "— SANKRANTI (Holiday) —" },
  { date: "2027-01-16", label: "— KANUMA (Holiday) —" },
  { date: "2027-01-17", label: "— SUNDAY (Holiday) —" },
  { date: "2027-01-24", label: "— SUNDAY (Holiday) —" },
  { date: "2027-01-26", label: "— REPUBLIC DAY (Holiday) —" },
  { date: "2027-01-27", label: "— SCHOOL ANNUAL DAY (Holiday) —" },
  { date: "2027-01-31", label: "— SUNDAY (Holiday) —" },
  { date: "2027-02-07", label: "— SUNDAY (Holiday) —" },
  { date: "2027-02-13", label: "— 2nd SATURDAY (Holiday) —" },
  { date: "2027-02-14", label: "— SUNDAY (Holiday) —" },
  { date: "2027-02-21", label: "— SUNDAY (Holiday) —" },
  { date: "2027-02-28", label: "— SUNDAY (Holiday) —" },
  { date: "2027-03-06", label: "— MAHA SIVA RATRI (Holiday) —" },
  { date: "2027-03-07", label: "— SUNDAY (Holiday) —" },
  { date: "2027-03-10", label: "— RAMZAN (Holiday) —" },
  { date: "2027-03-13", label: "— 2nd SATURDAY (Holiday) —" },
  { date: "2027-03-14", label: "— SUNDAY (Holiday) —" }
];

function createDefaultState() {
  const tests = {};
  SUBJECTS.forEach((s) => {
    tests[s.key] = {};
    for (let i = 1; i <= s.maxST; i++) {
      tests[s.key][i] = { date: "", marks: {} };
    }
  });
  // Pre-fill example data from user's Image 2 (TELUGU ST-1 only)
  tests["TELUGU"][1] = {
    date: "2026-12-07",
    marks: {
      0: "19",
      1: "18",
      2: "15",
      3: "AB",
      4: "12",
      5: "6",
      6: "5"
    }
  };

  return {
    school: {
      name: "ZPHS Madugula",
      udise: "28170301007"
    },
    notes: "• Strongest Subject: \n• Subject Needing Immediate Focus (High Blooming Stars): \n• Action Plan for Next Slip Test: ",
    students: [...DEFAULT_STUDENTS],
    tests
  };
}

let state = loadState();
let activeSubject = "TELUGU";
let activeST = 1;
let gradeScope = "all"; // "all" or "1".."9"

// Draft editing state for Save / Cancel / Edit workflow
let isEditing = false;
let isDirty = false;
let draftDate = "";
let draftMarks = {};
let draftErrors = {}; // idx -> error message string

function cloneMarks(obj) {
  return JSON.parse(JSON.stringify(obj || {}));
}

function getSavedTest(subjectKey, stNum) {
  return state.tests[subjectKey]?.[stNum] || { date: "", marks: {} };
}

function loadDraftForCurrentST() {
  const saved = getSavedTest(activeSubject, activeST);
  const stats = computeSTStats(activeSubject, activeST);
  draftDate = saved.date || "";
  draftMarks = cloneMarks(saved.marks);
  draftErrors = {};
  isDirty = false;
  // If already saved (has marks/AB), open locked with Edit button; if empty, open ready to edit
  isEditing = !stats.hasActivity;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.tests || !parsed.students) return createDefaultState();

    // One-time cleanup: remove old pre-filled DEFAULT_DATES from empty STs
    // (never touches STs that have any marks/AB entered)
    if (!localStorage.getItem("ssc2027_cleared_default_dates_v1")) {
      SUBJECTS.forEach((s) => {
        for (let i = 1; i <= s.maxST; i++) {
          const t = parsed.tests[s.key]?.[i];
          if (t && Object.keys(t.marks || {}).length === 0 && t.date === DEFAULT_DATES[i]) {
            t.date = "";
          }
        }
      });
      localStorage.setItem("ssc2027_cleared_default_dates_v1", "1");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(msg, type = "info") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast toast-${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 3200);
}

function showImportStatus(msg, type = "info") {
  const banner = document.getElementById("importStatusBanner");
  if (!banner) return;
  banner.textContent = msg;
  banner.className = `inline-alert inline-alert-${type}`;
}

// Strict validator: allows blank (pending), AB/ab, or numeric value strictly between 0 and 20
function validateRawMark(val) {
  if (val === undefined || val === null) return { valid: true, type: "empty", normalized: "" };
  const s = String(val).trim();
  if (s === "") return { valid: true, type: "empty", normalized: "" };
  if (s.toUpperCase() === "AB") return { valid: true, type: "ab", normalized: "AB" };
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (num < 0) return { valid: false, error: "Marks cannot be less than 0." };
    if (num > MAX_MARKS) return { valid: false, error: `Marks cannot be more than ${MAX_MARKS}.` };
    return { valid: true, type: "num", value: num, normalized: String(num) };
  }
  return { valid: false, error: `Enter marks (0–${MAX_MARKS}) or AB only.` };
}

function parseDMYToISO(str) {
  if (!str) return "";
  const s = str.trim();
  if (s === "") return "";
  const m = s.match(/^(\d{2})[-\/\s.](\d{2})[-\/\s.](\d{4})$/);
  if (!m) return null;
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2000 || yyyy > 2100) return null;
  const d = new Date(yyyy, mm - 1, dd);
  if (d.getFullYear() !== yyyy || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function formatDateDMY(iso) {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function parseMark(val) {
  if (val === undefined || val === null) return { type: "empty" };
  const s = String(val).trim().toUpperCase();
  if (s === "") return { type: "empty" };
  if (s === "AB") return { type: "ab" };
  const num = Number(s);
  if (!Number.isNaN(num) && num >= 0 && num <= MAX_MARKS) {
    return { type: "num", value: num };
  }
  return { type: "empty" };
}

function getTestCategory(num) {
  if (num >= 17) return { label: "Shining Stars", cls: "badge-shining" };
  if (num >= 10) return { label: "Raising Stars", cls: "badge-rising" };
  return { label: "Blooming Stars", cls: "badge-blooming" };
}

// Compute stats for one Slip Test
function computeSTStats(subjectKey, stNum) {
  const test = state.tests[subjectKey]?.[stNum] || { date: "", marks: {} };
  const total = state.students.length;
  let completed = 0;
  let absent = 0;
  let pending = 0;
  let blooming = 0;
  let raising = 0;
  let shining = 0;

  for (let idx = 0; idx < total; idx++) {
    const p = parseMark(test.marks[idx]);
    if (p.type === "ab") {
      absent++;
    } else if (p.type === "num") {
      completed++;
      if (p.value <= 9) blooming++;
      else if (p.value <= 16) raising++;
      else shining++;
    } else {
      pending++;
    }
  }

  return {
    subject: subjectKey,
    stNum,
    label: `ST-${stNum}`,
    date: test.date,
    total,
    completed,
    pending,
    absent,
    blooming,
    raising,
    shining,
    hasActivity: completed > 0 || absent > 0
  };
}

// Compute student's percentage per subject and overall Grade from Image 3
// scope: "all" (cumulative across all conducted STs) or numeric string "1".."9" (single ST round)
function computeStudentGrades(studentIdx, scope = "all") {
  const subjectPcts = {};
  const subjectTests = {};
  const pctValues = [];
  let failCount = 0;

  SUBJECTS.forEach((subj) => {
    let obtained = 0;
    let maxPossible = 0;
    let stCount = 0;

    if (scope === "all") {
      for (let st = 1; st <= subj.maxST; st++) {
        const p = parseMark(state.tests[subj.key]?.[st]?.marks?.[studentIdx]);
        if (p.type === "num") {
          obtained += p.value;
          maxPossible += MAX_MARKS;
          stCount++;
        }
      }
    } else {
      const targetST = Number(scope);
      if (targetST <= subj.maxST) {
        const p = parseMark(state.tests[subj.key]?.[targetST]?.marks?.[studentIdx]);
        if (p.type === "num") {
          obtained = p.value;
          maxPossible = MAX_MARKS;
          stCount = 1;
        }
      }
    }

    subjectTests[subj.key] = stCount;
    if (maxPossible > 0) {
      const pct = (obtained / maxPossible) * 100;
      subjectPcts[subj.key] = pct;
      pctValues.push(pct);
      if (pct < 35) failCount++;
    } else {
      subjectPcts[subj.key] = null;
    }
  });

  if (pctValues.length === 0) {
    return {
      subjectPcts,
      subjectTests,
      subjectsCount: 0,
      lowestPct: null,
      grade: "—",
      category: "No Marks",
      badgeCls: "badge-empty"
    };
  }

  const lowestPct = Math.min(...pctValues);
  let grade = "";
  let category = "";
  let badgeCls = "";

  if (failCount === 1) {
    grade = "D-1"; category = "Blooming Stars"; badgeCls = "badge-d";
  } else if (failCount === 2) {
    grade = "D-2"; category = "Blooming Stars"; badgeCls = "badge-d";
  } else if (failCount === 3) {
    grade = "D-3"; category = "Blooming Stars"; badgeCls = "badge-d";
  } else if (failCount >= 4) {
    grade = "D-4"; category = "Blooming Stars"; badgeCls = "badge-d";
  } else if (lowestPct < 45) {
    grade = "D-5"; category = "Blooming Stars"; badgeCls = "badge-d5";
  } else if (lowestPct < 60) {
    grade = "C"; category = "Rising Stars"; badgeCls = "badge-c";
  } else if (lowestPct < 80) {
    grade = "B"; category = "Rising Stars"; badgeCls = "badge-b";
  } else {
    grade = "A"; category = "Shining Stars"; badgeCls = "badge-a";
  }

  return {
    subjectPcts,
    subjectTests,
    subjectsCount: pctValues.length,
    lowestPct,
    grade,
    category,
    badgeCls
  };
}

function getAllConductedTests() {
  const list = [];
  SUBJECTS.forEach((subj) => {
    for (let st = 1; st <= subj.maxST; st++) {
      const stats = computeSTStats(subj.key, st);
      if (stats.hasActivity) {
        list.push(stats);
      }
    }
  });
  list.sort((a, b) => {
    const da = a.date || "9999-99-99";
    const db = b.date || "9999-99-99";
    if (da !== db) return da.localeCompare(db);
    return a.stNum - b.stNum;
  });
  return list;
}

function updateHeaderInfo() {
  const s = state.school;
  const strength = state.students.length;
  document.getElementById("headerSchoolInfo").textContent =
    `${s.name} · UDISE: ${s.udise} · Strength: ${strength}`;
  document.querySelectorAll('[data-school="name"]').forEach((el) => (el.textContent = s.name));
  document.querySelectorAll('[data-school="udise"]').forEach((el) => (el.textContent = s.udise));
  document.querySelectorAll('[data-school="strength"]').forEach((el) => (el.textContent = strength));
}

function confirmDiscardIfDirty() {
  if (!isDirty) return true;
  return confirm("You have unsaved changes for this Slip Test. Discard them?");
}

function initSubjectSelect() {
  const sel = document.getElementById("subjectSelect");
  sel.innerHTML = SUBJECTS.map(
    (s) => `<option value="${s.key}">${s.name} (Max ${s.maxST} Slip Tests)</option>`
  ).join("");
  sel.value = activeSubject;
  sel.addEventListener("change", () => {
    if (!confirmDiscardIfDirty()) {
      sel.value = activeSubject;
      return;
    }
    activeSubject = sel.value;
    const subj = SUBJECTS.find((x) => x.key === activeSubject);
    if (activeST > subj.maxST) activeST = 1;
    loadDraftForCurrentST();
    renderEntryTab();
  });
}

function computeDraftStats() {
  const total = state.students.length;
  let completed = 0, absent = 0, pending = 0, blooming = 0, raising = 0, shining = 0;
  for (let idx = 0; idx < total; idx++) {
    const v = validateRawMark(draftMarks[idx]);
    if (!v.valid || v.type === "empty") pending++;
    else if (v.type === "ab") absent++;
    else {
      completed++;
      if (v.value <= 9) blooming++;
      else if (v.value <= 16) raising++;
      else shining++;
    }
  }
  return { total, completed, pending, absent, blooming, raising, shining, hasActivity: completed > 0 || absent > 0 };
}

function renderStatsGrid(stats) {
  document.getElementById("entryStatsGrid").innerHTML = `
    <div class="stat-box"><div class="label">Total Students</div><div class="val">${stats.total}</div></div>
    <div class="stat-box"><div class="label">Completed</div><div class="val">${stats.completed}</div></div>
    <div class="stat-box"><div class="label">Pending</div><div class="val">${stats.pending}</div></div>
    <div class="stat-box ${stats.absent >= 3 ? "red" : ""}"><div class="label">Absent (AB)</div><div class="val">${stats.absent}</div></div>
    <div class="stat-box red"><div class="label">Blooming (0–9)</div><div class="val">${stats.blooming}</div></div>
    <div class="stat-box amber"><div class="label">Raising (10–16)</div><div class="val">${stats.raising}</div></div>
    <div class="stat-box green"><div class="label">Shining (17–20)</div><div class="val">${stats.shining}</div></div>
  `;
}

function renderValidationBanner() {
  const banner = document.getElementById("entryValidationBanner");
  const errorKeys = Object.keys(draftErrors);
  if (errorKeys.length === 0) {
    banner.classList.add("hidden");
    banner.textContent = "";
    return;
  }
  const firstIdx = Number(errorKeys[0]);
  const firstStudent = state.students[firstIdx] || `Row ${firstIdx + 1}`;
  banner.textContent = `✕ Please fix ${errorKeys.length} invalid ${errorKeys.length === 1 ? "entry" : "entries"} before saving (e.g., ${firstStudent}: ${draftErrors[firstIdx]}).`;
  banner.classList.remove("hidden");
}

function updateEntryButtons() {
  const badge = document.getElementById("entryModeBadge");
  const btnEdit = document.getElementById("btnEditTest");
  const btnSave = document.getElementById("btnSaveTest");
  const btnCancel = document.getElementById("btnCancelTest");
  const btnEditBottom = document.getElementById("btnEditTestBottom");
  const btnSaveBottom = document.getElementById("btnSaveTestBottom");
  const btnCancelBottom = document.getElementById("btnCancelTestBottom");
  const bottomStatus = document.getElementById("entryBottomStatus");
  const dateInput = document.getElementById("stDateInput");
  const dateDisplay = document.getElementById("stDateDisplay");
  const calBtn = document.getElementById("btnOpenCalendar");
  const savedHasData = computeSTStats(activeSubject, activeST).hasActivity;

  if (isEditing) {
    badge.className = "badge badge-editing";
    badge.textContent = isDirty ? "Unsaved Changes" : "Editing";
    btnEdit.classList.add("hidden");
    btnSave.classList.remove("hidden");
    btnCancel.classList.remove("hidden");
    btnCancel.disabled = !isDirty && !savedHasData;
    btnEditBottom.classList.add("hidden");
    btnSaveBottom.classList.remove("hidden");
    btnCancelBottom.classList.remove("hidden");
    btnCancelBottom.disabled = !isDirty && !savedHasData;
    bottomStatus.textContent = isDirty ? "You have unsaved changes." : "Editing date & marks — click Save when done.";
    dateInput.disabled = false;
    dateInput.removeAttribute("disabled");
    dateDisplay.disabled = false;
    dateDisplay.removeAttribute("disabled");
    calBtn.disabled = false;
    calBtn.removeAttribute("disabled");
  } else {
    badge.className = "badge badge-saved";
    badge.textContent = "Saved";
    btnEdit.classList.remove("hidden");
    btnSave.classList.add("hidden");
    btnCancel.classList.add("hidden");
    btnEditBottom.classList.remove("hidden");
    btnSaveBottom.classList.add("hidden");
    btnCancelBottom.classList.add("hidden");
    bottomStatus.textContent = "All changes saved. Click Edit to change date or marks.";
    dateInput.disabled = true;
    dateInput.setAttribute("disabled", "disabled");
    dateDisplay.disabled = true;
    dateDisplay.setAttribute("disabled", "disabled");
    calBtn.disabled = true;
    calBtn.setAttribute("disabled", "disabled");
  }
}

function renderEntryTab() {
  const subj = SUBJECTS.find((x) => x.key === activeSubject);

  document.getElementById("stDateInput").value = draftDate || "";
  document.getElementById("stDateDisplay").value = formatDateDMY(draftDate || "");
  document.getElementById("stDateDisplay").classList.remove("is-invalid");
  document.getElementById("stProgressText").textContent = `ST-${activeST} of ${subj.maxST}`;
  document.getElementById("entryTableTitle").innerHTML = `${subj.name} — S.T - ${activeST} <span id="entryModeBadge" class="badge"></span>`;

  updateEntryButtons();
  renderValidationBanner();

  // Pills
  const pillsEl = document.getElementById("stPills");
  pillsEl.innerHTML = "";
  for (let i = 1; i <= subj.maxST; i++) {
    const stStats = computeSTStats(activeSubject, i);
    const btn = document.createElement("button");
    btn.className = `st-pill ${i === activeST ? "active" : ""} ${stStats.hasActivity ? "has-data" : ""}`;
    btn.innerHTML = `<span class="dot"></span> ST-${i}${stStats.date ? ` · ${stStats.date.slice(8, 10)}-${stStats.date.slice(5, 7)}-${stStats.date.slice(0, 4)}` : ""}`;
    btn.addEventListener("click", () => {
      if (i === activeST) return;
      if (!confirmDiscardIfDirty()) return;
      activeST = i;
      loadDraftForCurrentST();
      renderEntryTab();
    });
    pillsEl.appendChild(btn);
  }

  // Stats
  renderStatsGrid(isEditing ? computeDraftStats() : computeSTStats(activeSubject, activeST));

  // Table rows
  const tbody = document.getElementById("entryTableBody");
  tbody.innerHTML = "";
  state.students.forEach((studentName, idx) => {
    const rawVal = draftMarks[idx] ?? "";
    const v = validateRawMark(rawVal);
    const overall = computeStudentGrades(idx);
    const hasErr = Boolean(draftErrors[idx]);

    const pctText = v.valid && v.type === "num" ? `${Math.round((v.value / MAX_MARKS) * 100)}%` : "—";
    let catHtml = `<span class="badge badge-empty">—</span>`;
    if (hasErr) catHtml = `<span class="badge badge-blooming">Invalid</span>`;
    else if (v.valid && v.type === "ab") catHtml = `<span class="badge badge-ab">Absent</span>`;
    else if (v.valid && v.type === "num") {
      const cat = getTestCategory(v.value);
      catHtml = `<span class="badge ${cat.cls}">${cat.label}</span>`;
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="col-sno">${idx + 1}</td>
      <td class="col-name">${studentName}</td>
      <td>
        <div class="mark-control">
          <input type="text" class="mark-input ${hasErr ? "is-invalid" : ""}" inputmode="text" placeholder="0–20"
            value="${rawVal}" data-idx="${idx}" ${isEditing ? "" : "disabled"} />
          <button type="button" class="ab-btn ${v.valid && v.type === "ab" ? "active" : ""}" data-ab-idx="${idx}" ${isEditing ? "" : "disabled"}>AB</button>
        </div>
      </td>
      <td class="cell-pct">${pctText}</td>
      <td class="cell-cat">${catHtml}</td>
      <td class="cell-grade"><span class="badge ${overall.badgeCls}">${overall.grade}</span></td>
    `;
    tbody.appendChild(tr);
  });

  // Bind input events (updates draft only; saved on Save button)
  tbody.querySelectorAll(".mark-input").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.idx);
      const raw = e.target.value;
      const trimmed = raw.trim();
      isDirty = true;

      if (trimmed === "") {
        delete draftMarks[idx];
        delete draftErrors[idx];
        e.target.classList.remove("is-invalid");
      } else if (trimmed.toUpperCase() === "A") {
        // Allow typing the first letter of "AB"
        draftMarks[idx] = raw;
        draftErrors[idx] = 'Finish typing "AB" or enter marks (0–20).';
        e.target.classList.add("is-invalid");
      } else {
        const v = validateRawMark(trimmed);
        draftMarks[idx] = trimmed.toUpperCase() === "AB" ? "AB" : raw;
        if (v.valid) {
          delete draftErrors[idx];
          e.target.classList.remove("is-invalid");
        } else {
          draftErrors[idx] = v.error;
          e.target.classList.add("is-invalid");
        }
      }

      updateRowAndDraftStats(idx, e.target.closest("tr"));
      updateEntryButtons();
      renderValidationBanner();
    });
  });

  tbody.querySelectorAll(".ab-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = Number(e.target.dataset.abIdx);
      const current = validateRawMark(draftMarks[idx]);
      const tr = e.target.closest("tr");
      const inp = tr.querySelector(".mark-input");
      isDirty = true;
      delete draftErrors[idx];
      inp.classList.remove("is-invalid");

      if (current.valid && current.type === "ab") {
        delete draftMarks[idx];
        inp.value = "";
        e.target.classList.remove("active");
      } else {
        draftMarks[idx] = "AB";
        inp.value = "AB";
        e.target.classList.add("active");
      }
      updateRowAndDraftStats(idx, tr);
      updateEntryButtons();
      renderValidationBanner();
    });
  });
}

function updateRowAndDraftStats(idx, tr) {
  const rawVal = draftMarks[idx] ?? "";
  const v = validateRawMark(rawVal);
  const hasErr = Boolean(draftErrors[idx]);

  tr.querySelector(".ab-btn").classList.toggle("active", v.valid && v.type === "ab");
  tr.querySelector(".cell-pct").textContent =
    v.valid && v.type === "num" ? `${Math.round((v.value / MAX_MARKS) * 100)}%` : "—";

  let catHtml = `<span class="badge badge-empty">—</span>`;
  if (hasErr) catHtml = `<span class="badge badge-blooming">Invalid</span>`;
  else if (v.valid && v.type === "ab") catHtml = `<span class="badge badge-ab">Absent</span>`;
  else if (v.valid && v.type === "num") {
    const cat = getTestCategory(v.value);
    catHtml = `<span class="badge ${cat.cls}">${cat.label}</span>`;
  }
  tr.querySelector(".cell-cat").innerHTML = catHtml;

  renderStatsGrid(computeDraftStats());
}

function renderGradesTab() {
  const counts = { A: 0, B: 0, C: 0, D: 0, none: 0 };
  const tbody = document.getElementById("gradesTableBody");
  tbody.innerHTML = "";

  // Count how many subjects actually have data in the selected scope
  const subjectsWithData = SUBJECTS.filter((s) => {
    if (gradeScope === "all") {
      for (let st = 1; st <= s.maxST; st++) {
        if (computeSTStats(s.key, st).hasActivity) return true;
      }
      return false;
    }
    const targetST = Number(gradeScope);
    return targetST <= s.maxST && computeSTStats(s.key, targetST).hasActivity;
  });

  const scopeLabel = gradeScope === "all" ? "Overall (All STs)" : `S.T - ${gradeScope}`;
  document.getElementById("gradesSubtitle").textContent =
    `Scope: ${scopeLabel} · Based on lowest subject percentage across ${subjectsWithData.length} of ${SUBJECTS.length} subjects with marks.`;

  const banner = document.getElementById("gradesScopeBanner");
  if (subjectsWithData.length === 0) {
    banner.textContent = `No marks entered for ${scopeLabel} yet.`;
    banner.className = "inline-alert inline-alert-info";
  } else if (subjectsWithData.length < SUBJECTS.length) {
    const names = subjectsWithData.map((s) => s.short).join(", ");
    banner.textContent = `Provisional grades for ${scopeLabel}: only ${subjectsWithData.length} of ${SUBJECTS.length} subjects entered so far (${names}). Final category requires all 7 subjects.`;
    banner.className = "inline-alert inline-alert-info";
  } else {
    banner.className = "inline-alert hidden";
  }

  state.students.forEach((name, idx) => {
    const g = computeStudentGrades(idx, gradeScope);
    if (g.grade === "A") counts.A++;
    else if (g.grade === "B") counts.B++;
    else if (g.grade === "C") counts.C++;
    else if (g.grade.startsWith("D")) counts.D++;
    else counts.none++;

    const subjCells = SUBJECTS.map((s) => {
      if (gradeScope !== "all" && Number(gradeScope) > s.maxST) {
        return `<td class="badge-empty" title="Not planned for ${s.name}">N/A</td>`;
      }
      const pct = g.subjectPcts[s.key];
      if (pct === null) return `<td class="badge-empty">—</td>`;
      const cls = pct >= 80 ? "badge-a" : pct >= 60 ? "badge-b" : pct >= 45 ? "badge-c" : "badge-d";
      const meta = gradeScope === "all" ? `<span class="sub-meta">${g.subjectTests[s.key]}/${s.maxST} ST</span>` : "";
      return `<td><span class="badge ${cls}">${Math.round(pct)}%</span>${meta}</td>`;
    }).join("");

    const subjMeta = g.subjectsCount > 0 && g.subjectsCount < SUBJECTS.length
      ? `<span class="sub-meta">${g.subjectsCount}/7 subj</span>`
      : "";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td class="left"><strong>${name}</strong></td>
      ${subjCells}
      <td><strong>${g.lowestPct !== null ? `${Math.round(g.lowestPct)}%` : "—"}</strong></td>
      <td><span class="badge ${g.badgeCls}">${g.grade}</span>${subjMeta}</td>
      <td>${g.category}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("gradeStatsGrid").innerHTML = `
    <div class="stat-box green"><div class="label">Shining Stars (A)</div><div class="val">${counts.A}</div></div>
    <div class="stat-box"><div class="label">Rising Stars (B)</div><div class="val">${counts.B}</div></div>
    <div class="stat-box amber"><div class="label">Rising Stars (C)</div><div class="val">${counts.C}</div></div>
    <div class="stat-box red"><div class="label">Blooming Stars (D1–D5)</div><div class="val">${counts.D}</div></div>
    <div class="stat-box"><div class="label">No Marks Yet</div><div class="val">${counts.none}</div></div>
  `;
}

function buildCombinedTimeline() {
  const conducted = getAllConductedTests();
  const rows = [];
  conducted.forEach((t) => rows.push({ kind: "test", sortDate: t.date || "9999-99-99", data: t }));
  HOLIDAYS.forEach((h) => rows.push({ kind: "holiday", sortDate: h.date, data: h }));
  rows.sort((a, b) => {
    if (a.sortDate !== b.sortDate) return a.sortDate.localeCompare(b.sortDate);
    if (a.kind !== b.kind) return a.kind === "test" ? -1 : 1;
    return 0;
  });
  return rows;
}

function renderSheet1Tab() {
  const tbody = document.getElementById("sheet1Body");
  const tfoot = document.getElementById("sheet1Foot");
  const timeline = buildCombinedTimeline();
  const conducted = timeline.filter((r) => r.kind === "test").map((r) => r.data);

  tbody.innerHTML = "";
  if (conducted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="padding:18px;color:#64748b;">No slip tests entered yet. Go to <strong>Marks Entry</strong> to enter marks.</td></tr>`;
  }
  timeline.forEach((row) => {
    const tr = document.createElement("tr");
    if (row.kind === "holiday") {
      tr.className = "holiday-row";
      tr.innerHTML = `<td></td><td>${formatDateDMY(row.data.date)}</td><td colspan="8">${row.data.label}</td>`;
    } else {
      const d = row.data;
      tr.innerHTML = `
        <td>${d.label}</td>
        <td>${formatDateDMY(d.date)}</td>
        <td><strong>${d.subject}</strong></td>
        <td>${d.total}</td>
        <td>${d.completed}</td>
        <td>${d.pending}</td>
        <td class="${d.absent >= 3 ? "hl-absent" : ""}">${d.absent}</td>
        <td class="${d.blooming >= 5 ? "hl-blooming" : ""}">${d.blooming}</td>
        <td>${d.raising}</td>
        <td class="${d.shining >= 10 ? "hl-shining" : ""}">${d.shining}</td>
      `;
    }
    tbody.appendChild(tr);
  });

  const avg = (key) => {
    if (conducted.length === 0) return "";
    return Math.round(conducted.reduce((s, r) => s + r[key], 0) / conducted.length);
  };
  tfoot.innerHTML = `
    <tr>
      <td colspan="3" class="left">OVERALL AVERAGE (${conducted.length} Tests)</td>
      <td>${avg("total")}</td>
      <td>${avg("completed")}</td>
      <td>${avg("pending")}</td>
      <td>${avg("absent")}</td>
      <td>${avg("blooming")}</td>
      <td>${avg("raising")}</td>
      <td>${avg("shining")}</td>
    </tr>
  `;
}

function renderSheet2Tab() {
  const tbody = document.getElementById("sheet2Body");
  const tfoot = document.getElementById("sheet2Foot");
  const allConducted = getAllConductedTests();

  tbody.innerHTML = "";
  SUBJECTS.forEach((subj, i) => {
    const tests = allConducted.filter((t) => t.subject === subj.key);
    const count = tests.length;
    const avg = (k) => (count > 0 ? Math.round(tests.reduce((s, r) => s + r[k], 0) / count) : "");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td><strong>${count}</strong></td>
      <td>${subj.maxST}</td>
      <td class="left"><strong>${subj.name}</strong></td>
      <td>${avg("total")}</td>
      <td>${avg("completed")}</td>
      <td>${avg("pending")}</td>
      <td>${avg("absent")}</td>
      <td>${avg("blooming")}</td>
      <td>${avg("raising")}</td>
      <td>${avg("shining")}</td>
    `;
    tbody.appendChild(tr);
  });

  const avgAll = (k) =>
    allConducted.length > 0
      ? Math.round(allConducted.reduce((s, r) => s + r[k], 0) / allConducted.length)
      : "";

  tfoot.innerHTML = `
    <tr>
      <td></td>
      <td>${allConducted.length}</td>
      <td>54</td>
      <td class="left">OVERALL AVERAGE (${allConducted.length} Tests)</td>
      <td>${avgAll("total")}</td>
      <td>${avgAll("completed")}</td>
      <td>${avgAll("pending")}</td>
      <td>${avgAll("absent")}</td>
      <td>${avgAll("blooming")}</td>
      <td>${avgAll("raising")}</td>
      <td>${avgAll("shining")}</td>
    </tr>
  `;

  document.getElementById("schoolNotesInput").value = state.notes || "";
}

function renderSettingsTab() {
  document.getElementById("settingSchoolName").value = state.school.name;
  document.getElementById("settingUdise").value = state.school.udise;
  document.getElementById("settingStrength").value = state.students.length;
  document.getElementById("rosterCount").textContent = state.students.length;

  const grid = document.getElementById("rosterGrid");
  grid.innerHTML = "";
  state.students.forEach((name, idx) => {
    const div = document.createElement("div");
    div.className = "roster-item";
    div.innerHTML = `<span><strong>${idx + 1}.</strong> ${name}</span><button title="Remove" data-rm="${idx}">&times;</button>`;
    grid.appendChild(div);
  });

  grid.querySelectorAll("button[data-rm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.rm);
      if (state.students.length <= 1) return showToast("Keep at least 1 student.");
      if (!confirm(`Remove "${state.students[idx]}"?`)) return;
      // Shift marks indexes down
      SUBJECTS.forEach((s) => {
        for (let st = 1; st <= s.maxST; st++) {
          const oldMarks = state.tests[s.key][st].marks;
          const nextMarks = {};
          for (let i = 0; i < state.students.length; i++) {
            if (i < idx && oldMarks[i] !== undefined) nextMarks[i] = oldMarks[i];
            if (i > idx && oldMarks[i] !== undefined) nextMarks[i - 1] = oldMarks[i];
          }
          state.tests[s.key][st].marks = nextMarks;
        }
      });
      state.students.splice(idx, 1);
      saveState();
      updateHeaderInfo();
      renderSettingsTab();
      showToast("Student removed.");
    });
  });
}

// Export JSON (full or single subject)
function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Export REAL formatted 2-sheet Excel (.xlsx) with live formulas and NO student names
async function downloadExcel() {
  if (typeof ExcelJS === "undefined") {
    alert("Excel library is still loading. Please check your internet connection and try again.");
    return;
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "SSC 2027 100 Days Action Plan";
  wb.created = new Date();

  const thinBorder = {
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    left: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } }
  };

  // ==================== SHEET 1 ====================
  const ws1 = wb.addWorksheet("1. Daily Slip Test Log", {
    views: [{ state: "frozen", ySplit: 5 }]
  });

  ws1.columns = [
    { width: 13 }, // A: ST
    { width: 15 }, // B: Date
    { width: 22 }, // C: Subject
    { width: 13 }, // D: Total
    { width: 13 }, // E: Completed
    { width: 13 }, // F: Pending
    { width: 11 }, // G: Absent
    { width: 16 }, // H: Blooming
    { width: 16 }, // I: Raising
    { width: 16 }  // J: Shining
  ];

  // Title Row 1
  ws1.mergeCells("A1:J1");
  ws1.getCell("A1").value = "SSC 2027 - SUBJECT-WISE PERFORMANCE & AVERAGE ANALYSIS";
  ws1.getCell("A1").font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF111827" } };
  ws1.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
  ws1.getRow(1).height = 26;

  // School Row 2
  ws1.mergeCells("A2:B2");
  ws1.getCell("A2").value = "NAME OF THE SCHOOL:";
  ws1.getCell("A2").font = { bold: true, size: 10 };
  ws1.mergeCells("C2:E2");
  ws1.getCell("C2").value = state.school.name;
  ws1.getCell("C2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  ws1.getCell("C2").font = { bold: true, size: 10 };
  ws1.getCell("F2").value = "UDISE NO:";
  ws1.getCell("F2").font = { bold: true, size: 10 };
  ws1.mergeCells("G2:H2");
  ws1.getCell("G2").value = state.school.udise;
  ws1.getCell("G2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  ws1.getCell("G2").font = { bold: true, size: 10 };
  ws1.getCell("I2").value = "STRENGTH:";
  ws1.getCell("I2").font = { bold: true, size: 10 };
  ws1.getCell("J2").value = state.students.length;
  ws1.getCell("J2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  ws1.getCell("J2").font = { bold: true, size: 10 };
  ws1.getCell("J2").numFmt = "#,##0";
  for (let c = 1; c <= 10; c++) ws1.getCell(2, c).border = thinBorder;
  ws1.getRow(2).height = 20;

  // Section Header Row 4
  ws1.mergeCells("A4:J4");
  ws1.getCell("A4").value = "1. DAILY SLIP TEST (ST) LOG";
  ws1.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
  ws1.getCell("A4").font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
  ws1.getCell("A4").alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  ws1.getRow(4).height = 22;

  // Column Headers Row 5
  const s1Headers = [
    "Slip Test\n(ST)", "Date of Test", "Subject", "Total\nStudents",
    "Completed\nStudents", "Pending\nStudents", "Absent",
    "Blooming\nStars\n(0-9 Marks)", "Raising Stars\n(10-16 Marks)", "Shining\nStars\n(17-20 Marks)"
  ];
  const r5 = ws1.getRow(5);
  r5.values = s1Headers;
  r5.height = 42;
  for (let c = 1; c <= 10; c++) {
    const cell = r5.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    cell.font = { bold: true, size: 10, color: { argb: "FF111827" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = thinBorder;
  }

  // Timeline rows (conducted tests + holidays, sorted chronologically)
  const timeline = buildCombinedTimeline();
  const startRow = 6;
  timeline.forEach((item, idx) => {
    const rowIdx = startRow + idx;
    const row = ws1.getRow(rowIdx);
    if (item.kind === "holiday") {
      row.getCell(2).value = formatDateDMY(item.data.date);
      ws1.mergeCells(`C${rowIdx}:J${rowIdx}`);
      row.getCell(3).value = item.data.label;
      for (let c = 1; c <= 10; c++) {
        const cell = row.getCell(c);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
        cell.font = { italic: true, size: 9.5, color: { argb: "FF6B7280" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = thinBorder;
      }
      row.height = 18;
    } else {
      const d = item.data;
      row.getCell(1).value = d.label;
      row.getCell(2).value = formatDateDMY(d.date);
      row.getCell(3).value = d.subject;
      row.getCell(4).value = {
        formula: `IF(OR(C${rowIdx}="",LEFT(C${rowIdx},1)="—"),"",$J$2)`,
        result: d.total
      };
      row.getCell(5).value = d.completed;
      row.getCell(6).value = d.pending;
      row.getCell(7).value = {
        formula: `IF(AND(ISNUMBER(D${rowIdx}),ISNUMBER(E${rowIdx})),D${rowIdx}-E${rowIdx}-IF(ISNUMBER(F${rowIdx}),F${rowIdx},0),"")`,
        result: d.absent
      };
      row.getCell(8).value = d.blooming;
      row.getCell(9).value = d.raising;
      row.getCell(10).value = d.shining;

      const bg = idx % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA";
      for (let c = 1; c <= 10; c++) {
        const cell = row.getCell(c);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.font = { size: 10, color: { argb: "FF111827" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = thinBorder;
        if (c >= 4) cell.numFmt = "0";
      }
      // Highlight key styling (monochrome print friendly)
      if (d.absent >= 3) row.getCell(7).font = { bold: true, size: 10 };
      if (d.blooming >= 5) {
        row.getCell(8).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
        row.getCell(8).font = { bold: true, size: 10 };
      }
      if (d.shining >= 10) row.getCell(10).font = { underline: true, bold: true, size: 10 };
      row.height = 19;
    }
  });

  // Add 10 blank extra entry rows for manual future edits in Excel
  const extraCount = 10;
  for (let e = 0; e < extraCount; e++) {
    const rowIdx = startRow + timeline.length + e;
    const row = ws1.getRow(rowIdx);
    row.getCell(4).value = { formula: `IF(OR(C${rowIdx}="",LEFT(C${rowIdx},1)="—"),"",$J$2)` };
    row.getCell(7).value = { formula: `IF(AND(ISNUMBER(D${rowIdx}),ISNUMBER(E${rowIdx})),D${rowIdx}-E${rowIdx}-IF(ISNUMBER(F${rowIdx}),F${rowIdx},0),"")` };
    for (let c = 1; c <= 10; c++) {
      const cell = row.getCell(c);
      cell.border = thinBorder;
      cell.alignment = { horizontal: "center", vertical: "middle" };
      if (c >= 4) cell.numFmt = "0";
    }
    row.height = 18;
  }

  const lastDataRow = startRow + timeline.length + extraCount - 1;
  const avgRowIdx = lastDataRow + 1;
  const conductedTests = timeline.filter((r) => r.kind === "test").map((r) => r.data);
  const avgVal = (k) =>
    conductedTests.length
      ? Math.round(conductedTests.reduce((s, r) => s + r[k], 0) / conductedTests.length)
      : "";

  ws1.mergeCells(`A${avgRowIdx}:C${avgRowIdx}`);
  ws1.getCell(`A${avgRowIdx}`).value = {
    formula: `"OVERALL AVERAGE (" & COUNT(E${startRow}:E${lastDataRow}) & " Tests)"`,
    result: `OVERALL AVERAGE (${conductedTests.length} Tests)`
  };
  const colsMap = [
    [4, "D", "total"], [5, "E", "completed"], [6, "F", "pending"],
    [7, "G", "absent"], [8, "H", "blooming"], [9, "I", "raising"], [10, "J", "shining"]
  ];
  colsMap.forEach(([c, colL, key]) => {
    ws1.getCell(avgRowIdx, c).value = {
      formula: `IF(COUNT(${colL}${startRow}:${colL}${lastDataRow})>0,ROUND(AVERAGE(${colL}${startRow}:${colL}${lastDataRow}),0),"")`,
      result: avgVal(key)
    };
    ws1.getCell(avgRowIdx, c).numFmt = "0";
  });
  for (let c = 1; c <= 10; c++) {
    const cell = ws1.getCell(avgRowIdx, c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1D5DB" } };
    cell.font = { bold: true, size: 10 };
    cell.alignment = { horizontal: c === 1 ? "left" : "center", vertical: "middle" };
    cell.border = thinBorder;
  }
  ws1.getRow(avgRowIdx).height = 22;

  const keyRowIdx = avgRowIdx + 1;
  ws1.mergeCells(`A${keyRowIdx}:J${keyRowIdx}`);
  ws1.getCell(`A${keyRowIdx}`).value =
    `Highlight Key (Monochrome Print Friendly, Strength ${state.students.length}):  Shaded Box = High Blooming Stars (≥5, needs focus)  |  Underlined = Top Shining Stars (≥10)  |  Bold Absent = Absent ≥3 students`;
  ws1.getCell(`A${keyRowIdx}`).font = { italic: true, size: 9, color: { argb: "FF374151" } };
  ws1.getCell(`A${keyRowIdx}`).alignment = { horizontal: "center", vertical: "middle" };

  // ==================== SHEET 2 ====================
  const ws2 = wb.addWorksheet("2. Subject-Wise Analysis", {
    views: [{ state: "frozen", ySplit: 5 }]
  });
  ws2.columns = [
    { width: 8 },  // A: S.No
    { width: 12 }, // B: Tests Conducted
    { width: 22 }, // C: Subject
    { width: 13 }, // D: Avg Total
    { width: 13 }, // E: Avg Completed
    { width: 13 }, // F: Avg Pending
    { width: 11 }, // G: Avg Absent
    { width: 16 }, // H: Avg Blooming
    { width: 16 }, // I: Avg Raising
    { width: 16 }  // J: Avg Shining
  ];

  ws2.mergeCells("A1:J1");
  ws2.getCell("A1").value = "SSC 2027 - SUBJECT-WISE PERFORMANCE & AVERAGE ANALYSIS";
  ws2.getCell("A1").font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF111827" } };
  ws2.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
  ws2.getRow(1).height = 26;

  ws2.mergeCells("A2:B2");
  ws2.getCell("A2").value = "NAME OF THE SCHOOL:";
  ws2.getCell("A2").font = { bold: true, size: 10 };
  ws2.mergeCells("C2:E2");
  ws2.getCell("C2").value = { formula: `IF('1. Daily Slip Test Log'!C2="","",'1. Daily Slip Test Log'!C2)`, result: state.school.name };
  ws2.getCell("C2").font = { bold: true, size: 10 };
  ws2.getCell("F2").value = "UDISE NO:";
  ws2.getCell("F2").font = { bold: true, size: 10 };
  ws2.mergeCells("G2:H2");
  ws2.getCell("G2").value = { formula: `IF('1. Daily Slip Test Log'!G2="","",'1. Daily Slip Test Log'!G2)`, result: state.school.udise };
  ws2.getCell("G2").font = { bold: true, size: 10 };
  ws2.getCell("I2").value = "STRENGTH:";
  ws2.getCell("I2").font = { bold: true, size: 10 };
  ws2.getCell("J2").value = { formula: `IF('1. Daily Slip Test Log'!J2="","",'1. Daily Slip Test Log'!J2 & " Students")`, result: `${state.students.length} Students` };
  ws2.getCell("J2").font = { bold: true, size: 10 };
  for (let c = 1; c <= 10; c++) ws2.getCell(2, c).border = thinBorder;
  ws2.getRow(2).height = 20;

  ws2.mergeCells("A4:J4");
  ws2.getCell("A4").value = "2. SUBJECT-WISE DETAILED RESULTS & AVERAGES (AUTO-CALCULATED FROM SHEET 1)";
  ws2.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
  ws2.getCell("A4").font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
  ws2.getCell("A4").alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  ws2.getRow(4).height = 22;

  const s2Headers = [
    "S.No", "Tests\nConducted", "Subject", "Avg Total\nStudents",
    "Avg\nCompleted", "Avg\nPending", "Avg\nAbsent",
    "Avg Blooming\nStars (0-9)", "Avg Raising\nStars (10-16)", "Avg Shining\nStars (17-20)"
  ];
  const s2r5 = ws2.getRow(5);
  s2r5.values = s2Headers;
  s2r5.height = 38;
  for (let c = 1; c <= 10; c++) {
    const cell = s2r5.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    cell.font = { bold: true, size: 10 };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = thinBorder;
  }

  const s1Ref = `'1. Daily Slip Test Log'`;
  SUBJECTS.forEach((subj, i) => {
    const rIdx = 6 + i;
    const row = ws2.getRow(rIdx);
    const matches = conductedTests.filter((t) => t.subject === subj.key);
    const mAvg = (k) => (matches.length ? Math.round(matches.reduce((s, r) => s + r[k], 0) / matches.length) : "");

    row.getCell(1).value = i + 1;
    row.getCell(2).value = {
      formula: `COUNTIFS(${s1Ref}!$C$${startRow}:$C$${lastDataRow},C${rIdx},${s1Ref}!$E$${startRow}:$E$${lastDataRow},">0")`,
      result: matches.length
    };
    row.getCell(3).value = subj.name;
    colsMap.forEach(([c, colL, key]) => {
      row.getCell(c).value = {
        formula: `IF(COUNTIFS(${s1Ref}!$C$${startRow}:$C$${lastDataRow},C${rIdx},${s1Ref}!${colL}$${startRow}:${colL}$${lastDataRow},">0")>0,ROUND(AVERAGEIFS(${s1Ref}!${colL}$${startRow}:${colL}$${lastDataRow},${s1Ref}!$C$${startRow}:$C$${lastDataRow},C${rIdx}),0),"")`,
        result: mAvg(key)
      };
      row.getCell(c).numFmt = "0";
    });

    const bg = i % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA";
    for (let c = 1; c <= 10; c++) {
      const cell = row.getCell(c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      cell.font = { size: 10, bold: c === 3 };
      cell.alignment = { horizontal: c === 3 ? "left" : "center", vertical: "middle" };
      cell.border = thinBorder;
    }
    row.height = 20;
  });

  // Row 13: Overall Average
  const r13 = ws2.getRow(13);
  r13.getCell(2).value = { formula: "SUM(B6:B12)", result: conductedTests.length };
  r13.getCell(3).value = {
    formula: `"OVERALL AVERAGE (" & B13 & " Tests)"`,
    result: `OVERALL AVERAGE (${conductedTests.length} Tests)`
  };
  colsMap.forEach(([c, colL, key]) => {
    r13.getCell(c).value = {
      formula: `IF(COUNT(${s1Ref}!${colL}${startRow}:${colL}${lastDataRow})>0,ROUND(AVERAGE(${s1Ref}!${colL}${startRow}:${colL}${lastDataRow}),0),"")`,
      result: avgVal(key)
    };
    r13.getCell(c).numFmt = "0";
  });
  for (let c = 1; c <= 10; c++) {
    const cell = r13.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1D5DB" } };
    cell.font = { bold: true, size: 10 };
    cell.alignment = { horizontal: c === 3 ? "left" : "center", vertical: "middle" };
    cell.border = thinBorder;
  }
  r13.height = 22;

  // Highlights Box
  ws2.mergeCells("A15:J15");
  ws2.getCell("A15").value = "Key Highlights & Action Focus (Type your school notes below):";
  ws2.getCell("A15").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
  ws2.getCell("A15").font = { bold: true, size: 10 };
  ws2.getCell("A15").border = thinBorder;

  ws2.mergeCells("A16:J18");
  ws2.getCell("A16").value = state.notes || "";
  ws2.getCell("A16").alignment = { horizontal: "left", vertical: "top", wrapText: true };
  ws2.getCell("A16").border = thinBorder;
  ws2.getRow(16).height = 22;
  ws2.getRow(17).height = 22;
  ws2.getRow(18).height = 22;

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const safeSchool = (state.school.name || "School").replace(/[^a-zA-Z0-9_-]/g, "_");
  a.download = `SSC_2027_100_Days_Action_Plan_${safeSchool}.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Excel file downloaded with both sheets & live formulas!");
}

// Navigation tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.tab;
    document.getElementById(`tab-${target}`).classList.add("active");

    if (target === "entry") renderEntryTab();
    if (target === "grades") renderGradesTab();
    if (target === "sheet1") renderSheet1Tab();
    if (target === "sheet2") renderSheet2Tab();
    if (target === "settings") renderSettingsTab();
  });
});

// Event listeners
function handleDateChange(e) {
  draftDate = e.target.value;
  document.getElementById("stDateDisplay").value = formatDateDMY(draftDate);
  document.getElementById("stDateDisplay").classList.remove("is-invalid");
  isDirty = true;
  updateEntryButtons();
}
document.getElementById("stDateInput").addEventListener("input", handleDateChange);
document.getElementById("stDateInput").addEventListener("change", handleDateChange);

document.getElementById("btnOpenCalendar").addEventListener("click", () => {
  if (!isEditing) return;
  const picker = document.getElementById("stDateInput");
  picker.value = draftDate || "";
  if (typeof picker.showPicker === "function") {
    picker.showPicker();
  } else {
    picker.click();
  }
});

document.getElementById("stDateDisplay").addEventListener("input", (e) => {
  const val = e.target.value.trim();
  isDirty = true;
  if (val === "") {
    draftDate = "";
    document.getElementById("stDateInput").value = "";
    e.target.classList.remove("is-invalid");
  } else {
    const iso = parseDMYToISO(val);
    if (iso) {
      draftDate = iso;
      document.getElementById("stDateInput").value = iso;
      e.target.classList.remove("is-invalid");
    } else {
      e.target.classList.add("is-invalid");
    }
  }
  updateEntryButtons();
});

function handleEditTest() {
  isEditing = true;
  isDirty = false;
  draftErrors = {};
  renderEntryTab();
}

function handleSaveTest() {
  // Full strict validation across all students before saving
  const cleanedMarks = {};
  draftErrors = {};
  for (let idx = 0; idx < state.students.length; idx++) {
    const raw = draftMarks[idx];
    const v = validateRawMark(raw);
    if (!v.valid) {
      draftErrors[idx] = v.error;
    } else if (v.type === "ab" || v.type === "num") {
      cleanedMarks[idx] = v.normalized;
    }
  }

  if (Object.keys(draftErrors).length > 0) {
    renderEntryTab();
    showToast("Cannot save: fix invalid marks (must be 0–20 or AB).", "error");
    return;
  }

  const dateDisplayVal = document.getElementById("stDateDisplay").value.trim();
  if (dateDisplayVal !== "") {
    const parsedIso = parseDMYToISO(dateDisplayVal);
    if (!parsedIso) {
      document.getElementById("stDateDisplay").classList.add("is-invalid");
      showToast("Cannot save: enter date as DD-MM-YYYY (e.g., 07-12-2026).", "error");
      return;
    }
    draftDate = parsedIso;
  } else {
    draftDate = "";
  }
  const latestDate = draftDate;
  state.tests[activeSubject][activeST] = {
    date: latestDate,
    marks: cleanedMarks
  };
  saveState();
  loadDraftForCurrentST();
  renderEntryTab();
  showToast(`Saved ${activeSubject} ST-${activeST} successfully!`, "success");
}

function handleCancelTest() {
  loadDraftForCurrentST();
  renderEntryTab();
  showToast("Unsaved changes cancelled.", "info");
}

document.getElementById("btnEditTest").addEventListener("click", handleEditTest);
document.getElementById("btnEditTestBottom").addEventListener("click", handleEditTest);
document.getElementById("btnSaveTest").addEventListener("click", handleSaveTest);
document.getElementById("btnSaveTestBottom").addEventListener("click", handleSaveTest);
document.getElementById("btnCancelTest").addEventListener("click", handleCancelTest);
document.getElementById("btnCancelTestBottom").addEventListener("click", handleCancelTest);

document.getElementById("btnClearTest").addEventListener("click", () => {
  if (!confirm(`Clear all marks for ${activeSubject} ST-${activeST}?`)) return;
  state.tests[activeSubject][activeST].marks = {};
  saveState();
  loadDraftForCurrentST();
  renderEntryTab();
  showToast(`Cleared ${activeSubject} ST-${activeST}.`, "info");
});

document.getElementById("btnDownloadExcel").addEventListener("click", downloadExcel);

document.getElementById("btnExportJson").addEventListener("click", () => {
  downloadJson({ type: "full", data: state }, "ssc2027_data.json");
  showToast("Data exported! You can save or share this file.", "success");
});

document.getElementById("btnExportAll").addEventListener("click", () => {
  downloadJson({ type: "full", data: state }, "ssc2027_data.json");
  showToast("Data exported!", "success");
});

document.getElementById("btnShareSubject").addEventListener("click", () => {
  const payload = {
    type: "subject",
    subject: activeSubject,
    tests: state.tests[activeSubject]
  };
  const safeSubj = activeSubject.replace(/[^a-zA-Z0-9]/g, "_");
  downloadJson(payload, `ssc2027_${safeSubj}.json`);
  showToast(`${activeSubject} exported! Send it on WhatsApp to import.`, "success");
});

document.getElementById("btnImportMerge").addEventListener("click", () => {
  const fileInput = document.getElementById("importFileInput");
  const file = fileInput.files?.[0];
  if (!file) {
    showImportStatus("✕ Import failed: Please choose a .json file first.", "error");
    return showToast("Import failed: choose a .json file first.", "error");
  }
  const reader = new FileReader();
  reader.onerror = () => {
    showImportStatus("✕ Import failed: Could not read the selected file.", "error");
    showToast("Import failed: could not read file.", "error");
  };
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed.type === "subject" && parsed.subject && parsed.tests && typeof parsed.tests === "object") {
        const validSubject = SUBJECTS.find((s) => s.key === parsed.subject);
        if (!validSubject) {
          showImportStatus(`✕ Import failed: Unknown subject "${parsed.subject}".`, "error");
          return showToast(`Import failed: unknown subject.`, "error");
        }
        state.tests[parsed.subject] = parsed.tests;
        saveState();
        loadDraftForCurrentST();
        renderEntryTab();
        const count = Object.keys(parsed.tests).filter((k) => {
          const m = parsed.tests[k]?.marks || {};
          return Object.keys(m).length > 0;
        }).length;
        const msg = `✓ Success: Imported ${parsed.subject} (${count} slip test${count === 1 ? "" : "s"} with marks) from "${file.name}".`;
        showImportStatus(msg, "success");
        showToast(`Imported ${parsed.subject} successfully!`, "success");
      } else if (parsed.type === "full" && parsed.data && parsed.data.tests && Array.isArray(parsed.data.students)) {
        state = parsed.data;
        saveState();
        updateHeaderInfo();
        loadDraftForCurrentST();
        renderSettingsTab();
        renderEntryTab();
        const totalConducted = getAllConductedTests().length;
        const msg = `✓ Success: Imported data (${state.students.length} students, ${totalConducted} conducted test${totalConducted === 1 ? "" : "s"}) from "${file.name}".`;
        showImportStatus(msg, "success");
        showToast("Data imported successfully!", "success");
      } else {
        showImportStatus("✕ Import failed: Unrecognized file format. Use a file exported by this app.", "error");
        showToast("Import failed: unrecognized file format.", "error");
      }
      fileInput.value = "";
    } catch {
      showImportStatus("✕ Import failed: The selected file is not valid JSON.", "error");
      showToast("Import failed: invalid JSON file.", "error");
    }
  };
  reader.readAsText(file);
});

document.getElementById("gradeScopeFilter").addEventListener("change", (e) => {
  gradeScope = e.target.value;
  renderGradesTab();
});

document.getElementById("btnToggleCriteria").addEventListener("click", (e) => {
  const box = document.getElementById("criteriaBox");
  box.classList.toggle("hidden");
  e.target.textContent = box.classList.contains("hidden") ? "Show Grade Rules" : "Hide Grade Rules";
});

document.getElementById("schoolNotesInput").addEventListener("input", (e) => {
  state.notes = e.target.value;
  saveState();
});

document.getElementById("btnSaveSchool").addEventListener("click", () => {
  state.school.name = document.getElementById("settingSchoolName").value.trim() || "ZPHS Madugula";
  state.school.udise = document.getElementById("settingUdise").value.trim() || "28170301007";
  saveState();
  updateHeaderInfo();
  showToast("School details saved.");
});

document.getElementById("btnAddStudent").addEventListener("click", () => {
  const inp = document.getElementById("newStudentName");
  const name = inp.value.trim();
  if (!name) return;
  state.students.push(name);
  inp.value = "";
  saveState();
  updateHeaderInfo();
  renderSettingsTab();
  showToast(`Added ${name}.`);
});

// Boot
initSubjectSelect();
updateHeaderInfo();
loadDraftForCurrentST();
renderEntryTab();
