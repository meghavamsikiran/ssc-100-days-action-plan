/* 100 Days Action Plan — Multi-Year, Configurable Subjects & Slip Tests */
const STORE_KEY = "ssc_action_plan_store_v3";
const LEGACY_STORAGE_KEY = "ssc2027_action_plan_v1";
const CLOUD_URL_KEY = "ssc_gsheet_webapp_url_v1";
const ACTIVE_YEAR_KEY = "ssc_active_year_v1";
const LAST_SYNCED_AT_KEY = "ssc_last_synced_at_v1";
const HAS_UNSYNCED_KEY = "ssc_has_unsynced_v1";
const DEFAULT_CLOUD_URL = "https://script.google.com/macros/s/AKfycbydt-9HQV5YiloMfyEX6bKE5SUz0wRR_uBOvX62X0ON8cmPCTkJU-GHdJQ-WX6AHjIFBg/exec";
const RESERVED_OBJECT_KEYS = new Set([
  "__PROTO__", "CONSTRUCTOR", "PROTOTYPE", "TOSTRING", "VALUEOF",
  "HASOWNPROPERTY", "ISPROTOTYPEOF", "PROPERTYISENUMERABLE", "TOLOCALESTRING"
]);

let storageWarningShown = false;
function safeStorageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeStorageSet(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch (err) {
    if (!storageWarningShown) {
      storageWarningShown = true;
      setTimeout(() => {
        if (typeof showToast === "function") {
          showToast("Browser storage is full or blocked — changes may not persist locally.", "error");
        }
      }, 0);
    }
    return false;
  }
}
function safeStorageRemove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

const DEFAULT_SUBJECTS = [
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

const LEGACY_DEFAULT_DATES = {
  1: "2026-12-07", 2: "2026-12-14", 3: "2026-12-21",
  4: "2026-12-28", 5: "2027-01-18", 6: "2027-01-25",
  7: "2027-02-01", 8: "2027-02-22", 9: "2027-03-08"
};

const DEFAULT_HOLIDAYS_2026_27 = [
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

// ---------- Helpers ----------
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSubjects() {
  return state.subjects;
}

function getMaxMarks() {
  return Math.max(5, Math.min(100, Number(state.maxMarks) || 20));
}

// Dynamic cutoffs scaled from maxMarks: for 20 marks -> Blooming 0-9, Rising 10-16, Shining 17-20
function getMarkCutoffsFor(maxM) {
  const m = Math.max(5, Math.min(100, Math.round(Number(maxM) || 20)));
  if (m === 20) return { bloomingMax: 9, risingMin: 10, risingMax: 16, shiningMin: 17 };
  const bloomingMax = Math.floor(m * 0.45);
  const risingMax = Math.floor(m * 0.8);
  return {
    bloomingMax,
    risingMin: bloomingMax + 1,
    risingMax,
    shiningMin: risingMax + 1
  };
}

function getMarkCutoffs() {
  return getMarkCutoffsFor(getMaxMarks());
}

function getTestMaxMarks(test) {
  if (test && test.maxMarks !== undefined && test.maxMarks !== null && test.maxMarks !== "") {
    const n = Math.round(Number(test.maxMarks));
    if (!Number.isNaN(n) && n >= 5 && n <= 100) return n;
  }
  return getMaxMarks();
}

function getTestDate(test, secFilter = "all") {
  if (!test || typeof test !== "object") return "";
  const sd = test.sectionDates && typeof test.sectionDates === "object" ? test.sectionDates : null;
  if (secFilter !== "all") {
    if (sd && Object.prototype.hasOwnProperty.call(sd, secFilter)) {
      return isValidISODate(sd[secFilter]) ? sd[secFilter] : "";
    }
    return isValidISODate(test.date) ? test.date : "";
  }
  if (sd) {
    for (const sec of getSections()) {
      if (Object.prototype.hasOwnProperty.call(sd, sec) && isValidISODate(sd[sec])) return sd[sec];
    }
    for (const k of Object.keys(sd)) {
      if (isValidISODate(sd[k])) return sd[k];
    }
    return "";
  }
  return isValidISODate(test.date) ? test.date : "";
}

function syncLegacyTestDate(test) {
  test.date = getTestDate(test, "all");
}

function getMaxPlannedSTOfAnySubject() {
  return Math.max(1, ...getSubjects().map((s) => s.maxST));
}

function getTotalPlannedST() {
  return getSubjects().reduce((sum, s) => sum + s.maxST, 0);
}

function getHighlightThresholds(strength) {
  const n = Number(strength);
  if (!Number.isFinite(n) || n <= 0) return { absent: 0, blooming: 0, shining: 0 };
  const s = Math.floor(n);
  return {
    absent: Math.min(s, Math.max(s >= 10 ? 3 : 1, Math.ceil(s * 0.15))),
    blooming: Math.min(s, Math.max(s >= 10 ? 5 : 1, Math.ceil(s * 0.25))),
    shining: Math.min(s, Math.max(s >= 10 ? 10 : 1, Math.ceil(s * 0.5)))
  };
}

function pluralTests(n) {
  return `${n} ${n === 1 ? "Test" : "Tests"}`;
}

function formatAvg(val) {
  if (val === "" || val === null || val === undefined || Number.isNaN(val)) return "";
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatPct(pct) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return "—";
  const rounded = Math.round(pct * 10) / 10;
  // Never round up onto 35/60 when strictly below, or down onto 45/80 when strictly above
  for (const th of [35, 60]) {
    if (pct < th && rounded >= th) {
      return `${(Math.floor(pct * 100 + 1e-9) / 100).toFixed(2)}%`;
    }
  }
  for (const th of [45, 80]) {
    if (pct > th && rounded <= th) {
      return `${(Math.ceil(pct * 100 - 1e-9) / 100).toFixed(2)}%`;
    }
  }
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

function isValidISODate(str) {
  if (typeof str !== "string") return false;
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const yyyy = Number(m[1]), mm = Number(m[2]), dd = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2000 || yyyy > 2100) return false;
  const d = new Date(yyyy, mm - 1, dd);
  return d.getFullYear() === yyyy && d.getMonth() === mm - 1 && d.getDate() === dd;
}

function isoToExcelDate(iso) {
  if (!isValidISODate(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateDMY(iso) {
  if (!iso) return "";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function cloneObj(o) {
  return JSON.parse(JSON.stringify(o));
}

function createEmptyTests(subjects) {
  const tests = {};
  subjects.forEach((s) => {
    tests[s.key] = {};
    for (let i = 1; i <= s.maxST; i++) {
      tests[s.key][i] = { date: "", marks: {} };
    }
  });
  return tests;
}

function normalizeSubjects(rawSubjects) {
  if (!Array.isArray(rawSubjects) || rawSubjects.length === 0) return cloneObj(DEFAULT_SUBJECTS);
  const seen = new Set();
  const list = [];
  rawSubjects.forEach((s) => {
    if (!s || typeof s !== "object") return;
    const name = String(s.name || s.key || "").trim().toUpperCase();
    if (!name) return;
    const key = String(s.key || name).trim().toUpperCase();
    if (RESERVED_OBJECT_KEYS.has(key) || seen.has(key)) return;
    seen.add(key);
    const short = String(s.short || name.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "SUB").trim().toUpperCase().slice(0, 5);
    const maxST = Math.max(1, Math.min(25, Math.round(Number(s.maxST) || 6)));
    list.push({ key, name, short, maxST });
  });
  return list.length > 0 ? list : cloneObj(DEFAULT_SUBJECTS);
}

function normalizeHolidays(rawHolidays) {
  if (!Array.isArray(rawHolidays)) return [];
  const seen = new Set();
  return rawHolidays
    .filter((h) => h && isValidISODate(h.date) && typeof h.label === "string" && h.label.trim())
    .map((h) => ({ date: h.date, label: h.label.trim() }))
    .filter((h) => {
      const k = `${h.date}|${h.label.toLowerCase()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function normalizeSections(rawSections) {
  if (!Array.isArray(rawSections) || rawSections.length === 0) return ["A"];
  const seen = new Set();
  const list = [];
  rawSections.forEach((sec) => {
    const s = String(sec ?? "").trim().toUpperCase();
    if (!s || seen.has(s)) return;
    seen.add(s);
    list.push(s);
  });
  return list.length > 0 ? list : ["A"];
}

function normalizeStudentSections(rawMap, studentsLen, sections) {
  const fallback = sections[0] || "A";
  const validSet = new Set(sections);
  const out = {};
  for (let i = 0; i < studentsLen; i++) {
    const val = rawMap && typeof rawMap === "object" ? String(rawMap[i] ?? "").trim().toUpperCase() : "";
    out[i] = validSet.has(val) ? val : fallback;
  }
  return out;
}

function getNextSectionLetter(existing) {
  const set = new Set(existing);
  for (let code = 65; code <= 90; code++) {
    const letter = String.fromCharCode(code);
    if (!set.has(letter)) return letter;
  }
  return `S${existing.length + 1}`;
}

function getSections() {
  if (!Array.isArray(state.sections) || state.sections.length === 0) state.sections = ["A"];
  return state.sections;
}

function getStudentSection(idx) {
  const secs = getSections();
  const val = state.studentSections?.[idx];
  return secs.includes(val) ? val : secs[0];
}

function getFilteredStudentIndices(secFilter = "all") {
  const out = [];
  for (let i = 0; i < state.students.length; i++) {
    if (secFilter === "all" || getStudentSection(i) === secFilter) out.push(i);
  }
  return out;
}

function normalizeYearData(parsed, fallbackYear = "2026-27") {
  const subjects = normalizeSubjects(parsed.subjects);
  const sections = normalizeSections(parsed.sections);
  const maxMarks = Math.max(5, Math.min(100, Math.round(Number(parsed.maxMarks) || 20)));
  const academicYear = typeof parsed.academicYear === "string" && parsed.academicYear.trim()
    ? parsed.academicYear.trim()
    : fallbackYear;
  // Preserve student indices when encountering blank names instead of shifting marks/sections;
  // only fall back to DEFAULT_STUDENTS when students is missing/non-array (not explicitly []).
  const finalStudents = Array.isArray(parsed.students)
    ? parsed.students.map((n, idx) => {
        const cleaned = String(n ?? "").trim().replace(/\s+/g, " ");
        return cleaned || `Student ${idx + 1}`;
      })
    : [...DEFAULT_STUDENTS];
  const studentSections = normalizeStudentSections(parsed.studentSections, finalStudents.length, sections);
  const tests = createEmptyTests(subjects);
  if (parsed.tests && typeof parsed.tests === "object") {
    subjects.forEach((s) => {
      const srcSubj = parsed.tests[s.key];
      if (!srcSubj || typeof srcSubj !== "object") return;
      for (let i = 1; i <= s.maxST; i++) {
        const t = srcSubj[i] || srcSubj[String(i)];
        if (t && typeof t === "object") {
          const normalizedTest = {
            date: isValidISODate(t.date) ? t.date : "",
            marks: t.marks && typeof t.marks === "object" ? { ...t.marks } : {}
          };
          if (t.sectionDates && typeof t.sectionDates === "object") {
            const sectionDates = {};
            Object.keys(t.sectionDates).forEach((sec) => {
              if (sections.includes(sec)) {
                sectionDates[sec] = isValidISODate(t.sectionDates[sec]) ? t.sectionDates[sec] : "";
              }
            });
            if (Object.keys(sectionDates).length > 0) normalizedTest.sectionDates = sectionDates;
          }
          if (t.maxMarks !== undefined && t.maxMarks !== null && t.maxMarks !== "") {
            const tm = Math.round(Number(t.maxMarks));
            if (!Number.isNaN(tm) && tm >= 5 && tm <= 100) normalizedTest.maxMarks = tm;
          }
          tests[s.key][i] = normalizedTest;
        }
      }
    });
  }
  const holidays = parsed.holidays !== undefined
    ? normalizeHolidays(parsed.holidays)
    : (academicYear === "2026-27" ? cloneObj(DEFAULT_HOLIDAYS_2026_27) : []);

  return {
    academicYear,
    maxMarks,
    school: {
      name: typeof parsed.school?.name === "string" && parsed.school.name.trim() ? parsed.school.name.trim() : "ZPHS Madugula",
      udise: typeof parsed.school?.udise === "string" && parsed.school.udise.trim() ? parsed.school.udise.trim() : "28170301007"
    },
    notes: typeof parsed.notes === "string" ? parsed.notes : "• Strongest Subject: \n• Subject Needing Immediate Focus (High Blooming Stars): \n• Action Plan for Next Slip Test: ",
    subjects,
    sections,
    studentSections,
    holidays,
    students: finalStudents,
    tests
  };
}

function createDefaultYear2026() {
  const subjects = cloneObj(DEFAULT_SUBJECTS);
  const tests = createEmptyTests(subjects);
  tests["TELUGU"][1] = {
    date: "2026-12-07",
    marks: { 0: "19", 1: "18", 2: "15", 3: "AB", 4: "12", 5: "6", 6: "5" }
  };
  const students = [...DEFAULT_STUDENTS];
  const sections = ["A"];
  return {
    academicYear: "2026-27",
    maxMarks: 20,
    school: { name: "ZPHS Madugula", udise: "28170301007" },
    notes: "• Strongest Subject: \n• Subject Needing Immediate Focus (High Blooming Stars): \n• Action Plan for Next Slip Test: ",
    subjects,
    sections,
    studentSections: normalizeStudentSections({}, students.length, sections),
    holidays: cloneObj(DEFAULT_HOLIDAYS_2026_27),
    students,
    tests
  };
}

let storeCorruptionWarning = false;

function loadStore() {
  let rawV3 = null;
  try {
    rawV3 = safeStorageGet(STORE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (parsed && parsed.years && typeof parsed.years === "object") {
        const yearKeys = Object.keys(parsed.years);
        if (yearKeys.length > 0) {
          const years = {};
          yearKeys.forEach((yk) => { years[yk] = normalizeYearData(parsed.years[yk], yk); });
          const savedActive = safeStorageGet(ACTIVE_YEAR_KEY);
          const activeYear = years[savedActive] ? savedActive : (years[parsed.activeYear] ? parsed.activeYear : yearKeys[0]);
          const schools = Array.isArray(parsed.schools) && parsed.schools.length > 0 ? parsed.schools : undefined;
          return schools ? { version: 3, activeYear, schools, years } : { version: 3, activeYear, years };
        }
      }
      storeCorruptionWarning = true;
      safeStorageSet(`${STORE_KEY}_corrupt_backup`, rawV3);
    }

    // Seamless migration from v1/v2 localStorage
    const rawLegacy = safeStorageGet(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy);
      if (legacy && typeof legacy === "object") {
        const migrated = normalizeYearData(legacy, "2026-27");
        if (!safeStorageGet("ssc2027_cleared_default_dates_v1")) {
          migrated.subjects.forEach((s) => {
            for (let i = 1; i <= s.maxST; i++) {
              const t = migrated.tests[s.key]?.[i];
              if (t && Object.keys(t.marks || {}).length === 0 && t.date === LEGACY_DEFAULT_DATES[i]) {
                t.date = "";
              }
            }
          });
        }
        const s = { version: 3, activeYear: "2026-27", years: { "2026-27": migrated } };
        safeStorageSet(STORE_KEY, JSON.stringify(s));
        return s;
      }
    }
  } catch {
    if (rawV3) {
      storeCorruptionWarning = true;
      safeStorageSet(`${STORE_KEY}_corrupt_backup`, rawV3);
    }
  }

  const initial = { version: 3, activeYear: "2026-27", years: { "2026-27": createDefaultYear2026() } };
  safeStorageSet(STORE_KEY, JSON.stringify(initial));
  return initial;
}

let store = loadStore();
let state = store.years[store.activeYear];
let activeSubject = state.subjects[0].key;
let activeST = 1;
let gradeScope = "all";
let gradeSubject = "all"; // "all" or subject key
let activeSection = "all"; // Shared section filter ("all" or "A", "B", "C", ...)
let editingStudentIdx = null; // Inline edit state for Student Roster cards
let entrySearch = "";
let gradeSearch = "";
let rosterSearch = "";

function filterIndicesBySearch(indices, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return indices;
  return indices.filter((idx) => (state.students[idx] || "").toLowerCase().includes(q));
}

// Draft editing state
let isEditing = false;
let isDirty = false;
let draftDate = "";
let draftMarks = {};
let draftErrors = {};
let draftDateError = "";

let cloudPushTimer = null;
let cloudPushInFlight = false;
let cloudPushQueued = false;
let lastSyncedUpdatedAt = safeStorageGet(LAST_SYNCED_AT_KEY) || "";
let hasLocalUnsyncedChanges = safeStorageGet(HAS_UNSYNCED_KEY) === "1";

function setLastSyncedUpdatedAt(val) {
  lastSyncedUpdatedAt = String(val || "");
  if (lastSyncedUpdatedAt) safeStorageSet(LAST_SYNCED_AT_KEY, lastSyncedUpdatedAt);
  else safeStorageRemove(LAST_SYNCED_KEY);
}

function setHasLocalUnsyncedChanges(flag) {
  hasLocalUnsyncedChanges = Boolean(flag);
  if (hasLocalUnsyncedChanges) safeStorageSet(HAS_UNSYNCED_KEY, "1");
  else safeStorageRemove(HAS_UNSYNCED_KEY);
}

function getCloudUrl() {
  const saved = safeStorageGet(CLOUD_URL_KEY);
  if (saved === "__DISCONNECTED__") return "";
  return (saved || DEFAULT_CLOUD_URL || "").trim();
}

function setCloudStatus(msg, type = "info", badgeText = null, badgeCls = null) {
  const statusEl = document.getElementById("cloudSyncStatus");
  const badgeEl = document.getElementById("cloudSyncBadge");
  if (statusEl) {
    statusEl.textContent = msg;
    statusEl.className = `inline-alert inline-alert-${type}`;
  }
  if (badgeEl && badgeText) {
    badgeEl.textContent = badgeText;
    badgeEl.className = `badge ${badgeCls || "badge-empty"}`;
  }
}

function isValidCloudUrl(url) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(\?.*)?$/.test(String(url || "").trim());
}

function buildNormalizedYearsMap(rawYears) {
  const out = {};
  if (!rawYears || typeof rawYears !== "object") return out;
  Object.keys(rawYears).forEach((yk) => {
    out[yk] = normalizeYearData(rawYears[yk], yk);
  });
  return out;
}

function getComparableStoreSnapshot(s) {
  const years = {};
  Object.keys(s?.years || {}).sort().forEach((yk) => {
    years[yk] = s.years[yk];
  });
  const schools = Array.isArray(s?.schools) ? s.schools : [];
  return JSON.stringify({ schools, years });
}

async function fetchCloudSnapshot(url) {
  const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`);
  const json = await res.json();
  if (!json || !json.ok) throw new Error(json?.error || "Failed to load");
  return json;
}

async function pushToCloud(silent = true, force = false) {
  const url = getCloudUrl();
  if (!url) return false;
  if (cloudPushInFlight) {
    cloudPushQueued = true;
    return false;
  }
  cloudPushInFlight = true;
  try {
    // Detect edits made from another device before overwriting the shared sheet
    if (lastSyncedUpdatedAt && !force) {
      const remoteCheck = await fetchCloudSnapshot(url);
      const remoteUpdatedAt = String(remoteCheck.updatedAt || "");
      if (!remoteCheck.empty && remoteUpdatedAt && remoteUpdatedAt !== lastSyncedUpdatedAt) {
        const remoteYears = buildNormalizedYearsMap(remoteCheck.store?.years);
        const sameData = getComparableStoreSnapshot({ schools: remoteCheck.store?.schools, years: remoteYears }) === getComparableStoreSnapshot(store);
        if (!sameData) {
          if (silent) {
            setCloudStatus("⚠ Conflict: another device updated the Google Sheet. Click 'Refresh Data' to load their latest changes or 'Push to Sheet' (under Advanced) to overwrite.", "error", "Conflict", "badge-blooming");
            showToast("Sync paused: another device saved newer data.", "error");
            return false;
          }
          const ok = confirm("Another device updated the Google Sheet since your last sync.\n\nClick OK to overwrite the sheet with your local data, or Cancel to load the latest from Google Sheet first.");
          if (!ok) {
            setCloudStatus("Push cancelled to protect newer changes on Google Sheet. Click 'Refresh Data' to load them.", "info", "Conflict", "badge-editing");
            return false;
          }
        }
      }
    }

    setCloudStatus("Syncing changes to Google Sheet...", "info", "Syncing...", "badge-editing");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(store)
    });
    const json = await res.json();
    if (!json || !json.ok) throw new Error(json?.error || "Sync failed");
    if (json.updatedAt) setLastSyncedUpdatedAt(json.updatedAt);
    setHasLocalUnsyncedChanges(false);
    const t = new Date().toLocaleTimeString();
    setCloudStatus(`✓ Connected & synced to Google Sheet at ${t}.`, "success", "Connected", "badge-saved");
    if (!silent) showToast("Pushed all data to Google Sheet!", "success");
    return true;
  } catch (err) {
    setCloudStatus(`✕ Could not push to Google Sheet: ${err.message || err}. Changes remain saved locally.`, "error", "Sync Error", "badge-blooming");
    if (!silent) showToast("Cloud push failed. Check Web App URL.", "error");
    return false;
  } finally {
    cloudPushInFlight = false;
    if (cloudPushQueued) {
      cloudPushQueued = false;
      if (hasLocalUnsyncedChanges && getCloudUrl()) {
        clearTimeout(cloudPushTimer);
        cloudPushTimer = setTimeout(() => pushToCloud(true), 250);
      }
    }
  }
}

function applyIncomingCloudStore(json) {
  const incomingYears = buildNormalizedYearsMap(json.store.years);
  const yearKeys = Object.keys(incomingYears);
  const localActiveYear = safeStorageGet(ACTIVE_YEAR_KEY) || store.activeYear;
  const nextActive = incomingYears[localActiveYear]
    ? localActiveYear
    : (incomingYears[json.store.activeYear] ? json.store.activeYear : yearKeys[0]);
  const incomingSchools = Array.isArray(json.store.schools)
    ? json.store.schools.filter((sc) => sc && typeof sc.name === "string" && sc.name.trim())
    : [];
  store = {
    version: 3,
    activeYear: nextActive,
    ...(incomingSchools.length > 0 ? { schools: incomingSchools } : {}),
    years: incomingYears
  };
  state = store.years[store.activeYear];
  safeStorageSet(ACTIVE_YEAR_KEY, store.activeYear);
  safeStorageSet(STORE_KEY, JSON.stringify(store));
  if (json.updatedAt) setLastSyncedUpdatedAt(json.updatedAt);
  setHasLocalUnsyncedChanges(false);
  ensureValidActiveSelection();
  updateDynamicLabels();
  rebuildSubjectSelect();
  rebuildGradeScopeFilter();
  loadDraftForCurrentST();
  const activeTab = document.querySelector(".tab-btn.active")?.dataset.tab || "entry";
  if (activeTab === "entry") renderEntryTab();
  if (activeTab === "grades") renderGradesTab();
  if (activeTab === "sheet1") renderSheet1Tab();
  if (activeTab === "sheet2") renderSheet2Tab();
  if (activeTab === "settings") renderSettingsTab();
}

const TYPING_GUARD_IDS = new Set([
  "cloudSyncUrlInput", "schoolNotesInput", "newStudentName", "settingSchoolName", "settingUdise",
  "settingMaxMarks", "newSubjectName", "newSubjectShort", "newSubjectMaxST",
  "newHolidayDate", "newHolidayLabel", "genStartDate", "genEndDate"
]);

function updateCloudButtons() {
  const disconnected = !getCloudUrl();
  const pullBtn = document.getElementById("btnCloudPull");
  const pushBtn = document.getElementById("btnCloudPush");
  const discBtn = document.getElementById("btnCloudDisconnect");
  if (pullBtn) pullBtn.disabled = disconnected;
  if (pushBtn) pushBtn.disabled = disconnected;
  if (discBtn) discBtn.disabled = disconnected;
}

async function pullFromCloud(silent = false) {
  const url = getCloudUrl();
  if (!url) return false;
  const activeId = document.activeElement?.id || "";
  if (silent && (isDirty || editingStudentIdx !== null || TYPING_GUARD_IDS.has(activeId))) {
    setCloudStatus("Editing in progress — cloud refresh paused to protect unsaved changes.", "info", "Connected", "badge-b");
    return false;
  }
  if (!silent && hasLocalUnsyncedChanges) {
    if (!confirm("You have local changes not yet synced to Google Sheet. Replace them with data from Google Sheet?")) {
      return false;
    }
  }
  // Cancel any pending debounced push so it cannot overwrite the fresh pull
  clearTimeout(cloudPushTimer);
  cloudPushTimer = null;
  try {
    setCloudStatus("Loading latest data from Google Sheet...", "info", "Syncing...", "badge-editing");
    const json = await fetchCloudSnapshot(url);
    if (json.empty || !json.store || !json.store.years) {
      setCloudStatus("Connected to Google Sheet (sheet is empty). Click 'Push to Sheet' to upload your current data.", "info", "Connected", "badge-b");
      if (!silent) showToast("Google Sheet is empty. Click Push to Sheet to upload.", "info");
      return true;
    }
    if (silent && hasLocalUnsyncedChanges) {
      const incomingYears = buildNormalizedYearsMap(json.store.years);
      const sameData = getComparableStoreSnapshot({ schools: json.store.schools, years: incomingYears }) === getComparableStoreSnapshot(store);
      if (sameData) {
        if (json.updatedAt) setLastSyncedUpdatedAt(json.updatedAt);
        setHasLocalUnsyncedChanges(false);
        const t = new Date().toLocaleTimeString();
        setCloudStatus(`✓ Synced with Google Sheet at ${t}.`, "success", "Connected", "badge-saved");
        return true;
      }
      setCloudStatus("⚠ Local changes haven't synced to Google Sheet yet. Click 'Push to Sheet' (under Advanced) to upload or 'Refresh Data' to load the cloud copy.", "error", "Unsynced", "badge-editing");
      return false;
    }
    applyIncomingCloudStore(json);
    const t = new Date().toLocaleTimeString();
    setCloudStatus(`✓ Synced from Google Sheet at ${t}.`, "success", "Connected", "badge-saved");
    if (!silent) showToast("Loaded latest data from Google Sheet!", "success");
    return true;
  } catch (err) {
    setCloudStatus(`✕ Could not pull from Google Sheet: ${err.message || err}. Using local data.`, "error", "Sync Error", "badge-blooming");
    if (!silent) showToast("Cloud pull failed. Check Web App URL.", "error");
    return false;
  }
}

function saveState() {
  store.years[store.activeYear] = state;
  safeStorageSet(STORE_KEY, JSON.stringify(store));
  if (getCloudUrl()) {
    setHasLocalUnsyncedChanges(true);
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => pushToCloud(true), 800);
  }
}

function getSavedTest(subjectKey, stNum) {
  if (!Object.prototype.hasOwnProperty.call(state.tests, subjectKey) || typeof state.tests[subjectKey] !== "object" || state.tests[subjectKey] === null) {
    state.tests[subjectKey] = Object.create(null);
  }
  if (!Object.prototype.hasOwnProperty.call(state.tests[subjectKey], stNum) || !state.tests[subjectKey][stNum]) {
    state.tests[subjectKey][stNum] = { date: "", marks: {} };
  }
  return state.tests[subjectKey][stNum];
}

function ensureValidActiveSelection() {
  const subj = getSubjects().find((s) => s.key === activeSubject) || getSubjects()[0];
  activeSubject = subj.key;
  if (activeST > subj.maxST || activeST < 1) activeST = 1;
  if (gradeScope !== "all" && Number(gradeScope) > getMaxPlannedSTOfAnySubject()) {
    gradeScope = "all";
  }
  if (activeSection !== "all" && !getSections().includes(activeSection)) {
    activeSection = "all";
  }
}

function parseAcademicYearBounds(yearLabel) {
  const m = String(yearLabel || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return null;
  const startY = Number(m[1]);
  const endShort = Number(m[2]);
  const centuryBase = Math.floor(startY / 100) * 100;
  const endY = endShort < (startY % 100) ? centuryBase + 100 + endShort : centuryBase + endShort;
  if (endY !== startY + 1) return null;
  return {
    startISO: `${startY}-04-01`,
    endISO: `${endY}-05-31`
  };
}

function validateAcademicYearLabel(label) {
  const trimmed = String(label || "").trim();
  if (!trimmed) return { valid: false, error: "Academic year cannot be empty." };
  const m = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (!m) return { valid: false, error: "Use format YYYY-YY (for example: 2027-28)." };
  const startY = Number(m[1]);
  const endShort = Number(m[2]);
  const expectedEndShort = (startY + 1) % 100;
  if (startY < 2020 || startY > 2099) {
    return { valid: false, error: `Academic year "${trimmed}" is out of range. Use 2020-21 through 2099-00.` };
  }
  if (endShort !== expectedEndShort) {
    return { valid: false, error: `Invalid academic year "${trimmed}". Example: ${startY}-${String(expectedEndShort).padStart(2, "0")}.` };
  }
  return { valid: true, value: trimmed };
}

function isDateWithinAcademicYear(iso, yearLabel) {
  const bounds = parseAcademicYearBounds(yearLabel);
  if (!bounds || !isValidISODate(iso)) return true;
  return iso >= bounds.startISO && iso <= bounds.endISO;
}

function rebuildSectionFilters() {
  const sections = getSections();
  if (activeSection !== "all" && !sections.includes(activeSection)) activeSection = "all";
  const allOpt = `<option value="all">All Sections${sections.length > 1 ? ` (${sections.length})` : ""}</option>`;
  const optsHtml = allOpt + sections.map((sec) => {
    const cnt = getFilteredStudentIndices(sec).length;
    return `<option value="${escapeHtml(sec)}">Section ${escapeHtml(sec)} (${cnt})</option>`;
  }).join("");
  ["entrySectionFilter", "gradeSectionFilter", "sheet1SectionFilter", "sheet2SectionFilter", "rosterSectionFilter"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = optsHtml;
    el.value = activeSection;
  });
  const newStuYear = document.getElementById("newStudentYear");
  if (newStuYear) {
    const years = Object.keys(store.years).sort();
    newStuYear.innerHTML = years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
    newStuYear.value = store.activeYear;
  }
  const newStuSec = document.getElementById("newStudentSection");
  if (newStuSec) {
    const targetYear = newStuYear?.value && store.years[newStuYear.value] ? store.years[newStuYear.value] : state;
    const targetSecs = Array.isArray(targetYear.sections) && targetYear.sections.length ? targetYear.sections : ["A"];
    const prev = newStuSec.value;
    newStuSec.innerHTML = targetSecs.map((sec) => `<option value="${escapeHtml(sec)}">Sec ${escapeHtml(sec)}</option>`).join("");
    newStuSec.value = targetSecs.includes(prev) ? prev : (activeSection !== "all" && targetSecs.includes(activeSection) ? activeSection : targetSecs[0]);
  }
}

function loadDraftForCurrentST() {
  ensureValidActiveSelection();
  const saved = getSavedTest(activeSubject, activeST);
  const savedDate = getTestDate(saved, activeSection);
  const stats = computeSTStats(activeSubject, activeST, activeSection);
  draftDate = savedDate;
  draftMarks = cloneObj(saved.marks || {});
  draftErrors = {};
  draftDateError = "";
  isDirty = false;
  isEditing = !(stats.hasActivity || Boolean(savedDate));
}

function showToast(msg, type = "info") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast toast-${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 3400);
}

function validateRawMark(val, maxM = getMaxMarks()) {
  if (val === undefined || val === null) return { valid: true, type: "empty", normalized: "" };
  const s = String(val).trim();
  if (s === "") return { valid: true, type: "empty", normalized: "" };
  if (s.toUpperCase() === "AB") return { valid: true, type: "ab", normalized: "AB" };
  if (/^-\d+$/.test(s)) {
    return { valid: false, error: "Marks cannot be less than 0." };
  }
  if (/^\d+$/.test(s)) {
    const num = Number(s);
    if (num > maxM) return { valid: false, error: `Marks cannot be more than ${maxM}.` };
    return { valid: true, type: "num", value: num, normalized: String(num) };
  }
  if (/^-?\d+\.\d+$/.test(s)) {
    return { valid: false, error: `Enter whole marks (0–${maxM}) only — no decimals.` };
  }
  return { valid: false, error: `Enter whole marks (0–${maxM}) or AB only.` };
}

function parseMark(val, maxM = getMaxMarks()) {
  const v = validateRawMark(val, maxM);
  if (!v.valid || v.type === "empty") return { type: "empty" };
  if (v.type === "ab") return { type: "ab" };
  return { type: "num", value: v.value };
}

function getTestCategory(num, maxM = getMaxMarks()) {
  const c = getMarkCutoffsFor(maxM);
  if (num >= c.shiningMin) return { label: "Shining Stars", cls: "badge-shining" };
  if (num >= c.risingMin) return { label: "Rising Stars", cls: "badge-rising" };
  return { label: "Blooming Stars", cls: "badge-blooming" };
}

function computeSTStats(subjectKey, stNum, secFilter = "all") {
  const test = getSavedTest(subjectKey, stNum);
  const maxM = getTestMaxMarks(test);
  const indices = getFilteredStudentIndices(secFilter);
  const total = indices.length;
  const c = getMarkCutoffsFor(maxM);
  let completed = 0, absent = 0, pending = 0, blooming = 0, rising = 0, shining = 0;

  indices.forEach((idx) => {
    const p = parseMark(test.marks[idx], maxM);
    if (p.type === "ab") absent++;
    else if (p.type === "num") {
      completed++;
      if (p.value <= c.bloomingMax) blooming++;
      else if (p.value <= c.risingMax) rising++;
      else shining++;
    } else pending++;
  });

  return {
    subject: subjectKey, stNum, label: `ST-${stNum}`, date: getTestDate(test, secFilter), maxMarks: maxM,
    total, completed, pending, absent, blooming, rising, shining,
    isConducted: completed > 0, hasActivity: completed > 0 || absent > 0
  };
}

function computeStudentGrades(studentIdx, scope = "all", useDraftForActive = false, subjectFilter = "all") {
  const allSubjs = getSubjects();
  const subjects = subjectFilter === "all" ? allSubjs : allSubjs.filter((s) => s.key === subjectFilter);
  const subjectPcts = {};
  const subjectTests = {};
  const subjectAbsents = {};
  const pctValues = [];
  let failCount = 0;
  let totalAbsents = 0;

  subjects.forEach((subj) => {
    let obtained = 0, maxPossible = 0, stCount = 0, abCount = 0;
    const readMark = (st) => (useDraftForActive && subj.key === activeSubject && st === activeST)
      ? draftMarks[studentIdx]
      : state.tests[subj.key]?.[st]?.marks?.[studentIdx];
    const readMaxM = (st) => getTestMaxMarks(state.tests[subj.key]?.[st]);

    if (scope === "all") {
      for (let st = 1; st <= subj.maxST; st++) {
        const stMaxM = readMaxM(st);
        const p = parseMark(readMark(st), stMaxM);
        if (p.type === "num") { obtained += p.value; maxPossible += stMaxM; stCount++; }
        else if (p.type === "ab") abCount++;
      }
    } else {
      const targetST = Number(scope);
      if (targetST <= subj.maxST) {
        const stMaxM = readMaxM(targetST);
        const p = parseMark(readMark(targetST), stMaxM);
        if (p.type === "num") { obtained = p.value; maxPossible = stMaxM; stCount = 1; }
        else if (p.type === "ab") abCount = 1;
      }
    }

    subjectTests[subj.key] = stCount;
    subjectAbsents[subj.key] = abCount;
    totalAbsents += abCount;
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
      subjectPcts, subjectTests, subjectAbsents, totalAbsents,
      subjectsCount: 0, lowestPct: null,
      grade: totalAbsents > 0 ? "AB" : "—",
      category: totalAbsents > 0 ? "Absent" : "No Marks",
      badgeCls: totalAbsents > 0 ? "badge-ab" : "badge-empty"
    };
  }

  const lowestPct = Math.min(...pctValues);
  let grade = "", category = "", badgeCls = "";
  if (failCount === 1) { grade = "D-1"; category = "Blooming Stars"; badgeCls = "badge-d"; }
  else if (failCount === 2) { grade = "D-2"; category = "Blooming Stars"; badgeCls = "badge-d"; }
  else if (failCount === 3) { grade = "D-3"; category = "Blooming Stars"; badgeCls = "badge-d"; }
  else if (failCount >= 4) { grade = "D-4"; category = "Blooming Stars"; badgeCls = "badge-d"; }
  else if (lowestPct <= 45) { grade = "D-5"; category = "Blooming Stars"; badgeCls = "badge-d5"; }
  else if (lowestPct < 60) { grade = "C"; category = "Rising Stars"; badgeCls = "badge-c"; }
  else if (lowestPct <= 80) { grade = "B"; category = "Rising Stars"; badgeCls = "badge-b"; }
  else { grade = "A"; category = "Shining Stars"; badgeCls = "badge-a"; }

  return { subjectPcts, subjectTests, subjectAbsents, totalAbsents, subjectsCount: pctValues.length, lowestPct, grade, category, badgeCls };
}

function getAllLoggedTests(secFilter = "all") {
  const list = [];
  getSubjects().forEach((subj) => {
    for (let st = 1; st <= subj.maxST; st++) {
      const stats = computeSTStats(subj.key, st, secFilter);
      if (stats.hasActivity) list.push(stats);
    }
  });
  list.sort((a, b) => {
    const da = a.date || "9999-99-99";
    const db = b.date || "9999-99-99";
    if (da !== db) return da.localeCompare(db);
    if (a.subject !== b.subject) return a.subject.localeCompare(b.subject);
    return a.stNum - b.stNum;
  });
  return list;
}

function getAllConductedTests(secFilter = "all") {
  return getAllLoggedTests(secFilter).filter((t) => t.isConducted);
}

function updateDynamicLabels() {
  const maxM = getMaxMarks();
  const c = getMarkCutoffs();
  const s = state.school;
  const totalStrength = state.students.length;
  const filteredStrength = getFilteredStudentIndices(activeSection).length;
  const secLabel = activeSection === "all"
    ? (getSections().length > 1 ? `All Sections (${getSections().length})` : "Section A")
    : `Section ${activeSection}`;
  const secText = activeSection === "all" ? (getSections().length > 1 ? ` · ${getSections().length} Sections` : "") : ` · Section ${activeSection}`;

  document.title = `100 Days Action Plan — 10th Class (${state.academicYear}) — ${s.name}`;
  document.getElementById("headerSchoolInfo").textContent =
    `${s.name} · 10th Class · Academic Year: ${state.academicYear}${secText} · UDISE: ${s.udise} · Strength: ${totalStrength}`;
  document.querySelectorAll('[data-school="year"]').forEach((el) => (el.textContent = state.academicYear));
  document.querySelectorAll('[data-school="section"]').forEach((el) => (el.textContent = secLabel));
  document.querySelectorAll('[data-school="name"]').forEach((el) => (el.textContent = s.name));
  document.querySelectorAll('[data-school="udise"]').forEach((el) => (el.textContent = s.udise));
  document.querySelectorAll('[data-school="strength"]').forEach((el) => (el.textContent = activeSection === "all" ? totalStrength : `${filteredStrength} (Sec ${activeSection})`));

  const headerYearSel = document.getElementById("headerYearSelect");
  if (headerYearSel) {
    const years = Object.keys(store.years).sort();
    headerYearSel.innerHTML = years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
    headerYearSel.value = store.activeYear;
  }

  document.getElementById("entryTableSubtitle").innerHTML =
    `Max Marks: ${maxM} · Enter whole marks (0–${maxM}) or tap <strong>AB</strong> for absent. Blank = Pending. Click <strong>Save</strong> to apply changes.`;
  document.getElementById("entryMarksHeader").textContent = `Marks (0–${maxM}) / AB`;

  document.getElementById("s1ColBlooming").innerHTML = `Blooming Stars<br>(0–${c.bloomingMax} Marks)`;
  document.getElementById("s1ColRising").innerHTML = `Rising Stars<br>(${c.risingMin}–${c.risingMax} Marks)`;
  document.getElementById("s1ColShining").innerHTML = `Shining Stars<br>(${c.shiningMin}–${maxM} Marks)`;

  document.getElementById("s2ColBlooming").innerHTML = `Avg Blooming<br>Stars (0–${c.bloomingMax})`;
  document.getElementById("s2ColRising").innerHTML = `Avg Rising<br>Stars (${c.risingMin}–${c.risingMax})`;
  document.getElementById("s2ColShining").innerHTML = `Avg Shining<br>Stars (${c.shiningMin}–${maxM})`;
}

function confirmDiscardIfDirty() {
  if (!isDirty) return true;
  return confirm("You have unsaved changes for this Slip Test. Discard them?");
}

function rebuildSubjectSelect() {
  ensureValidActiveSelection();
  const sel = document.getElementById("subjectSelect");
  sel.innerHTML = getSubjects().map(
    (s) => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.name)} (Max ${s.maxST} Slip ${s.maxST === 1 ? "Test" : "Tests"})</option>`
  ).join("");
  sel.value = activeSubject;
}

function rebuildGradeSubjectFilter() {
  const sel = document.getElementById("gradeSubjectFilter");
  if (!sel) return;
  const subjects = getSubjects();
  sel.innerHTML = `<option value="all">All Subjects</option>` +
    subjects.map((s) => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.name)}</option>`).join("");
  if (gradeSubject !== "all" && !subjects.some((s) => s.key === gradeSubject)) gradeSubject = "all";
  sel.value = gradeSubject;
}

function rebuildGradeScopeFilter() {
  const sel = document.getElementById("gradeScopeFilter");
  const selectedSubj = gradeSubject === "all" ? null : getSubjects().find((s) => s.key === gradeSubject);
  const maxST = selectedSubj ? selectedSubj.maxST : getMaxPlannedSTOfAnySubject();
  let html = `<option value="all">Overall (All STs)</option>`;
  for (let i = 1; i <= maxST; i++) {
    html += `<option value="${i}">ST-${i}</option>`;
  }
  sel.innerHTML = html;
  if (gradeScope !== "all" && Number(gradeScope) > maxST) gradeScope = "all";
  sel.value = gradeScope;
}

// ---------- Tab 1: Marks Entry ----------
function computeDraftStats(secFilter = activeSection) {
  const test = getSavedTest(activeSubject, activeST);
  const maxM = getTestMaxMarks(test);
  const indices = getFilteredStudentIndices(secFilter);
  const total = indices.length;
  const c = getMarkCutoffsFor(maxM);
  let completed = 0, absent = 0, pending = 0, invalid = 0, blooming = 0, rising = 0, shining = 0;
  indices.forEach((idx) => {
    const v = validateRawMark(draftMarks[idx], maxM);
    if (!v.valid) invalid++;
    else if (v.type === "empty") pending++;
    else if (v.type === "ab") absent++;
    else {
      completed++;
      if (v.value <= c.bloomingMax) blooming++;
      else if (v.value <= c.risingMax) rising++;
      else shining++;
    }
  });
  return { maxMarks: maxM, total, completed, pending, invalid, absent, blooming, rising, shining, isConducted: completed > 0, hasActivity: completed > 0 || absent > 0 };
}

function renderStatsGrid(stats) {
  const th = getHighlightThresholds(stats.total);
  const maxM = stats.maxMarks || getMaxMarks();
  const c = getMarkCutoffsFor(maxM);
  const invalidCard = stats.invalid > 0
    ? `<div class="stat-box red"><div class="label">Invalid</div><div class="val">${stats.invalid}</div></div>`
    : "";
  document.getElementById("entryStatsGrid").innerHTML = `
    <div class="stat-box"><div class="label">Total Students</div><div class="val">${stats.total}</div></div>
    <div class="stat-box"><div class="label">Completed</div><div class="val">${stats.completed}</div></div>
    <div class="stat-box"><div class="label">Pending</div><div class="val">${stats.pending}</div></div>
    ${invalidCard}
    <div class="stat-box ${th.absent > 0 && stats.absent >= th.absent ? "red" : ""}"><div class="label">Absent (AB)</div><div class="val">${stats.absent}</div></div>
    <div class="stat-box red"><div class="label">Blooming (0–${c.bloomingMax})</div><div class="val">${stats.blooming}</div></div>
    <div class="stat-box amber"><div class="label">Rising (${c.risingMin}–${c.risingMax})</div><div class="val">${stats.rising}</div></div>
    <div class="stat-box green"><div class="label">Shining (${c.shiningMin}–${maxM})</div><div class="val">${stats.shining}</div></div>
  `;
}

function renderDateError() {
  const errEl = document.getElementById("stDateError");
  const dateInput = document.getElementById("stDateInput");
  const wrap = dateInput && dateInput.closest ? dateInput.closest(".date-field") : null;
  if (draftDateError) {
    errEl.textContent = draftDateError;
    errEl.className = "field-error";
    if (dateInput) {
      dateInput.classList.add("is-invalid");
      dateInput.setAttribute("aria-invalid", "true");
    }
    if (wrap && wrap.classList) wrap.classList.add("is-invalid");
    return;
  }
  if (dateInput) {
    dateInput.classList.remove("is-invalid");
    dateInput.setAttribute("aria-invalid", "false");
  }
  if (wrap && wrap.classList) wrap.classList.remove("is-invalid");
  const holiday = draftDate ? (state.holidays || []).find((h) => h.date === draftDate) : null;
  if (holiday) {
    const cleanLabel = holiday.label.replace(/^[—\s]+|[—\s]+$/g, "");
    errEl.textContent = `⚠ ${formatDateDMY(draftDate)} is a holiday (${cleanLabel}). You can still save if a Slip Test was conducted on this date.`;
    errEl.className = "field-warning";
  } else {
    errEl.textContent = "";
    errEl.className = "field-error hidden";
  }
}

function renderValidationBanner() {
  const banner = document.getElementById("entryValidationBanner");
  const secIndices = getFilteredStudentIndices(activeSection);
  const secSet = new Set(secIndices);
  const errorKeys = Object.keys(draftErrors).filter((k) => secSet.has(Number(k)));
  const visibleSet = new Set(filterIndicesBySearch(secIndices, entrySearch));
  const parts = [];
  if (draftDateError) parts.push(`Date: ${draftDateError}`);
  if (errorKeys.length > 0) {
    const firstIdx = Number(errorKeys[0]);
    const firstStudent = state.students[firstIdx] || `Row ${firstIdx + 1}`;
    const hiddenHint = !visibleSet.has(firstIdx) && entrySearch.trim() ? " — hidden by search, clear search to fix" : "";
    parts.push(`${errorKeys.length} invalid mark ${errorKeys.length === 1 ? "entry" : "entries"} (e.g., ${firstStudent}: ${draftErrors[firstIdx]}${hiddenHint})`);
  }
  if (parts.length === 0) {
    banner.classList.add("hidden");
    banner.textContent = "";
    return;
  }
  banner.textContent = `✕ Please fix before saving: ${parts.join(" · ")}.`;
  banner.classList.remove("hidden");
}

function updateEntryButtons() {
  const badge = document.getElementById("entryModeBadge");
  const btnEdit = document.getElementById("btnEditTest");
  const btnSave = document.getElementById("btnSaveTest");
  const btnCancel = document.getElementById("btnCancelTest");
  const btnClear = document.getElementById("btnClearTest");
  const btnEditBottom = document.getElementById("btnEditTestBottom");
  const btnSaveBottom = document.getElementById("btnSaveTestBottom");
  const btnCancelBottom = document.getElementById("btnCancelTestBottom");
  const bottomStatus = document.getElementById("entryBottomStatus");
  const dateInput = document.getElementById("stDateInput");
  const saved = getSavedTest(activeSubject, activeST);
  const savedDate = getTestDate(saved, activeSection);
  const savedHasData = computeSTStats(activeSubject, activeST, activeSection).hasActivity || Boolean(savedDate);
  const secHasDraft = getFilteredStudentIndices(activeSection).some((idx) => draftMarks[idx] !== undefined && String(draftMarks[idx]).trim() !== "") || Boolean(draftDate);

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
    btnClear.disabled = !savedHasData && !isDirty && !secHasDraft;
    btnClear.title = activeSection === "all"
      ? "Clear all marks and date for this Slip Test"
      : `Clear marks and date for Section ${activeSection} in this Slip Test`;
    bottomStatus.textContent = isDirty ? "You have unsaved changes." : "Editing date & marks — click Save when done.";
    if (dateInput) {
      dateInput.disabled = false;
      syncDateFieldState(dateInput);
    }
  } else {
    badge.className = "badge badge-saved";
    badge.textContent = "Saved";
    btnEdit.classList.remove("hidden");
    btnSave.classList.add("hidden");
    btnCancel.classList.add("hidden");
    btnEditBottom.classList.remove("hidden");
    btnSaveBottom.classList.add("hidden");
    btnCancelBottom.classList.add("hidden");
    btnClear.disabled = true;
    btnClear.title = "Click Edit first to clear this Slip Test";
    bottomStatus.textContent = "All changes saved. Click Edit to change date or marks.";
    if (dateInput) {
      dateInput.disabled = true;
      syncDateFieldState(dateInput);
    }
  }
}

function renderEntryTab() {
  ensureValidActiveSelection();
  rebuildSubjectSelect();
  rebuildSectionFilters();
  const subj = getSubjects().find((x) => x.key === activeSubject);
  const savedTest = getSavedTest(activeSubject, activeST);
  const maxM = getTestMaxMarks(savedTest);
  const showSecBadge = getSections().length > 1;

  const scaleNote = savedTest.maxMarks !== undefined && maxM !== getMaxMarks() ? ` (saved scale; new tests use ${getMaxMarks()})` : "";
  document.getElementById("entryTableSubtitle").innerHTML =
    `Max Marks: ${maxM}${escapeHtml(scaleNote)} · Enter whole marks (0–${maxM}) or tap <strong>AB</strong> for absent. Blank = Pending. Click <strong>Save</strong> to apply changes.`;
  document.getElementById("entryMarksHeader").textContent = `Marks (0–${maxM}) / AB`;

  const stDateEl = document.getElementById("stDateInput");
  stDateEl.value = draftDate || "";
  syncDateFieldState(stDateEl);
  document.getElementById("stProgressText").textContent = `ST-${activeST} of ${subj.maxST}`;
  const secTag = activeSection !== "all" ? ` (Section ${escapeHtml(activeSection)})` : "";
  document.getElementById("entryTableTitle").innerHTML = `${escapeHtml(subj.name)} — ST-${activeST}${secTag} <span id="entryModeBadge" class="badge"></span>`;

  renderDateError();
  updateEntryButtons();
  renderValidationBanner();

  const pillsEl = document.getElementById("stPills");
  pillsEl.innerHTML = "";
  for (let i = 1; i <= subj.maxST; i++) {
    const stStats = computeSTStats(activeSubject, i, activeSection);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `st-pill ${i === activeST ? "active" : ""} ${stStats.hasActivity ? "has-data" : ""}`;
    btn.setAttribute("aria-pressed", i === activeST ? "true" : "false");
    const dateSuffix = stStats.date ? ` · ${escapeHtml(formatDateDMY(stStats.date))}` : "";
    btn.innerHTML = `<span class="dot"></span> ST-${i}${dateSuffix}`;
    btn.addEventListener("click", () => {
      if (i === activeST) return;
      if (!confirmDiscardIfDirty()) return;
      activeST = i;
      loadDraftForCurrentST();
      renderEntryTab();
    });
    pillsEl.appendChild(btn);
  }

  renderStatsGrid(isEditing ? computeDraftStats(activeSection) : computeSTStats(activeSubject, activeST, activeSection));

  const allSecIndices = getFilteredStudentIndices(activeSection);
  const visibleIndices = filterIndicesBySearch(allSecIndices, entrySearch);
  const entryCountEl = document.getElementById("entrySearchCount");
  if (entryCountEl) {
    entryCountEl.textContent = entrySearch.trim()
      ? `Showing ${visibleIndices.length} of ${allSecIndices.length} students`
      : "";
  }
  const entryClearBtn = document.getElementById("btnClearEntrySearch");
  if (entryClearBtn) entryClearBtn.classList.toggle("hidden", !entrySearch.trim());

  const tbody = document.getElementById("entryTableBody");
  tbody.innerHTML = "";
  if (allSecIndices.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:18px;color:#64748b;">No students mapped to Section ${escapeHtml(activeSection)} yet. Go to <strong>Settings &amp; Sync → Student Roster</strong> to assign students.</td></tr>`;
    ["btnEditTest", "btnSaveTest", "btnCancelTest", "btnEditTestBottom", "btnSaveTestBottom", "btnCancelTestBottom"].forEach((id) => {
      const b = document.getElementById(id);
      if (b) { b.disabled = true; if (id.includes("Save") || id.includes("Cancel")) b.classList.add("hidden"); }
    });
    document.getElementById("btnClearTest").disabled = true;
    document.getElementById("stDateInput").disabled = true;
    syncDateFieldState(document.getElementById("stDateInput"));
    return;
  }
  ["btnEditTest", "btnSaveTest", "btnEditTestBottom", "btnSaveTestBottom"].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.disabled = false;
  });
  if (visibleIndices.length === 0 && entrySearch.trim()) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:18px;color:#64748b;">No student matches "<strong>${escapeHtml(entrySearch.trim())}</strong>".</td></tr>`;
    return;
  }
  if (allSecIndices.length === 0) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No students mapped to ${escapeHtml(secLabel)} yet.</td></tr>`;
  } else if (visibleIndices.length === 0 && gradeSearch.trim()) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No student matches "<strong>${escapeHtml(gradeSearch.trim())}</strong>".</td></tr>`;
  }
  visibleIndices.forEach((idx) => {
    const studentName = state.students[idx];
    const secBadge = showSecBadge ? ` <span class="sec-badge">${escapeHtml(getStudentSection(idx))}</span>` : "";
    const rawVal = draftMarks[idx] ?? "";
    const v = validateRawMark(rawVal, maxM);
    const overall = computeStudentGrades(idx, "all", isEditing);
    const hasErr = Boolean(draftErrors[idx]);

    const pctText = v.valid && v.type === "num" ? formatPct((v.value / maxM) * 100) : "—";
    let catHtml = `<span class="badge badge-empty">—</span>`;
    let gradeHtml = `<span class="badge badge-empty">—</span>`;
    if (hasErr) {
      catHtml = `<span class="badge badge-blooming">Invalid</span>`;
    } else if (v.valid && v.type === "ab") {
      catHtml = `<span class="badge badge-ab">Absent</span>`;
      gradeHtml = `<span class="badge badge-ab">AB</span>`;
    } else if (v.valid && v.type === "num") {
      const cat = getTestCategory(v.value, maxM);
      catHtml = `<span class="badge ${cat.cls}">${escapeHtml(cat.label)}</span>`;
      gradeHtml = `<span class="badge ${overall.badgeCls}">${escapeHtml(overall.grade)}</span>`;
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="col-sno">${idx + 1}</td>
      <td class="col-name">${escapeHtml(studentName)}${secBadge}</td>
      <td>
        <div class="mark-control">
          <input type="text" id="mark-${idx}" name="mark-${idx}" class="mark-input ${hasErr ? "is-invalid" : ""}" inputmode="numeric" maxlength="3" enterkeyhint="next" placeholder="0–${maxM}"
            aria-label="Marks for ${escapeHtml(studentName)}" aria-invalid="${hasErr ? "true" : "false"}"
            value="${escapeHtml(rawVal)}" data-idx="${idx}" ${isEditing ? "" : "disabled"} />
          <button type="button" class="ab-btn ${v.valid && v.type === "ab" ? "active" : ""}" data-ab-idx="${idx}"
            aria-label="Mark ${escapeHtml(studentName)} absent" aria-pressed="${v.valid && v.type === "ab" ? "true" : "false"}" ${isEditing ? "" : "disabled"}>AB</button>
        </div>
      </td>
      <td class="cell-pct">${pctText}</td>
      <td class="cell-cat">${catHtml}</td>
      <td class="cell-grade">${gradeHtml}</td>
    `;
    tbody.appendChild(tr);
  });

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
        draftMarks[idx] = raw;
        delete draftErrors[idx];
        e.target.classList.remove("is-invalid");
      } else {
        const v = validateRawMark(trimmed, maxM);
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

    inp.addEventListener("blur", (e) => {
      const idx = Number(e.target.dataset.idx);
      const trimmed = String(e.target.value || "").trim();
      if (trimmed.toUpperCase() === "A") {
        const v = validateRawMark(trimmed, maxM);
        draftErrors[idx] = v.error;
        e.target.classList.add("is-invalid");
        e.target.setAttribute("aria-invalid", "true");
        updateRowAndDraftStats(idx, e.target.closest("tr"));
        renderValidationBanner();
      } else if (trimmed !== "") {
        const v = validateRawMark(trimmed, maxM);
        if (v.valid && (v.type === "num" || v.type === "ab") && e.target.value !== v.normalized) {
          e.target.value = v.normalized;
          draftMarks[idx] = v.normalized;
        }
      }
    });

    // Keyboard navigation: ArrowDown / Enter -> next student, ArrowUp -> previous student
    inp.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Enter") return;
      const inputs = Array.from(tbody.querySelectorAll(".mark-input:not(:disabled)"));
      const curPos = inputs.indexOf(e.target);
      if (curPos === -1) return;
      const nextPos = e.key === "ArrowUp" ? curPos - 1 : curPos + 1;
      if (nextPos >= 0 && nextPos < inputs.length) {
        e.preventDefault();
        inputs[nextPos].focus();
        inputs[nextPos].select();
      }
    });
  });

  tbody.querySelectorAll(".ab-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = Number(e.target.dataset.abIdx);
      const current = validateRawMark(draftMarks[idx], maxM);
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
  const maxM = getTestMaxMarks(getSavedTest(activeSubject, activeST));
  const rawVal = draftMarks[idx] ?? "";
  const v = validateRawMark(rawVal, maxM);
  const hasErr = Boolean(draftErrors[idx]);
  const overall = computeStudentGrades(idx, "all", isEditing);

  const isAb = v.valid && v.type === "ab";
  const abBtn = tr.querySelector(".ab-btn");
  abBtn.classList.toggle("active", isAb);
  abBtn.setAttribute("aria-pressed", isAb ? "true" : "false");
  const markInp = tr.querySelector(".mark-input");
  if (markInp) markInp.setAttribute("aria-invalid", hasErr ? "true" : "false");
  tr.querySelector(".cell-pct").textContent =
    v.valid && v.type === "num" ? formatPct((v.value / maxM) * 100) : "—";

  let catHtml = `<span class="badge badge-empty">—</span>`;
  let gradeHtml = `<span class="badge badge-empty">—</span>`;
  if (hasErr) {
    catHtml = `<span class="badge badge-blooming">Invalid</span>`;
  } else if (v.valid && v.type === "ab") {
    catHtml = `<span class="badge badge-ab">Absent</span>`;
    gradeHtml = `<span class="badge badge-ab">AB</span>`;
  } else if (v.valid && v.type === "num") {
    const cat = getTestCategory(v.value, maxM);
    catHtml = `<span class="badge ${cat.cls}">${escapeHtml(cat.label)}</span>`;
    gradeHtml = `<span class="badge ${overall.badgeCls}">${escapeHtml(overall.grade)}</span>`;
  }
  tr.querySelector(".cell-cat").innerHTML = catHtml;
  tr.querySelector(".cell-grade").innerHTML = gradeHtml;

  renderStatsGrid(computeDraftStats(activeSection));
}

// ---------- Tab 2: Student Grades ----------
function renderGradesTab() {
  rebuildGradeSubjectFilter();
  rebuildGradeScopeFilter();
  rebuildSectionFilters();
  const allSubjects = getSubjects();
  const subjects = gradeSubject === "all"
    ? allSubjects
    : allSubjects.filter((s) => s.key === gradeSubject);
  const showSecCol = getSections().length > 1;
  const allSecIndices = getFilteredStudentIndices(activeSection);
  const visibleIndices = filterIndicesBySearch(allSecIndices, gradeSearch);
  const gradeCountEl = document.getElementById("gradeSearchCount");
  if (gradeCountEl) {
    gradeCountEl.textContent = gradeSearch.trim()
      ? `Showing ${visibleIndices.length} of ${allSecIndices.length} students`
      : "";
  }
  const gradeClearBtn = document.getElementById("btnClearGradeSearch");
  if (gradeClearBtn) gradeClearBtn.classList.toggle("hidden", !gradeSearch.trim());

  const thead = document.getElementById("gradesTableHead");
  thead.innerHTML = `
    <tr>
      <th>S.No</th>
      <th class="left">Name of Student</th>
      ${showSecCol ? "<th>Sec</th>" : ""}
      ${subjects.map((s) => `<th title="${escapeHtml(s.name)}">${escapeHtml(s.short)}</th>`).join("")}
      <th>Lowest %</th>
      <th>Grade</th>
      <th>Category</th>
    </tr>
  `;

  const counts = { A: 0, B: 0, C: 0, D: 0, none: 0 };
  allSecIndices.forEach((idx) => {
    const gAll = computeStudentGrades(idx, gradeScope, false, gradeSubject);
    if (gAll.grade === "A") counts.A++;
    else if (gAll.grade === "B") counts.B++;
    else if (gAll.grade === "C") counts.C++;
    else if (gAll.grade.startsWith("D")) counts.D++;
    else counts.none++;
  });
  const tbody = document.getElementById("gradesTableBody");
  tbody.innerHTML = "";

  const subjectsWithData = subjects.filter((s) => {
    if (gradeScope === "all") {
      for (let st = 1; st <= s.maxST; st++) {
        if (computeSTStats(s.key, st, activeSection).isConducted) return true;
      }
      return false;
    }
    const targetST = Number(gradeScope);
    return targetST <= s.maxST && computeSTStats(s.key, targetST, activeSection).isConducted;
  });

  const scopeLabel = gradeScope === "all" ? "Overall (All STs)" : `ST-${gradeScope}`;
  const secLabel = activeSection === "all" ? "All Sections" : `Section ${activeSection}`;
  const subjScopeText = gradeSubject === "all"
    ? `Lowest subject % across ${subjectsWithData.length} of ${subjects.length} subjects.`
    : `Subject: ${subjects[0]?.name || gradeSubject}.`;
  document.getElementById("gradesSubtitle").textContent =
    `Year: ${state.academicYear} · ${secLabel} · Scope: ${scopeLabel} · Saved marks only · ${subjScopeText}`;

  const banner = document.getElementById("gradesScopeBanner");
  if (allSecIndices.length === 0) {
    banner.textContent = `No students mapped to ${secLabel} yet.`;
    banner.className = "inline-alert inline-alert-info";
  } else if (subjectsWithData.length === 0) {
    banner.textContent = `No saved marks for ${secLabel} (${scopeLabel}) yet.`;
    banner.className = "inline-alert inline-alert-info";
  } else if (gradeSubject === "all" && subjectsWithData.length < subjects.length) {
    const names = subjectsWithData.map((s) => s.short).join(", ");
    banner.textContent = `Provisional grades for ${secLabel} (${scopeLabel}): only ${subjectsWithData.length} of ${subjects.length} subjects entered (${names}). Final category requires all ${subjects.length} subjects.`;
    banner.className = "inline-alert inline-alert-info";
  } else {
    banner.className = "inline-alert hidden";
  }

  if (allSecIndices.length === 0) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No students mapped to ${escapeHtml(secLabel)} yet.</td></tr>`;
  } else if (visibleIndices.length === 0 && gradeSearch.trim()) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No student matches "<strong>${escapeHtml(gradeSearch.trim())}</strong>".</td></tr>`;
  }
  visibleIndices.forEach((idx) => {
    const name = state.students[idx];
    const g = computeStudentGrades(idx, gradeScope, false, gradeSubject);

    const subjCells = subjects.map((s) => {
      if (gradeScope !== "all" && Number(gradeScope) > s.maxST) {
        return `<td class="badge-empty" title="Not planned for ${escapeHtml(s.name)}">N/A</td>`;
      }
      const pct = g.subjectPcts[s.key];
      const ab = g.subjectAbsents[s.key];
      if (pct === null) {
        return ab > 0 ? `<td><span class="badge badge-ab">AB</span></td>` : `<td class="badge-empty">—</td>`;
      }
      const cls = pct > 80 ? "badge-a" : pct >= 60 ? "badge-b" : pct > 45 ? "badge-c" : pct >= 35 ? "badge-d5" : "badge-d";
      const metaParts = [];
      if (gradeScope === "all") metaParts.push(`${g.subjectTests[s.key]}/${s.maxST} ST`);
      if (ab > 0) metaParts.push(`${ab} AB`);
      const meta = metaParts.length ? `<span class="sub-meta">${escapeHtml(metaParts.join(" · "))}</span>` : "";
      return `<td><span class="badge ${cls}">${formatPct(pct)}</span>${meta}</td>`;
    }).join("");

    const gradeMeta = [];
    if (g.subjectsCount > 0 && g.subjectsCount < subjects.length) gradeMeta.push(`${g.subjectsCount}/${subjects.length} subj`);
    if (g.totalAbsents > 0) gradeMeta.push(`${g.totalAbsents} AB`);
    const metaHtml = gradeMeta.length ? `<span class="sub-meta">${escapeHtml(gradeMeta.join(" · "))}</span>` : "";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td class="left"><strong>${escapeHtml(name)}</strong></td>
      ${showSecCol ? `<td><span class="sec-badge">${escapeHtml(getStudentSection(idx))}</span></td>` : ""}
      ${subjCells}
      <td><strong>${formatPct(g.lowestPct)}</strong></td>
      <td><span class="badge ${g.badgeCls}">${escapeHtml(g.grade)}</span>${metaHtml}</td>
      <td>${escapeHtml(g.category)}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("gradeStatsGrid").innerHTML = `
    <div class="stat-box green"><div class="label">Shining Stars (A)</div><div class="val">${counts.A}</div></div>
    <div class="stat-box"><div class="label">Rising Stars (B)</div><div class="val">${counts.B}</div></div>
    <div class="stat-box amber"><div class="label">Rising Stars (C)</div><div class="val">${counts.C}</div></div>
    <div class="stat-box red"><div class="label">Blooming Stars (D1–D5)</div><div class="val">${counts.D}</div></div>
    <div class="stat-box"><div class="label">No Marks / AB Only</div><div class="val">${counts.none}</div></div>
  `;
}

// ---------- Tab 3 & 4: Sheet 1 & Sheet 2 ----------
function buildCombinedTimeline(secFilter = activeSection) {
  const logged = getAllLoggedTests(secFilter);
  const rows = [];
  logged.forEach((t) => rows.push({ kind: "test", sortDate: t.date || "9999-99-99", data: t }));
  (state.holidays || []).forEach((h) => rows.push({ kind: "holiday", sortDate: h.date, data: h }));
  rows.sort((a, b) => {
    if (a.sortDate !== b.sortDate) return a.sortDate.localeCompare(b.sortDate);
    if (a.kind !== b.kind) return a.kind === "test" ? -1 : 1;
    return 0;
  });
  return rows;
}

function renderSheet1Tab() {
  rebuildSectionFilters();
  updateDynamicLabels();
  const tbody = document.getElementById("sheet1Body");
  const tfoot = document.getElementById("sheet1Foot");
  const timeline = buildCombinedTimeline(activeSection);
  const conducted = getAllConductedTests(activeSection);
  const secStrength = getFilteredStudentIndices(activeSection).length;
  const th = getHighlightThresholds(secStrength);

  tbody.innerHTML = "";
  if (timeline.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="padding:18px;color:#64748b;">No slip tests or holidays entered for ${escapeHtml(state.academicYear)}.</td></tr>`;
  }
  timeline.forEach((row) => {
    const tr = document.createElement("tr");
    if (row.kind === "holiday") {
      tr.className = "holiday-row";
      tr.innerHTML = `<td></td><td>${escapeHtml(formatDateDMY(row.data.date))}</td><td colspan="8" class="holiday-label">${escapeHtml(row.data.label)}</td>`;
    } else {
      const d = row.data;
      if (!d.isConducted) tr.className = "ab-only-row";
      const dateText = d.date ? formatDateDMY(d.date) : "Date Not Set";
      const notes = [];
      if (d.maxMarks !== getMaxMarks()) notes.push(`Max ${d.maxMarks}`);
      if (!d.isConducted) notes.push(`All AB — excluded from avg`);
      const subjLabel = notes.length
        ? `<strong>${escapeHtml(d.subject)}</strong> <span class="sub-meta">(${escapeHtml(notes.join(" · "))})</span>`
        : `<strong>${escapeHtml(d.subject)}</strong>`;
      tr.innerHTML = `
        <td>${escapeHtml(d.label)}</td>
        <td>${escapeHtml(dateText)}</td>
        <td>${subjLabel}</td>
        <td>${d.total}</td>
        <td>${d.completed}</td>
        <td>${d.pending}</td>
        <td class="${th.absent > 0 && d.absent >= th.absent ? "hl-absent" : ""}">${d.absent}</td>
        <td class="${th.blooming > 0 && d.blooming >= th.blooming ? "hl-blooming" : ""}">${d.blooming}</td>
        <td>${d.rising}</td>
        <td class="${th.shining > 0 && d.shining >= th.shining ? "hl-shining" : ""}">${d.shining}</td>
      `;
    }
    tbody.appendChild(tr);
  });

  const avg = (key) => (conducted.length === 0 ? "" : formatAvg(conducted.reduce((s, r) => s + r[key], 0) / conducted.length));
  tfoot.innerHTML = `
    <tr>
      <td colspan="3" class="left">OVERALL AVERAGE (${pluralTests(conducted.length)})</td>
      <td>${avg("total")}</td>
      <td>${avg("completed")}</td>
      <td>${avg("pending")}</td>
      <td>${avg("absent")}</td>
      <td>${avg("blooming")}</td>
      <td>${avg("rising")}</td>
      <td>${avg("shining")}</td>
    </tr>
  `;
  document.getElementById("sheet1HighlightKey").textContent = secStrength === 0
    ? `Color Key (${activeSection === "all" ? "Strength 0" : `Section ${activeSection} Strength 0`}): No students in this section.`
    : `Color Key (${activeSection === "all" ? `Strength ${secStrength}` : `Section ${activeSection} Strength ${secStrength}`}): Red = Holiday/Sunday/2nd Sat · Shaded = Blooming Stars (≥${th.blooming}) · Underlined = Shining Stars (≥${th.shining}) · Bold Absent = ≥${th.absent}`;
}

function renderSheet2Tab() {
  rebuildSectionFilters();
  const tbody = document.getElementById("sheet2Body");
  const tfoot = document.getElementById("sheet2Foot");
  const allConducted = getAllConductedTests(activeSection);
  const subjects = getSubjects();

  tbody.innerHTML = "";
  subjects.forEach((subj, i) => {
    const tests = allConducted.filter((t) => t.subject === subj.key);
    const count = tests.length;
    const avg = (k) => (count > 0 ? formatAvg(tests.reduce((s, r) => s + r[k], 0) / count) : "");
    const scales = [...new Set(tests.map((t) => t.maxMarks))].sort((a, b) => a - b);
    const scaleNote = scales.some((m) => m !== getMaxMarks()) ? ` <span class="sub-meta">(Max ${scales.join(", ")})</span>` : "";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td><strong>${count}</strong></td>
      <td>${subj.maxST}</td>
      <td class="left"><strong>${escapeHtml(subj.name)}</strong>${scaleNote}</td>
      <td>${avg("total")}</td>
      <td>${avg("completed")}</td>
      <td>${avg("pending")}</td>
      <td>${avg("absent")}</td>
      <td>${avg("blooming")}</td>
      <td>${avg("rising")}</td>
      <td>${avg("shining")}</td>
    `;
    tbody.appendChild(tr);
  });

  const avgAll = (k) => (allConducted.length > 0 ? formatAvg(allConducted.reduce((s, r) => s + r[k], 0) / allConducted.length) : "");
  tfoot.innerHTML = `
    <tr>
      <td></td>
      <td>${allConducted.length}</td>
      <td>${getTotalPlannedST()}</td>
      <td class="left">OVERALL AVERAGE (${pluralTests(allConducted.length)})</td>
      <td>${avgAll("total")}</td>
      <td>${avgAll("completed")}</td>
      <td>${avgAll("pending")}</td>
      <td>${avgAll("absent")}</td>
      <td>${avgAll("blooming")}</td>
      <td>${avgAll("rising")}</td>
      <td>${avgAll("shining")}</td>
    </tr>
  `;
  document.getElementById("schoolNotesInput").value = state.notes || "";
}

// ---------- Tab 5: Settings, Years, Subjects, Holidays & Roster ----------
function shiftStudentMarksOnRemove(removedIdx) {
  getSubjects().forEach((s) => {
    for (let st = 1; st <= s.maxST; st++) {
      const oldMarks = state.tests[s.key]?.[st]?.marks || {};
      const nextMarks = {};
      for (let i = 0; i < state.students.length; i++) {
        if (i < removedIdx && oldMarks[i] !== undefined) nextMarks[i] = oldMarks[i];
        if (i > removedIdx && oldMarks[i] !== undefined) nextMarks[i - 1] = oldMarks[i];
      }
      state.tests[s.key][st].marks = nextMarks;
    }
  });

  const nextDraft = {};
  const nextErrs = {};
  const nextSec = {};
  for (let i = 0; i < state.students.length; i++) {
    if (i < removedIdx) {
      if (draftMarks[i] !== undefined) nextDraft[i] = draftMarks[i];
      if (draftErrors[i] !== undefined) nextErrs[i] = draftErrors[i];
      nextSec[i] = getStudentSection(i);
    } else if (i > removedIdx) {
      if (draftMarks[i] !== undefined) nextDraft[i - 1] = draftMarks[i];
      if (draftErrors[i] !== undefined) nextErrs[i - 1] = draftErrors[i];
      nextSec[i - 1] = getStudentSection(i);
    }
  }
  draftMarks = nextDraft;
  draftErrors = nextErrs;
  state.studentSections = nextSec;
}

function getHighestUsedST(subjectKey) {
  const subjTests = state.tests[subjectKey] || {};
  let highest = 0;
  Object.keys(subjTests).forEach((k) => {
    const num = Number(k);
    const t = subjTests[k];
    if (num > highest && t && (Object.keys(t.marks || {}).length > 0 || getTestDate(t, "all"))) {
      highest = num;
    }
  });
  return highest;
}

function renderSubjectsConfig() {
  const subjects = getSubjects();
  document.getElementById("subjectCount").textContent = subjects.length;
  document.getElementById("totalPlannedST").textContent = getTotalPlannedST();

  const tbody = document.getElementById("subjectsConfigBody");
  tbody.innerHTML = "";
  subjects.forEach((s, idx) => {
    let conducted = 0;
    for (let st = 1; st <= s.maxST; st++) {
      if (computeSTStats(s.key, st).isConducted) conducted++;
    }
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="left"><strong>${escapeHtml(s.name)}</strong></td>
      <td>${escapeHtml(s.short)}</td>
      <td>
        <span class="stepper">
          <button type="button" data-dec="${idx}" aria-label="Decrease max Slip Tests for ${escapeHtml(s.name)}" ${s.maxST <= 1 ? "disabled" : ""}>−</button>
          <span class="step-val">${s.maxST}</span>
          <button type="button" data-inc="${idx}" aria-label="Increase max Slip Tests for ${escapeHtml(s.name)}" ${s.maxST >= 25 ? "disabled" : ""}>+</button>
        </span>
      </td>
      <td>${conducted}</td>
      <td>
        <button type="button" class="btn btn-sm btn-danger-ghost" data-rm-subj="${idx}" ${subjects.length <= 1 ? "disabled" : ""}>Remove</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("button[data-inc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const s = state.subjects[Number(btn.dataset.inc)];
      if (s.maxST >= 25) return;
      s.maxST++;
      if (!state.tests[s.key]) state.tests[s.key] = {};
      if (!state.tests[s.key][s.maxST]) state.tests[s.key][s.maxST] = { date: "", marks: {} };
      saveState();
      renderSubjectsConfig();
      rebuildSubjectSelect();
      rebuildGradeScopeFilter();
      showToast(`${s.name} max Slip Tests increased to ${s.maxST}.`, "success");
    });
  });

  tbody.querySelectorAll("button[data-dec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const s = state.subjects[Number(btn.dataset.dec)];
      if (s.maxST <= 1) return;
      if (isDirty && activeSubject === s.key && activeST >= s.maxST && !confirmDiscardIfDirty()) return;
      const highestUsed = getHighestUsedST(s.key);
      if (s.maxST <= highestUsed) {
        if (!confirm(`ST-${s.maxST} in ${s.name} already has saved date or marks. Reducing to ${s.maxST - 1} will hide/remove ST-${s.maxST}. Continue?`)) {
          return;
        }
        delete state.tests[s.key][s.maxST];
      }
      const affectedActive = activeSubject === s.key && activeST >= s.maxST;
      s.maxST--;
      ensureValidActiveSelection();
      saveState();
      if (affectedActive || !isDirty) loadDraftForCurrentST();
      renderSubjectsConfig();
      rebuildSubjectSelect();
      rebuildGradeScopeFilter();
      showToast(`${s.name} max Slip Tests reduced to ${s.maxST}.`, "success");
    });
  });

  tbody.querySelectorAll("button[data-rm-subj]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.rmSubj);
      const s = state.subjects[idx];
      if (state.subjects.length <= 1) return showToast("Keep at least 1 subject.", "error");
      if (isDirty && activeSubject === s.key && !confirmDiscardIfDirty()) return;
      if (!confirm(`Remove subject "${s.name}" and all its Slip Test marks for ${state.academicYear}?`)) return;
      const wasActive = activeSubject === s.key;
      state.subjects.splice(idx, 1);
      delete state.tests[s.key];
      ensureValidActiveSelection();
      saveState();
      if (wasActive || !isDirty) loadDraftForCurrentST();
      renderSubjectsConfig();
      rebuildSubjectSelect();
      rebuildGradeScopeFilter();
      showToast(`Removed subject "${s.name}".`, "success");
    });
  });
}

function renderHolidaysConfig() {
  const list = state.holidays || [];
  document.getElementById("holidayCount").textContent = list.length;
  const clearBtn = document.getElementById("btnClearHolidays");
  if (clearBtn) clearBtn.disabled = list.length === 0;
  const container = document.getElementById("holidayList");
  container.innerHTML = "";
  if (list.length === 0) {
    container.innerHTML = `<p class="muted">No holidays added for ${escapeHtml(state.academicYear)} yet.</p>`;
    return;
  }
  list.forEach((h, idx) => {
    const div = document.createElement("div");
    div.className = "holiday-chip";
    div.innerHTML = `<span><strong>${escapeHtml(formatDateDMY(h.date))}</strong> · ${escapeHtml(h.label)}</span><button type="button" aria-label="Remove holiday ${escapeHtml(h.label)}" data-rm-hol="${idx}">&times;</button>`;
    container.appendChild(div);
  });
  container.querySelectorAll("button[data-rm-hol]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.holidays.splice(Number(btn.dataset.rmHol), 1);
      saveState();
      renderHolidaysConfig();
      showToast("Holiday removed.", "success");
    });
  });
}

function renderSectionsConfig() {
  const sections = getSections();
  document.getElementById("sectionCount").textContent = sections.length;
  const wrap = document.getElementById("sectionChips");
  wrap.innerHTML = "";
  sections.forEach((sec, idx) => {
    const cnt = getFilteredStudentIndices(sec).length;
    const chip = document.createElement("div");
    chip.className = "section-chip";
    chip.innerHTML = `<span>Section ${escapeHtml(sec)}</span><span class="sec-count">(${cnt})</span><button type="button" title="Remove Section ${escapeHtml(sec)}" aria-label="Remove Section ${escapeHtml(sec)}" data-rm-sec="${idx}" ${sections.length <= 1 ? "disabled" : ""}>&times;</button>`;
    wrap.appendChild(chip);
  });
  wrap.querySelectorAll("button[data-rm-sec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.rmSec);
      const sec = state.sections[idx];
      if (state.sections.length <= 1) return showToast("Keep at least 1 section.", "error");
      const fallbackSec = state.sections.find((s, i) => i !== idx);
      const affected = getFilteredStudentIndices(sec).length;
      const msg = affected > 0
        ? `Remove Section ${sec}? ${affected} student(s) in Section ${sec} will be moved safely to Section ${fallbackSec}.`
        : `Remove empty Section ${sec}?`;
      if (!confirm(msg)) return;
      for (let i = 0; i < state.students.length; i++) {
        if (getStudentSection(i) === sec) state.studentSections[i] = fallbackSec;
      }
      getSubjects().forEach((subj) => {
        for (let st = 1; st <= subj.maxST; st++) {
          const t = state.tests[subj.key]?.[st];
          if (t && t.sectionDates && Object.prototype.hasOwnProperty.call(t.sectionDates, sec)) {
            delete t.sectionDates[sec];
            syncLegacyTestDate(t);
          }
        }
      });
      state.sections.splice(idx, 1);
      if (activeSection === sec) activeSection = "all";
      editingStudentIdx = null;
      saveState();
      updateDynamicLabels();
      renderSettingsTab();
      showToast(`Removed Section ${sec}.`, "success");
    });
  });
}

function ensureSchoolsDirectory() {
  if (!Array.isArray(store.schools) || store.schools.length === 0) {
    store.schools = [{
      id: "sch_" + Date.now(),
      name: state.school?.name || "ZPHS Madugula",
      udise: state.school?.udise || "28170301007"
    }];
  }
  // Ensure active year's school exists in directory
  const exists = store.schools.some(
    (s) => s.name === state.school?.name && s.udise === state.school?.udise
  );
  if (!exists && state.school?.name) {
    store.schools.push({
      id: "sch_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name: state.school.name,
      udise: state.school.udise || ""
    });
  }
  return store.schools;
}

function getActiveSchoolProfileIndex() {
  const list = ensureSchoolsDirectory();
  const idx = list.findIndex((s) => s.name === state.school.name && s.udise === state.school.udise);
  return idx >= 0 ? idx : 0;
}

function renderSettingsTab() {
  const urlInp = document.getElementById("cloudSyncUrlInput");
  if (urlInp) urlInp.value = getCloudUrl();
  updateCloudButtons();
  if (!getCloudUrl()) {
    setCloudStatus("Data is currently saved locally in this browser. Connect a Google Sheet below under Advanced Sync Settings to sync across all devices automatically.", "info", "Not Connected", "badge-empty");
  }

  const yearSel = document.getElementById("yearSwitcher");
  const years = Object.keys(store.years).sort();
  yearSel.innerHTML = years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
  yearSel.value = store.activeYear;
  const delYearBtn = document.getElementById("btnDeleteYear");
  if (delYearBtn) {
    delYearBtn.disabled = years.length <= 1;
    delYearBtn.title = years.length <= 1 ? "Keep at least 1 academic year" : `Delete Academic Year ${store.activeYear}`;
  }

  const schList = ensureSchoolsDirectory();
  const schSel = document.getElementById("schoolProfileSelect");
  if (schSel) {
    const activeIdx = getActiveSchoolProfileIndex();
    schSel.innerHTML = schList.map((sc, i) => `<option value="${i}">${escapeHtml(sc.name)} (${escapeHtml(sc.udise)})</option>`).join("");
    schSel.value = String(activeIdx);
  }
  const delSchBtn = document.getElementById("btnDeleteSchool");
  if (delSchBtn) {
    delSchBtn.disabled = schList.length <= 1;
    delSchBtn.title = schList.length <= 1 ? "Keep at least 1 saved school" : "Delete selected school profile";
  }

  document.getElementById("settingSchoolName").value = state.school.name;
  document.getElementById("settingUdise").value = state.school.udise;
  document.getElementById("settingMaxMarks").value = getMaxMarks();
  document.getElementById("settingStrength").value = state.students.length;
  document.getElementById("rosterCount").textContent = state.students.length;

  renderSectionsConfig();
  rebuildSectionFilters();
  renderSubjectsConfig();
  renderHolidaysConfig();

  const sections = getSections();
  const allSecIndices = getFilteredStudentIndices(activeSection);
  const visibleIndices = filterIndicesBySearch(allSecIndices, rosterSearch);
  const rosterCountEl = document.getElementById("rosterSearchCount");
  if (rosterCountEl) {
    rosterCountEl.textContent = rosterSearch.trim()
      ? `Showing ${visibleIndices.length} of ${allSecIndices.length} students`
      : "";
  }
  const rosterClearBtn = document.getElementById("btnClearRosterSearch");
  if (rosterClearBtn) rosterClearBtn.classList.toggle("hidden", !rosterSearch.trim());

  const grid = document.getElementById("rosterGrid");
  grid.innerHTML = "";
  if (allSecIndices.length === 0) {
    grid.innerHTML = `<p class="muted">No students in Section ${escapeHtml(activeSection)} yet.</p>`;
    return;
  }
  if (visibleIndices.length === 0 && rosterSearch.trim()) {
    grid.innerHTML = `<p class="muted">No student matches "<strong>${escapeHtml(rosterSearch.trim())}</strong>".</p>`;
    return;
  }
  if (allSecIndices.length === 0) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No students mapped to ${escapeHtml(secLabel)} yet.</td></tr>`;
  } else if (visibleIndices.length === 0 && gradeSearch.trim()) {
    const colSpan = 5 + subjects.length + (showSecCol ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:18px;color:#64748b;">No student matches "<strong>${escapeHtml(gradeSearch.trim())}</strong>".</td></tr>`;
  }
  visibleIndices.forEach((idx) => {
    const name = state.students[idx];
    const curSec = getStudentSection(idx);
    const secOptions = sections.map((s) => `<option value="${escapeHtml(s)}" ${s === curSec ? "selected" : ""}>${escapeHtml(s)}</option>`).join("");
    const div = document.createElement("div");

    if (editingStudentIdx === idx) {
      const yearOptions = years.map((y) => `<option value="${escapeHtml(y)}" ${y === store.activeYear ? "selected" : ""}>${escapeHtml(y)}</option>`).join("");
      div.className = "roster-item is-editing";
      div.innerHTML = `
        <input type="text" id="roster-edit-name-${idx}" name="roster-edit-name-${idx}" class="roster-edit-input" data-edit-name="${idx}" value="${escapeHtml(name)}" maxlength="80" aria-label="Edit name for student ${idx + 1}" />
        <select id="roster-edit-year-${idx}" name="roster-edit-year-${idx}" class="roster-sec-select" data-edit-year="${idx}" aria-label="Edit academic year for ${escapeHtml(name)}">${yearOptions}</select>
        <select id="roster-edit-sec-${idx}" name="roster-edit-sec-${idx}" class="roster-sec-select" data-edit-sec="${idx}" aria-label="Edit section for ${escapeHtml(name)}">${secOptions}</select>
        <span class="roster-actions">
          <button type="button" class="btn btn-sm btn-secondary" data-edit-cancel="1">Cancel</button>
          <button type="button" class="btn btn-sm btn-primary" data-edit-save="${idx}">Save</button>
        </span>`;
    } else {
      div.className = "roster-item";
      div.innerHTML = `
        <span class="roster-name" title="${escapeHtml(name)}"><strong>${idx + 1}.</strong> ${escapeHtml(name)}</span>
        <span class="roster-actions">
          <select id="roster-sec-${idx}" name="roster-sec-${idx}" class="roster-sec-select" data-sec-idx="${idx}" aria-label="Section for ${escapeHtml(name)}">${secOptions}</select>
          <button type="button" class="edit-btn" title="Edit student name or section" aria-label="Edit ${escapeHtml(name)}" data-ed="${idx}">Edit</button>
          <button type="button" class="rm-btn" title="${state.students.length <= 1 ? "Keep at least 1 student" : "Remove student"}" aria-label="Remove ${escapeHtml(name)}" data-rm="${idx}" ${state.students.length <= 1 ? "disabled" : ""}>&times;</button>
        </span>`;
    }
    grid.appendChild(div);
  });

  grid.querySelectorAll("select[data-sec-idx]").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.secIdx);
      state.studentSections[idx] = e.target.value;
      saveState();
      renderSectionsConfig();
      rebuildSectionFilters();
      if (activeSection !== "all" && e.target.value !== activeSection) renderSettingsTab();
      showToast(`Moved "${state.students[idx]}" to Section ${e.target.value}.`, "success");
    });
  });

  grid.querySelectorAll("button[data-ed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      editingStudentIdx = Number(btn.dataset.ed);
      renderSettingsTab();
      const inp = grid.querySelector(`input[data-edit-name="${editingStudentIdx}"]`);
      if (inp) { inp.focus(); inp.select(); }
    });
  });

  grid.querySelectorAll("button[data-edit-cancel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      editingStudentIdx = null;
      renderSettingsTab();
    });
  });

  grid.querySelectorAll("select[data-edit-year]").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.editYear);
      const targetYear = store.years[e.target.value];
      const secSel = grid.querySelector(`select[data-edit-sec="${idx}"]`);
      if (!targetYear || !secSel) return;
      const targetSecs = Array.isArray(targetYear.sections) && targetYear.sections.length ? targetYear.sections : ["A"];
      const prev = secSel.value;
      secSel.innerHTML = targetSecs.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
      secSel.value = targetSecs.includes(prev) ? prev : targetSecs[0];
    });
  });

  grid.querySelectorAll("button[data-edit-save]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.editSave);
      const nameInp = grid.querySelector(`input[data-edit-name="${idx}"]`);
      const yearSelEl = grid.querySelector(`select[data-edit-year="${idx}"]`);
      const secSel = grid.querySelector(`select[data-edit-sec="${idx}"]`);
      const trimmed = (nameInp?.value || "").trim().replace(/\s+/g, " ");
      const targetYearKey = yearSelEl?.value || store.activeYear;
      const chosenSec = secSel?.value || getStudentSection(idx);
      if (!trimmed) return showToast("Student name cannot be empty.", "error");

      if (targetYearKey !== store.activeYear) {
        const targetYear = store.years[targetYearKey];
        if (!targetYear) return showToast("Target academic year not found.", "error");
        if (targetYear.students.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
          return showToast(`"${trimmed}" already exists in ${targetYearKey}.`, "error");
        }
        if (state.students.length <= 1) {
          return showToast("Keep at least 1 student in the current academic year.", "error");
        }
        if (!confirm(`Move "${trimmed}" from ${store.activeYear} to ${targetYearKey} (Section ${chosenSec})? Their marks in ${store.activeYear} will be removed.`)) {
          return;
        }
        shiftStudentMarksOnRemove(idx);
        state.students.splice(idx, 1);
        targetYear.students.push(trimmed);
        if (!targetYear.studentSections) targetYear.studentSections = {};
        targetYear.studentSections[targetYear.students.length - 1] = chosenSec;
        editingStudentIdx = null;
        saveState();
        updateDynamicLabels();
        renderSettingsTab();
        showToast(`Moved "${trimmed}" to ${targetYearKey} (Section ${chosenSec}).`, "success");
        return;
      }

      if (state.students.some((n, i) => i !== idx && n.toLowerCase() === trimmed.toLowerCase())) {
        return showToast(`"${trimmed}" is already in the student list.`, "error");
      }
      state.students[idx] = trimmed;
      state.studentSections[idx] = chosenSec;
      editingStudentIdx = null;
      saveState();
      updateDynamicLabels();
      renderSettingsTab();
      showToast(`Updated "${trimmed}" (${store.activeYear}, Section ${chosenSec}).`, "success");
    });
  });

  grid.querySelectorAll("input[data-edit-name]").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        grid.querySelector(`button[data-edit-save="${e.target.dataset.editName}"]`)?.click();
      } else if (e.key === "Escape") {
        editingStudentIdx = null;
        renderSettingsTab();
      }
    });
  });

  grid.querySelectorAll("button[data-rm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.rm);
      if (state.students.length <= 1) return showToast("Keep at least 1 student.", "error");
      const msg = isDirty
        ? `Remove "${state.students[idx]}"? Both saved marks and your open unsaved draft will be updated safely.`
        : `Remove "${state.students[idx]}" and delete their marks across all Slip Tests?`;
      if (!confirm(msg)) return;
      shiftStudentMarksOnRemove(idx);
      state.students.splice(idx, 1);
      if (editingStudentIdx === idx) editingStudentIdx = null;
      else if (editingStudentIdx !== null && editingStudentIdx > idx) editingStudentIdx--;
      saveState();
      updateDynamicLabels();
      renderSettingsTab();
      showToast("Student removed safely.", "success");
    });
  });
}

function safeSlug(str) {
  const cleaned = String(str || "export")
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "export";
}

// ---------- Excel Export ----------
async function downloadExcel() {
  if (typeof ExcelJS === "undefined") {
    showToast("Excel export library failed to load. Check internet connection and refresh.", "error");
    return;
  }

  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = `100 Days Action Plan (${state.academicYear})`;
    wb.created = new Date();

    const thinBorder = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } }
    };

    const maxM = getMaxMarks();
    const c = getMarkCutoffs();
    const secFilter = activeSection;
    const strength = getFilteredStudentIndices(secFilter).length;
    const th = getHighlightThresholds(strength);
    const secSuffix = secFilter === "all" ? "" : ` (SECTION ${secFilter})`;
    const titleBanner = `SSC ${state.academicYear}${secSuffix} - SUBJECT-WISE PERFORMANCE & AVERAGE ANALYSIS`;

    // SHEET 1
    const ws1 = wb.addWorksheet("1. Daily Slip Test Log", {
      views: [{ state: "frozen", ySplit: 5 }],
      pageSetup: {
        orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
        printTitlesRow: "1:5",
        margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
      }
    });
    ws1.columns = [
      { width: 12 }, { width: 14 }, { width: 24 }, { width: 12 }, { width: 13 },
      { width: 12 }, { width: 11 }, { width: 16 }, { width: 16 }, { width: 16 }
    ];

    ws1.mergeCells("A1:J1");
    ws1.getCell("A1").value = titleBanner;
    ws1.getCell("A1").font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF111827" } };
    ws1.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
    ws1.getRow(1).height = 26;

    ws1.mergeCells("A2:B2");
    ws1.getCell("A2").value = `SCHOOL (${state.academicYear}):`;
    ws1.getCell("A2").font = { bold: true, size: 10 };
    ws1.mergeCells("C2:E2");
    ws1.getCell("C2").value = secFilter === "all" ? state.school.name : `${state.school.name} — Sec ${secFilter}`;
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
    ws1.getCell("J2").value = strength;
    ws1.getCell("J2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    ws1.getCell("J2").font = { bold: true, size: 10 };
    ws1.getCell("J2").numFmt = "#,##0";
    for (let col = 1; col <= 10; col++) ws1.getCell(2, col).border = thinBorder;
    ws1.getRow(2).height = 20;

    ws1.mergeCells("A4:J4");
    ws1.getCell("A4").value = "1. DAILY SLIP TEST (ST) LOG";
    ws1.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
    ws1.getCell("A4").font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    ws1.getCell("A4").alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    ws1.getRow(4).height = 22;

    const r5 = ws1.getRow(5);
    r5.values = [
      "Slip Test\n(ST)", "Date of Test", "Subject", "Total\nStudents",
      "Completed\nStudents", "Pending\nStudents", "Absent",
      `Blooming\nStars\n(0-${c.bloomingMax} Marks)`,
      `Rising Stars\n(${c.risingMin}-${c.risingMax} Marks)`,
      `Shining\nStars\n(${c.shiningMin}-${maxM} Marks)`
    ];
    r5.height = 42;
    for (let col = 1; col <= 10; col++) {
      const cell = r5.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
      cell.font = { bold: true, size: 10, color: { argb: "FF111827" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = thinBorder;
    }

    const timeline = buildCombinedTimeline(secFilter);
    const startRow = 6;
    timeline.forEach((item, idx) => {
      const rowIdx = startRow + idx;
      const row = ws1.getRow(rowIdx);
      if (item.kind === "holiday") {
        row.getCell(2).value = isoToExcelDate(item.data.date);
        row.getCell(2).numFmt = "dd-mm-yyyy";
        ws1.mergeCells(`C${rowIdx}:J${rowIdx}`);
        row.getCell(3).value = item.data.label;
        for (let col = 1; col <= 10; col++) {
          const cell = row.getCell(col);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };
          cell.font = { italic: true, bold: true, size: 9.5, color: { argb: "FFB91C1C" } };
          cell.alignment = { horizontal: col === 3 ? "left" : "center", vertical: "middle", indent: col === 3 ? 1 : 0 };
          cell.border = thinBorder;
        }
        row.height = 18;
      } else {
        const d = item.data;
        row.getCell(1).value = d.label;
        if (d.date) { row.getCell(2).value = isoToExcelDate(d.date); row.getCell(2).numFmt = "dd-mm-yyyy"; }
        row.getCell(3).value = d.subject;
        row.getCell(4).value = { formula: `IF(OR(C${rowIdx}="",LEFT(C${rowIdx},1)="—"),"",$J$2)`, result: d.total };
        row.getCell(5).value = d.completed;
        row.getCell(6).value = d.pending;
        row.getCell(7).value = { formula: `IF(AND(ISNUMBER(D${rowIdx}),ISNUMBER(E${rowIdx})),D${rowIdx}-E${rowIdx}-IF(ISNUMBER(F${rowIdx}),F${rowIdx},0),"")`, result: d.absent };
        row.getCell(8).value = d.blooming;
        row.getCell(9).value = d.rising;
        row.getCell(10).value = d.shining;

        const bg = !d.isConducted ? "FFFFF7ED" : (idx % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA");
        const txtColor = "FF111827";
        for (let col = 1; col <= 10; col++) {
          const cell = row.getCell(col);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
          cell.font = { size: 10, color: { argb: txtColor } };
          cell.alignment = { horizontal: "center", vertical: "middle" };
          cell.border = thinBorder;
          if (col >= 4) cell.numFmt = "0";
        }
        if (th.absent > 0 && d.absent >= th.absent) row.getCell(7).font = { bold: true, size: 10 };
        if (th.blooming > 0 && d.blooming >= th.blooming) {
          row.getCell(8).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
          row.getCell(8).font = { bold: true, size: 10 };
        }
        if (th.shining > 0 && d.shining >= th.shining) row.getCell(10).font = { underline: true, bold: true, size: 10 };
        row.height = 19;
      }
    });

    const extraCount = 5;
    for (let e = 0; e < extraCount; e++) {
      const rowIdx = startRow + timeline.length + e;
      const row = ws1.getRow(rowIdx);
      row.getCell(2).numFmt = "dd-mm-yyyy";
      row.getCell(4).value = { formula: `IF(OR(C${rowIdx}="",LEFT(C${rowIdx},1)="—"),"",$J$2)` };
      row.getCell(7).value = { formula: `IF(AND(ISNUMBER(D${rowIdx}),ISNUMBER(E${rowIdx})),D${rowIdx}-E${rowIdx}-IF(ISNUMBER(F${rowIdx}),F${rowIdx},0),"")` };
      for (let col = 1; col <= 10; col++) {
        const cell = row.getCell(col);
        cell.border = thinBorder;
        cell.alignment = { horizontal: "center", vertical: "middle" };
        if (col >= 4) cell.numFmt = "0";
      }
      row.height = 18;
    }

    const lastDataRow = startRow + timeline.length + extraCount - 1;
    const avgRowIdx = lastDataRow + 1;
    const conductedTests = getAllConductedTests(secFilter);
    const avgVal = (k) => conductedTests.length ? Math.round((conductedTests.reduce((s, r) => s + r[k], 0) / conductedTests.length) * 10) / 10 : "";
    const colsMap = [
      [4, "D", "total"], [5, "E", "completed"], [6, "F", "pending"],
      [7, "G", "absent"], [8, "H", "blooming"], [9, "I", "rising"], [10, "J", "shining"]
    ];

    ws1.mergeCells(`A${avgRowIdx}:C${avgRowIdx}`);
    ws1.getCell(`A${avgRowIdx}`).value = {
      formula: `IF(COUNTIF(E${startRow}:E${lastDataRow},">0")=1,"OVERALL AVERAGE (1 Test)","OVERALL AVERAGE (" & COUNTIF(E${startRow}:E${lastDataRow},">0") & " Tests)")`,
      result: `OVERALL AVERAGE (${pluralTests(conductedTests.length)})`
    };
    colsMap.forEach(([col, colL, key]) => {
      ws1.getCell(avgRowIdx, col).value = {
        formula: `IF(COUNTIF(E${startRow}:E${lastDataRow},">0")>0,ROUND(AVERAGEIFS(${colL}${startRow}:${colL}${lastDataRow},E${startRow}:E${lastDataRow},">0"),1),"")`,
        result: avgVal(key)
      };
      ws1.getCell(avgRowIdx, col).numFmt = "General";
    });
    for (let col = 1; col <= 10; col++) {
      const cell = ws1.getCell(avgRowIdx, col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1D5DB" } };
      cell.font = { bold: true, size: 10 };
      cell.alignment = { horizontal: col === 1 ? "left" : "center", vertical: "middle" };
      cell.border = thinBorder;
    }
    ws1.getRow(avgRowIdx).height = 22;

    const keyRowIdx = avgRowIdx + 1;
    ws1.mergeCells(`A${keyRowIdx}:J${keyRowIdx}`);
    const allScales = [...new Set(conductedTests.map((t) => t.maxMarks))].sort((a, b) => a - b);
    const mixedScaleNote = allScales.some((m) => m !== maxM) ? `  |  Mixed scales: Max ${allScales.join(", ")}` : "";
    ws1.getCell(`A${keyRowIdx}`).value = strength === 0
      ? `Highlight Key (Strength 0): No students in this section.`
      : `Highlight Key (Monochrome Print Friendly, Strength ${strength}):  Shaded Box = High Blooming Stars (≥${th.blooming}, needs focus)  |  Underlined = Top Shining Stars (≥${th.shining})  |  Bold Absent = Absent ≥${th.absent} students${mixedScaleNote}`;
    ws1.getCell(`A${keyRowIdx}`).font = { italic: true, size: 9, color: { argb: "FF374151" } };
    ws1.getCell(`A${keyRowIdx}`).alignment = { horizontal: "center", vertical: "middle" };

    // SHEET 2 (fully dynamic for any number of subjects, matches web preview's 11 columns!)
    const subjects = getSubjects();
    const schoolBannerText = secFilter === "all" ? state.school.name : `${state.school.name} — Sec ${secFilter}`;
    const ws2 = wb.addWorksheet("2. Subject-Wise Analysis", {
      views: [{ state: "frozen", ySplit: 5 }],
      pageSetup: {
        orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: subjects.length > 15 ? 0 : 1,
        margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
      }
    });
    ws2.columns = [
      { width: 8 }, { width: 12 }, { width: 11 }, { width: 22 }, { width: 13 }, { width: 13 },
      { width: 13 }, { width: 11 }, { width: 16 }, { width: 16 }, { width: 16 }
    ];

    ws2.mergeCells("A1:K1");
    ws2.getCell("A1").value = titleBanner;
    ws2.getCell("A1").font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF111827" } };
    ws2.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
    ws2.getRow(1).height = 26;

    ws2.mergeCells("A2:B2");
    ws2.getCell("A2").value = `SCHOOL (${state.academicYear}):`;
    ws2.getCell("A2").font = { bold: true, size: 10 };
    ws2.mergeCells("C2:F2");
    ws2.getCell("C2").value = { formula: `IF('1. Daily Slip Test Log'!C2="","",'1. Daily Slip Test Log'!C2)`, result: schoolBannerText };
    ws2.getCell("C2").font = { bold: true, size: 10 };
    ws2.getCell("G2").value = "UDISE NO:";
    ws2.getCell("G2").font = { bold: true, size: 10 };
    ws2.mergeCells("H2:I2");
    ws2.getCell("H2").value = { formula: `IF('1. Daily Slip Test Log'!G2="","",'1. Daily Slip Test Log'!G2)`, result: state.school.udise };
    ws2.getCell("H2").font = { bold: true, size: 10 };
    ws2.getCell("J2").value = "STRENGTH:";
    ws2.getCell("J2").font = { bold: true, size: 10 };
    ws2.getCell("K2").value = { formula: `IF('1. Daily Slip Test Log'!J2="","",'1. Daily Slip Test Log'!J2 & " Students")`, result: `${strength} Students` };
    ws2.getCell("K2").font = { bold: true, size: 10 };
    for (let col = 1; col <= 11; col++) ws2.getCell(2, col).border = thinBorder;
    ws2.getRow(2).height = 20;

    ws2.mergeCells("A4:K4");
    ws2.getCell("A4").value = "2. SUBJECT-WISE DETAILED RESULTS & AVERAGES (AUTO-CALCULATED FROM SHEET 1)";
    ws2.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
    ws2.getCell("A4").font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    ws2.getCell("A4").alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    ws2.getRow(4).height = 22;

    const s2r5 = ws2.getRow(5);
    s2r5.values = [
      "S.No", "Tests\nConducted", "Max\nPlanned", "Subject", "Avg Total\nStudents",
      "Avg\nCompleted", "Avg\nPending", "Avg\nAbsent",
      `Avg Blooming\nStars (0-${c.bloomingMax})`,
      `Avg Rising\nStars (${c.risingMin}-${c.risingMax})`,
      `Avg Shining\nStars (${c.shiningMin}-${maxM})`
    ];
    s2r5.height = 38;
    for (let col = 1; col <= 11; col++) {
      const cell = s2r5.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
      cell.font = { bold: true, size: 10 };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = thinBorder;
    }

    const s1Ref = `'1. Daily Slip Test Log'`;
    const firstSubjRow = 6;
    subjects.forEach((subj, i) => {
      const rIdx = firstSubjRow + i;
      const row = ws2.getRow(rIdx);
      const matches = conductedTests.filter((t) => t.subject === subj.key);
      const mAvg = (k) => (matches.length ? Math.round((matches.reduce((s, r) => s + r[k], 0) / matches.length) * 10) / 10 : "");

      row.getCell(1).value = i + 1;
      row.getCell(2).value = {
        formula: `COUNTIFS(${s1Ref}!$C$${startRow}:$C$${lastDataRow},D${rIdx},${s1Ref}!$E$${startRow}:$E$${lastDataRow},">0")`,
        result: matches.length
      };
      row.getCell(3).value = subj.maxST;
      row.getCell(4).value = subj.name;
      colsMap.forEach(([s1Col, colL, key]) => {
        const s2Col = s1Col + 1;
        row.getCell(s2Col).value = {
          formula: `IF(COUNTIFS(${s1Ref}!$C$${startRow}:$C$${lastDataRow},D${rIdx},${s1Ref}!$E$${startRow}:$E$${lastDataRow},">0")>0,ROUND(AVERAGEIFS(${s1Ref}!${colL}$${startRow}:${colL}$${lastDataRow},${s1Ref}!$C$${startRow}:$C$${lastDataRow},D${rIdx},${s1Ref}!$E$${startRow}:$E$${lastDataRow},">0"),1),"")`,
          result: mAvg(key)
        };
        row.getCell(s2Col).numFmt = "General";
      });

      const bg = i % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA";
      for (let col = 1; col <= 11; col++) {
        const cell = row.getCell(col);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.font = { size: 10, bold: col === 4 };
        cell.alignment = { horizontal: col === 4 ? "left" : "center", vertical: "middle" };
        cell.border = thinBorder;
      }
      row.height = 20;
    });

    const lastSubjRow = firstSubjRow + subjects.length - 1;
    const sumRowIdx = lastSubjRow + 1;
    const sumRow = ws2.getRow(sumRowIdx);
    sumRow.getCell(2).value = { formula: `SUM(B${firstSubjRow}:B${lastSubjRow})`, result: conductedTests.length };
    sumRow.getCell(3).value = { formula: `SUM(C${firstSubjRow}:C${lastSubjRow})`, result: getTotalPlannedST() };
    sumRow.getCell(4).value = {
      formula: `IF(B${sumRowIdx}=1,"OVERALL AVERAGE (1 Test)","OVERALL AVERAGE (" & B${sumRowIdx} & " Tests)")`,
      result: `OVERALL AVERAGE (${pluralTests(conductedTests.length)})`
    };
    colsMap.forEach(([s1Col, colL, key]) => {
      const s2Col = s1Col + 1;
      sumRow.getCell(s2Col).value = {
        formula: `IF(COUNTIF(${s1Ref}!E${startRow}:E${lastDataRow},">0")>0,ROUND(AVERAGEIFS(${s1Ref}!${colL}${startRow}:${colL}${lastDataRow},${s1Ref}!E${startRow}:E${lastDataRow},">0"),1),"")`,
        result: avgVal(key)
      };
      sumRow.getCell(s2Col).numFmt = "General";
    });
    for (let col = 1; col <= 11; col++) {
      const cell = sumRow.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1D5DB" } };
      cell.font = { bold: true, size: 10 };
      cell.alignment = { horizontal: col === 4 ? "left" : "center", vertical: "middle" };
      cell.border = thinBorder;
    }
    sumRow.height = 22;

    const notesHdrRow = sumRowIdx + 2;
    ws2.mergeCells(`A${notesHdrRow}:K${notesHdrRow}`);
    ws2.getCell(`A${notesHdrRow}`).value = "Key Highlights & Action Focus (Type your school notes below):";
    ws2.getCell(`A${notesHdrRow}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    ws2.getCell(`A${notesHdrRow}`).font = { bold: true, size: 10 };
    ws2.getCell(`A${notesHdrRow}`).border = thinBorder;

    const notesText = state.notes || "";
    const wrappedLines = notesText.split(/\r?\n/).reduce((sum, ln) => sum + Math.max(1, Math.ceil(ln.length / 110)), 0);
    const notesTotalHeight = Math.max(72, wrappedLines * 16 + 16);
    ws2.mergeCells(`A${notesHdrRow + 1}:K${notesHdrRow + 3}`);
    ws2.getCell(`A${notesHdrRow + 1}`).value = notesText;
    ws2.getCell(`A${notesHdrRow + 1}`).alignment = { horizontal: "left", vertical: "top", wrapText: true };
    ws2.getCell(`A${notesHdrRow + 1}`).border = thinBorder;
    for (let r = notesHdrRow + 1; r <= notesHdrRow + 3; r++) ws2.getRow(r).height = Math.ceil(notesTotalHeight / 3);

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `SSC_${safeSlug(state.academicYear)}${secFilter === "all" ? "" : `_Sec_${safeSlug(secFilter)}`}_100_Days_Action_Plan_${safeSlug(state.school.name)}.xlsx`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("Excel file downloaded with both sheets & live formulas!", "success");
  } catch (err) {
    console.error("Excel export error:", err);
    showToast("Excel export failed. Please try again.", "error");
  }
}

// ---------- Event Listeners ----------
document.getElementById("subjectSelect").addEventListener("change", (e) => {
  if (!confirmDiscardIfDirty()) {
    e.target.value = activeSubject;
    return;
  }
  activeSubject = e.target.value;
  activeST = 1;
  loadDraftForCurrentST();
  renderEntryTab();
});

const ACTIVE_TAB_KEY = "ssc_active_tab_v1";

function activateTab(target, pushHistory = false) {
  const validTabs = ["entry", "grades", "sheet1", "sheet2", "settings"];
  const normalized = String(target || "").trim().toLowerCase();
  const tab = validTabs.includes(normalized) ? normalized : "entry";
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const isAct = b.dataset.tab === tab;
    b.classList.toggle("active", isAct);
    b.setAttribute("aria-selected", isAct ? "true" : "false");
    b.setAttribute("tabindex", isAct ? "0" : "-1");
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tab}`);
  });
  safeStorageSet(ACTIVE_TAB_KEY, tab);
  if (location.hash !== `#${tab}`) {
    if (pushHistory && typeof history.pushState === "function") {
      history.pushState(null, "", `#${tab}`);
    } else {
      history.replaceState(null, "", `#${tab}`);
    }
  }
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
  if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
    try { activeBtn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" }); } catch { /* ignore */ }
  }
  if (tab === "entry") {
    if (!isDirty) loadDraftForCurrentST();
    renderEntryTab();
  }
  if (tab === "grades") renderGradesTab();
  if (tab === "sheet1") renderSheet1Tab();
  if (tab === "sheet2") renderSheet2Tab();
  if (tab === "settings") renderSettingsTab();
}

const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
tabButtons.forEach((btn, i) => {
  btn.addEventListener("click", () => {
    activateTab(btn.dataset.tab, true);
  });
  btn.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    let nextIdx = i;
    if (e.key === "ArrowRight") nextIdx = (i + 1) % tabButtons.length;
    if (e.key === "ArrowLeft") nextIdx = (i - 1 + tabButtons.length) % tabButtons.length;
    if (e.key === "Home") nextIdx = 0;
    if (e.key === "End") nextIdx = tabButtons.length - 1;
    tabButtons[nextIdx].focus();
    activateTab(tabButtons[nextIdx].dataset.tab, true);
  });
});

window.addEventListener("hashchange", () => {
  const hashTab = (location.hash || "").replace("#", "");
  if (hashTab) activateTab(hashTab, false);
});

const navTabsEl = document.querySelector(".nav-tabs");
const navTabsWrapEl = document.querySelector(".nav-tabs-wrap");
if (navTabsEl && navTabsWrapEl) {
  const updateTabFade = () => {
    const atEnd = navTabsEl.scrollLeft + navTabsEl.clientWidth >= navTabsEl.scrollWidth - 12;
    navTabsWrapEl.classList.toggle("at-end", atEnd);
  };
  navTabsEl.addEventListener("scroll", updateTabFade);
  window.addEventListener("resize", updateTabFade);
  setTimeout(updateTabFade, 0);
}

function syncDateFieldState(inputEl) {
  if (!inputEl) return;
  const wrap = inputEl.closest ? inputEl.closest(".date-field") : null;
  if (!wrap || !wrap.classList) return;
  const val = String(inputEl.value || "").trim();
  const isEmpty = !val && !(inputEl.validity && inputEl.validity.badInput);
  wrap.classList.toggle("is-empty", isEmpty);
  const trigger = wrap.querySelector ? wrap.querySelector(".date-trigger") : null;
  if (trigger) {
    const placeholder = trigger.dataset.placeholder || "Select date";
    trigger.textContent = val ? formatDateDMY(val) : placeholder;
    trigger.disabled = Boolean(inputEl.disabled);
  }
}

// ---------- Single-Tap Custom Calendar Popup ----------
const CAL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
let calTargetInput = null;
let calViewYear = 2026;
let calViewMonth = 11;

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function renderCalendarModal() {
  const titleEl = document.getElementById("calTitle");
  const daysEl = document.getElementById("calDays");
  if (!titleEl || !daysEl) return;
  titleEl.textContent = `${CAL_MONTHS[calViewMonth]} ${calViewYear}`;
  daysEl.innerHTML = "";
  const firstDow = new Date(calViewYear, calViewMonth, 1).getDay();
  const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  const selectedIso = calTargetInput ? String(calTargetInput.value || "").trim() : "";
  const todayIso = getTodayISO();
  const holidayMap = new Map();
  (state.holidays || []).forEach((h) => {
    if (!holidayMap.has(h.date)) holidayMap.set(h.date, h.label.replace(/^[—\s]+|[—\s]+$/g, ""));
  });

  for (let i = 0; i < firstDow; i++) {
    const empty = document.createElement("span");
    empty.className = "cal-day is-empty";
    daysEl.appendChild(empty);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${calViewYear}-${String(calViewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.textContent = String(day);
    const holLabel = holidayMap.get(iso);
    const fullLabel = `${day} ${CAL_MONTHS[calViewMonth]} ${calViewYear}${holLabel ? ` — ${holLabel}` : ""}`;
    btn.setAttribute("aria-label", fullLabel);
    if (holLabel) {
      btn.classList.add("is-holiday");
      btn.title = holLabel;
    }
    if (iso === todayIso) btn.classList.add("is-today");
    if (iso === selectedIso) btn.classList.add("is-selected");
    btn.addEventListener("click", () => applyCalendarDate(iso));
    daysEl.appendChild(btn);
  }
}

function openCalendarModal(inputEl) {
  const modal = document.getElementById("calModal");
  if (!modal || !inputEl || inputEl.disabled) return;
  calTargetInput = inputEl;
  const trigger = document.getElementById(`${inputEl.id}Trigger`);
  if (trigger) trigger.setAttribute("aria-expanded", "true");
  const seedIso = isValidISODate(inputEl.value) ? inputEl.value : getTodayISO();
  const [y, m] = seedIso.split("-").map(Number);
  calViewYear = y;
  calViewMonth = m - 1;
  renderCalendarModal();
  modal.classList.remove("hidden");
  const focusTarget = modal.querySelector(".cal-day.is-selected")
    || modal.querySelector(".cal-day.is-today")
    || document.getElementById("calCloseBtn");
  if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
}

function closeCalendarModal() {
  const modal = document.getElementById("calModal");
  if (modal) modal.classList.add("hidden");
  const prev = calTargetInput;
  calTargetInput = null;
  if (prev) {
    const trigger = document.getElementById(`${prev.id}Trigger`);
    if (trigger) {
      trigger.setAttribute("aria-expanded", "false");
      if (typeof trigger.focus === "function") trigger.focus();
    }
  }
}

function applyCalendarDate(iso) {
  if (!calTargetInput) return;
  const input = calTargetInput;
  const changed = String(input.value || "") !== String(iso || "");
  input.value = iso;
  syncDateFieldState(input);
  closeCalendarModal();
  if (input.id === "stDateInput" && changed) {
    handleDateChange({ target: input });
  }
}

function initCustomDatePickers() {
  const modal = document.getElementById("calModal");
  if (modal) {
    document.getElementById("calBackdrop")?.addEventListener("click", closeCalendarModal);
    document.getElementById("calCloseBtn")?.addEventListener("click", closeCalendarModal);
    document.getElementById("calPrevMonth")?.addEventListener("click", () => {
      calViewMonth--;
      if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
      renderCalendarModal();
    });
    document.getElementById("calNextMonth")?.addEventListener("click", () => {
      calViewMonth++;
      if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
      renderCalendarModal();
    });
    document.getElementById("calTodayBtn")?.addEventListener("click", () => applyCalendarDate(getTodayISO()));
    document.getElementById("calClearBtn")?.addEventListener("click", () => applyCalendarDate(""));
    document.addEventListener("keydown", (e) => {
      if (modal.classList.contains("hidden")) return;
      if (e.key === "Escape") {
        closeCalendarModal();
        return;
      }
      if (e.key === "Tab") {
        const focusables = Array.from(modal.querySelectorAll("button:not(:disabled)"));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  ["stDateInput", "newHolidayDate", "genStartDate", "genEndDate"].forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;
    const wrap = input.closest ? input.closest(".date-field") : null;
    if (!wrap || (wrap.querySelector && wrap.querySelector(".date-trigger"))) return;
    const phSpan = wrap.querySelector ? wrap.querySelector(".date-placeholder") : null;
    const placeholder = (phSpan && phSpan.textContent) || "Select date";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "date-trigger";
    btn.id = `${id}Trigger`;
    btn.dataset.placeholder = placeholder;
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "calModal");
    btn.setAttribute("aria-label", id === "stDateInput" ? "Date of Test" : (input.getAttribute("aria-label") || "Choose date"));
    btn.addEventListener("click", () => openCalendarModal(input));
    wrap.appendChild(btn);
    syncDateFieldState(input);
  });
}

function handleDateChange(e) {
  const input = e.target;
  if (input.validity && input.validity.badInput) {
    draftDate = "";
    draftDateError = "Please enter a valid date.";
  } else {
    const val = String(input.value || "").trim();
    draftDate = val;
    draftDateError = val && !isValidISODate(val) ? "Please pick a valid date." : "";
  }
  syncDateFieldState(input);
  isDirty = true;
  renderDateError();
  renderValidationBanner();
  updateEntryButtons();
}
document.getElementById("stDateInput").addEventListener("input", handleDateChange);
document.getElementById("stDateInput").addEventListener("change", handleDateChange);
["newHolidayDate", "genStartDate", "genEndDate"].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const sync = () => syncDateFieldState(el);
  el.addEventListener("input", sync);
  el.addEventListener("change", sync);
});

function handleEditTest() {
  isEditing = true;
  isDirty = false;
  draftErrors = {};
  draftDateError = "";
  renderEntryTab();
}

function handleSaveTest() {
  const saved = getSavedTest(activeSubject, activeST);
  const maxM = getTestMaxMarks(saved);
  const targetIndices = getFilteredStudentIndices(activeSection);
  const cleanedMarks = activeSection === "all" ? {} : cloneObj(saved.marks || {});
  draftErrors = {};
  draftDateError = "";

  targetIndices.forEach((idx) => {
    const v = validateRawMark(draftMarks[idx], maxM);
    if (!v.valid) draftErrors[idx] = v.error;
    else if (v.type === "ab" || v.type === "num") cleanedMarks[idx] = v.normalized;
    else delete cleanedMarks[idx];
  });

  const dateEl = document.getElementById("stDateInput");
  const dateDisplayVal = dateEl.value.trim();
  const hasMarksInScope = targetIndices.some((idx) => cleanedMarks[idx] !== undefined);
  if (dateEl.validity && dateEl.validity.badInput) {
    draftDateError = "Please enter a valid date.";
  } else if (dateDisplayVal !== "") {
    if (!isValidISODate(dateDisplayVal)) draftDateError = "Please pick a valid date.";
    else draftDate = dateDisplayVal;
  } else if (hasMarksInScope) {
    draftDateError = "Date is required before saving marks.";
  } else {
    draftDate = "";
  }

  if (draftDateError || Object.keys(draftErrors).length > 0) {
    renderEntryTab();
    showToast(draftDateError ? draftDateError : `Cannot save: fix invalid marks (whole 0–${maxM} or AB).`, "error");
    return;
  }

  if (draftDate && !isDateWithinAcademicYear(draftDate, state.academicYear)) {
    const ok = confirm(`Date ${formatDateDMY(draftDate)} is outside Academic Year ${state.academicYear}. Save it under ${state.academicYear} anyway?`);
    if (!ok) return;
  }

  const hadSavedInScope = computeSTStats(activeSubject, activeST, activeSection).hasActivity || Boolean(getTestDate(saved, activeSection));
  if (dateDisplayVal === "" && !hasMarksInScope && !hadSavedInScope) {
    showToast("Nothing to save — enter a date and marks (or AB) first.", "info");
    return;
  }
  if (dateDisplayVal !== "" && !hasMarksInScope) {
    showToast("Enter at least one student's marks (or AB) before saving.", "error");
    return;
  }

  const nextTest = { date: draftDate, marks: cleanedMarks };
  if (activeSection !== "all") {
    const nextSectionDates = {};
    getSections().forEach((sec) => {
      nextSectionDates[sec] = sec === activeSection ? draftDate : getTestDate(saved, sec);
    });
    nextTest.sectionDates = nextSectionDates;
    syncLegacyTestDate(nextTest);
  }
  const hasAnyMarks = Object.keys(cleanedMarks).length > 0;
  const hasAnyDate = Boolean(nextTest.date) || (nextTest.sectionDates && Object.values(nextTest.sectionDates).some(Boolean));
  if (!hasAnyMarks && !hasAnyDate) {
    state.tests[activeSubject][activeST] = { date: "", marks: {} };
    saveState();
    loadDraftForCurrentST();
    renderEntryTab();
    showToast(`Cleared ${activeSubject} ST-${activeST} (no date or marks remaining).`, "info");
    return;
  }
  if (saved.maxMarks !== undefined) {
    nextTest.maxMarks = maxM;
  } else if (hasAnyMarks) {
    nextTest.maxMarks = maxM;
  }
  state.tests[activeSubject][activeST] = nextTest;
  saveState();
  loadDraftForCurrentST();
  renderEntryTab();
  showToast(`Saved ${activeSubject} ST-${activeST}${activeSection === "all" ? "" : ` (Section ${activeSection})`} successfully!`, "success");
}

function handleCancelTest() {
  const wasDirty = isDirty;
  loadDraftForCurrentST();
  renderEntryTab();
  showToast(wasDirty ? "Unsaved changes cancelled." : "Exited edit mode.", "info");
}

document.getElementById("btnEditTest").addEventListener("click", handleEditTest);
document.getElementById("btnEditTestBottom").addEventListener("click", handleEditTest);
document.getElementById("btnSaveTest").addEventListener("click", handleSaveTest);
document.getElementById("btnSaveTestBottom").addEventListener("click", handleSaveTest);
document.getElementById("btnCancelTest").addEventListener("click", handleCancelTest);
document.getElementById("btnCancelTestBottom").addEventListener("click", handleCancelTest);

document.getElementById("btnClearTest").addEventListener("click", () => {
  if (!isEditing) return showToast("Click Edit first to clear this Slip Test.", "info");
  if (activeSection === "all") {
    if (!confirm(`Clear all marks AND date for ${activeSubject} ST-${activeST}?`)) return;
    state.tests[activeSubject][activeST] = { date: "", marks: {} };
    saveState();
    loadDraftForCurrentST();
    renderEntryTab();
    showToast(`Cleared ${activeSubject} ST-${activeST} (marks and date).`, "info");
    return;
  }
  if (!confirm(`Clear marks and date for Section ${activeSection} in ${activeSubject} ST-${activeST}?`)) return;
  const saved = getSavedTest(activeSubject, activeST);
  const nextMarks = cloneObj(saved.marks || {});
  getFilteredStudentIndices(activeSection).forEach((idx) => { delete nextMarks[idx]; });
  const nextSectionDates = {};
  getSections().forEach((sec) => {
    nextSectionDates[sec] = sec === activeSection ? "" : getTestDate(saved, sec);
  });
  const hasRemainingDate = Object.values(nextSectionDates).some(Boolean);
  const hasRemainingMarks = Object.keys(nextMarks).length > 0;
  if (!hasRemainingDate && !hasRemainingMarks) {
    state.tests[activeSubject][activeST] = { date: "", marks: {} };
  } else {
    const updated = { date: "", marks: nextMarks, sectionDates: nextSectionDates };
    if (saved.maxMarks !== undefined) updated.maxMarks = saved.maxMarks;
    syncLegacyTestDate(updated);
    state.tests[activeSubject][activeST] = updated;
  }
  saveState();
  loadDraftForCurrentST();
  renderEntryTab();
  showToast(`Cleared Section ${activeSection} in ${activeSubject} ST-${activeST} (marks and date).`, "info");
});

document.getElementById("btnDownloadExcel").addEventListener("click", downloadExcel);

function switchActiveYear(nextYearKey) {
  if (!store.years[nextYearKey]) return;
  if (!confirmDiscardIfDirty()) {
    updateDynamicLabels();
    const ys = document.getElementById("yearSwitcher");
    if (ys) ys.value = store.activeYear;
    return;
  }
  store.activeYear = nextYearKey;
  safeStorageSet(ACTIVE_YEAR_KEY, nextYearKey);
  state = store.years[store.activeYear];
  activeST = 1;
  gradeScope = "all";
  gradeSubject = "all";
  editingStudentIdx = null;
  ensureValidActiveSelection();
  safeStorageSet(STORE_KEY, JSON.stringify(store));
  updateDynamicLabels();
  rebuildSubjectSelect();
  rebuildGradeScopeFilter();
  loadDraftForCurrentST();
  const activeTab = document.querySelector(".tab-btn.active")?.dataset.tab || "entry";
  if (activeTab === "entry") renderEntryTab();
  if (activeTab === "grades") renderGradesTab();
  if (activeTab === "sheet1") renderSheet1Tab();
  if (activeTab === "sheet2") renderSheet2Tab();
  if (activeTab === "settings") renderSettingsTab();
  showToast(`Switched to Academic Year ${state.academicYear}.`, "info");
}

document.getElementById("headerYearSelect").addEventListener("change", (e) => {
  switchActiveYear(e.target.value);
});

// Academic Year Switcher & + New Year
document.getElementById("yearSwitcher").addEventListener("change", (e) => {
  switchActiveYear(e.target.value);
});

["entrySectionFilter", "gradeSectionFilter", "sheet1SectionFilter", "sheet2SectionFilter", "rosterSectionFilter"].forEach((id) => {
  document.getElementById(id).addEventListener("change", (e) => {
    if (!confirmDiscardIfDirty()) {
      e.target.value = activeSection;
      return;
    }
    activeSection = e.target.value;
    if (id === "rosterSectionFilter") editingStudentIdx = null;
    loadDraftForCurrentST();
    updateDynamicLabels();
    if (id === "entrySectionFilter") renderEntryTab();
    if (id === "gradeSectionFilter") renderGradesTab();
    if (id === "sheet1SectionFilter") renderSheet1Tab();
    if (id === "sheet2SectionFilter") renderSheet2Tab();
    if (id === "rosterSectionFilter") renderSettingsTab();
  });
});

document.getElementById("btnAddSection").addEventListener("click", () => {
  const next = getNextSectionLetter(getSections());
  state.sections.push(next);
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Added Section ${next}! You can now map students to it below.`, "success");
});

document.getElementById("btnRenameYear").addEventListener("click", () => {
  const oldKey = store.activeYear;
  const nextLabel = prompt(`Rename Academic Year "${oldKey}" (format YYYY-YY, e.g., 2027-28):`, oldKey);
  if (nextLabel === null) return;
  const vYear = validateAcademicYearLabel(nextLabel);
  if (!vYear.valid) return showToast(vYear.error, "error");
  const newKey = vYear.value;
  if (newKey === oldKey) return;
  if (store.years[newKey]) return showToast(`Academic year "${newKey}" already exists.`, "error");

  state.academicYear = newKey;
  store.years[newKey] = state;
  delete store.years[oldKey];
  store.activeYear = newKey;
  safeStorageSet(ACTIVE_YEAR_KEY, newKey);
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Renamed Academic Year "${oldKey}" to "${newKey}".`, "success");
});

document.getElementById("btnDeleteYear").addEventListener("click", () => {
  const years = Object.keys(store.years).sort();
  if (years.length <= 1) return showToast("Keep at least 1 academic year.", "error");
  const delKey = store.activeYear;
  const conductedCount = getAllConductedTests("all").length;
  const ok = confirm(
    `Delete Academic Year "${delKey}" (${state.students.length} students, ${pluralTests(conductedCount)})?\n\nThis cannot be undone and will remove it from Google Sheets sync as well.`
  );
  if (!ok) return;

  delete store.years[delKey];
  const remaining = Object.keys(store.years).sort();
  store.activeYear = remaining[0];
  safeStorageSet(ACTIVE_YEAR_KEY, store.activeYear);
  state = store.years[store.activeYear];
  activeST = 1;
  gradeScope = "all";
  gradeSubject = "all";
  activeSection = "all";
  editingStudentIdx = null;
  ensureValidActiveSelection();
  saveState();
  updateDynamicLabels();
  rebuildSubjectSelect();
  rebuildGradeScopeFilter();
  loadDraftForCurrentST();
  renderSettingsTab();
  showToast(`Deleted Academic Year "${delKey}". Now viewing "${store.activeYear}".`, "success");
});

document.getElementById("btnNewYear").addEventListener("click", () => {
  if (!confirmDiscardIfDirty()) return;
  const suggestion = (() => {
    const m = state.academicYear.match(/^(\d{4})-(\d{2})$/);
    if (!m) return "2027-28";
    const y = Number(m[1]) + 1;
    return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
  })();
  const yearLabel = prompt("Enter new Academic Year (format YYYY-YY, e.g., 2027-28):", suggestion);
  if (yearLabel === null) return;
  const vYear = validateAcademicYearLabel(yearLabel);
  if (!vYear.valid) return showToast(vYear.error, "error");
  const trimmed = vYear.value;
  if (store.years[trimmed]) return showToast(`Academic year "${trimmed}" already exists.`, "error");

  const copiedSubjects = cloneObj(state.subjects);
  store.years[trimmed] = {
    academicYear: trimmed,
    maxMarks: getMaxMarks(),
    school: cloneObj(state.school),
    notes: "• Strongest Subject: \n• Subject Needing Immediate Focus (High Blooming Stars): \n• Action Plan for Next Slip Test: ",
    subjects: copiedSubjects,
    sections: ["A"],
    studentSections: { 0: "A" },
    holidays: [],
    students: ["Student 1"],
    tests: createEmptyTests(copiedSubjects)
  };
  store.activeYear = trimmed;
  safeStorageSet(ACTIVE_YEAR_KEY, trimmed);
  state = store.years[trimmed];
  activeSubject = state.subjects[0].key;
  activeST = 1;
  gradeScope = "all";
  gradeSubject = "all";
  activeSection = "all";
  editingStudentIdx = null;
  saveState();
  updateDynamicLabels();
  rebuildSubjectSelect();
  rebuildGradeScopeFilter();
  loadDraftForCurrentST();
  renderSettingsTab();
  showToast(`Created ${trimmed}! Your ${Object.keys(store.years).length - 1} previous year(s) are safely preserved.`, "success");
});

document.getElementById("schoolProfileSelect").addEventListener("change", (e) => {
  const list = ensureSchoolsDirectory();
  const sc = list[Number(e.target.value)];
  if (!sc) return;
  state.school = { name: sc.name, udise: sc.udise };
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Switched school to "${sc.name}" (${sc.udise}).`, "success");
});

document.getElementById("btnAddSchool").addEventListener("click", () => {
  const nameRaw = prompt("Enter new School Name:");
  if (nameRaw === null) return;
  const name = nameRaw.trim().slice(0, 100);
  if (!name) return showToast("School name cannot be empty.", "error");
  const udiseRaw = prompt(`Enter 11-digit UDISE Number for "${name}":`);
  if (udiseRaw === null) return;
  const udise = udiseRaw.trim().slice(0, 30);
  if (!/^\d{11}$/.test(udise) || /^0+$/.test(udise)) return showToast("UDISE number must be 11 valid digits.", "error");
  const list = ensureSchoolsDirectory();
  if (list.some((s) => s.udise.toLowerCase() === udise.toLowerCase())) {
    return showToast(`A school with UDISE "${udise}" is already saved.`, "error");
  }
  list.push({ id: "sch_" + Date.now(), name, udise });
  state.school = { name, udise };
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Added and selected "${name}" (${udise}).`, "success");
});

document.getElementById("btnDeleteSchool").addEventListener("click", () => {
  const list = ensureSchoolsDirectory();
  if (list.length <= 1) return showToast("Keep at least 1 saved school.", "error");
  const idx = getActiveSchoolProfileIndex();
  const target = list[idx];
  const otherYears = Object.keys(store.years).filter(
    (yk) => yk !== store.activeYear && store.years[yk].school?.udise === target.udise
  );
  if (otherYears.length > 0) {
    return showToast(`Cannot delete "${target.name}" — still used by Academic Year(s): ${otherYears.join(", ")}.`, "error");
  }
  if (!confirm(`Delete school profile "${target.name}" (${target.udise})?`)) return;
  list.splice(idx, 1);
  const next = list[0];
  state.school = { name: next.name, udise: next.udise };
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Deleted "${target.name}". Switched to "${next.name}".`, "success");
});

document.getElementById("btnSaveSchool").addEventListener("click", () => {
  const name = document.getElementById("settingSchoolName").value.trim().slice(0, 100);
  const udise = document.getElementById("settingUdise").value.trim();
  const maxMRaw = document.getElementById("settingMaxMarks").value.trim();
  const maxM = Number(maxMRaw);
  if (!name) return showToast("School name cannot be empty.", "error");
  if (!/^\d{11}$/.test(udise) || /^0+$/.test(udise)) return showToast("UDISE number must be 11 valid digits.", "error");
  if (!maxMRaw || !Number.isInteger(maxM) || maxM < 5 || maxM > 100) {
    return showToast("Max Marks must be a whole number between 5 and 100.", "error");
  }
  const list = ensureSchoolsDirectory();
  const activeIdx = getActiveSchoolProfileIndex();
  if (list.some((s, i) => i !== activeIdx && s.udise.toLowerCase() === udise.toLowerCase())) {
    return showToast(`Another saved school already uses UDISE "${udise}".`, "error");
  }
  const oldSchool = list[activeIdx];
  const sharedWithOtherYears = oldSchool && Object.keys(store.years).some(
    (yk) => yk !== store.activeYear && store.years[yk].school?.udise === oldSchool.udise
  );
  let targetSchoolIdx = activeIdx;
  if (sharedWithOtherYears && oldSchool.name !== name && oldSchool.udise === udise) {
    return showToast("Another academic year shares this school. Change the UDISE number to save it as a separate school profile.", "error");
  }
  if (sharedWithOtherYears && oldSchool.udise !== udise) {
    list.push({ id: "sch_" + Date.now(), name, udise });
    targetSchoolIdx = list.length - 1;
  } else if (list[activeIdx]) {
    list[activeIdx].name = name;
    list[activeIdx].udise = udise;
  }
  const prevMaxM = getMaxMarks();
  let keptExistingCount = 0;
  if (maxM !== prevMaxM) {
    getSubjects().forEach((subj) => {
      for (let st = 1; st <= subj.maxST; st++) {
        const t = state.tests[subj.key]?.[st];
        if (!t || Object.keys(t.marks || {}).length === 0) continue;
        if (t.maxMarks === undefined) t.maxMarks = prevMaxM;
        if (t.maxMarks !== maxM) keptExistingCount++;
      }
    });
  }
  state.school.name = name;
  state.school.udise = udise;
  state.maxMarks = maxM;
  if (isDirty) {
    const activeTest = getSavedTest(activeSubject, activeST);
    const activeMaxM = getTestMaxMarks(activeTest);
    draftErrors = {};
    getFilteredStudentIndices(activeSection).forEach((idx) => {
      const v = validateRawMark(draftMarks[idx], activeMaxM);
      if (!v.valid) draftErrors[idx] = v.error;
    });
  }
  saveState();
  updateDynamicLabels();
  // Refresh school dropdown without wiping unrelated in-progress inputs on the Settings tab
  const schSel = document.getElementById("schoolProfileSelect");
  if (schSel) {
    schSel.innerHTML = list.map((sc, i) => `<option value="${i}">${escapeHtml(sc.name)} (${escapeHtml(sc.udise)})</option>`).join("");
    schSel.value = String(targetSchoolIdx);
  }
  if (keptExistingCount > 0) {
    showToast(`Settings saved! New tests use max ${maxM}. ${pluralTests(keptExistingCount)} already saved kept their original max marks.`, "success");
  } else {
    showToast("School & settings saved!", "success");
  }
});

document.getElementById("btnAddSubject").addEventListener("click", () => {
  const name = document.getElementById("newSubjectName").value.trim().replace(/\s+/g, " ").toUpperCase();
  const shortRaw = document.getElementById("newSubjectShort").value.trim().toUpperCase();
  const maxSTRaw = document.getElementById("newSubjectMaxST").value.trim();
  const maxST = Number(maxSTRaw);
  if (!name) return showToast("Enter a subject name first.", "error");
  if (RESERVED_OBJECT_KEYS.has(name)) return showToast(`"${name}" is a reserved name. Choose a different subject name.`, "error");
  if (/[*?~]/.test(name) || name.startsWith("—")) {
    return showToast("Subject name cannot contain *, ?, ~ or start with —.", "error");
  }
  if (!maxSTRaw || !Number.isInteger(maxST) || maxST < 1 || maxST > 25) {
    return showToast("Max Slip Tests must be a whole number from 1 to 25.", "error");
  }
  if (state.subjects.some((s) => s.key === name || s.name.toUpperCase() === name)) {
    return showToast(`Subject "${name}" already exists.`, "error");
  }
  const short = (shortRaw || name.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "SUB").slice(0, 5);
  if (state.subjects.some((s) => s.short.toUpperCase() === short)) {
    return showToast(`Short code "${short}" is already used by another subject. Enter a unique code.`, "error");
  }
  state.subjects.push({ key: name, name, short, maxST });
  state.tests[name] = {};
  for (let i = 1; i <= maxST; i++) state.tests[name][i] = { date: "", marks: {} };
  document.getElementById("newSubjectName").value = "";
  document.getElementById("newSubjectShort").value = "";
  document.getElementById("newSubjectMaxST").value = "";
  saveState();
  renderSubjectsConfig();
  rebuildSubjectSelect();
  rebuildGradeScopeFilter();
  showToast(`Added subject "${name}" (Max ${maxST} STs).`, "success");
});

document.getElementById("btnAddHoliday").addEventListener("click", () => {
  const dateEl = document.getElementById("newHolidayDate");
  const iso = dateEl.value.trim();
  const label = document.getElementById("newHolidayLabel").value.trim();
  if ((dateEl.validity && dateEl.validity.badInput) || !isValidISODate(iso)) {
    return showToast("Please pick a valid holiday date.", "error");
  }
  if (!label) return showToast("Enter a holiday label.", "error");
  if (!isDateWithinAcademicYear(iso, state.academicYear)) {
    if (!confirm(`Holiday date ${formatDateDMY(iso)} is outside Academic Year ${state.academicYear}. Add it anyway?`)) return;
  }
  const formattedLabel = label.startsWith("—") ? label : `— ${label.toUpperCase()} —`;
  let replaced = false;
  const existingOnDate = state.holidays.findIndex((h) => h.date === iso);
  if (existingOnDate !== -1) {
    const existing = state.holidays[existingOnDate];
    if (existing.label.toLowerCase() === formattedLabel.toLowerCase()) {
      return showToast("That holiday is already added for this date.", "error");
    }
    if (!confirm(`${formatDateDMY(iso)} already has holiday "${existing.label}". Replace it with "${formattedLabel}"?`)) {
      return;
    }
    state.holidays[existingOnDate] = { date: iso, label: formattedLabel };
    replaced = true;
  } else {
    state.holidays.push({ date: iso, label: formattedLabel });
  }
  state.holidays = normalizeHolidays(state.holidays);
  document.getElementById("newHolidayDate").value = "";
  syncDateFieldState(document.getElementById("newHolidayDate"));
  document.getElementById("newHolidayLabel").value = "";
  saveState();
  renderHolidaysConfig();
  showToast(replaced ? "Holiday updated." : "Holiday added.", "success");
});

document.getElementById("btnGenWeekends").addEventListener("click", () => {
  const startEl = document.getElementById("genStartDate");
  const endEl = document.getElementById("genEndDate");
  const startIso = startEl.value.trim();
  const endIso = endEl.value.trim();
  if ((startEl.validity && startEl.validity.badInput) || (endEl.validity && endEl.validity.badInput) || !isValidISODate(startIso) || !isValidISODate(endIso)) {
    return showToast("Please pick valid start and end dates.", "error");
  }
  if (endIso < startIso) return showToast("End date must be on or after start date.", "error");
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const cur = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const dayDiff = Math.round((end - cur) / 86400000);
  if (dayDiff > 370) return showToast("Please pick a range up to 1 year.", "error");
  if (!isDateWithinAcademicYear(startIso, state.academicYear) || !isDateWithinAcademicYear(endIso, state.academicYear)) {
    if (!confirm(`Some dates in ${formatDateDMY(startIso)} – ${formatDateDMY(endIso)} are outside Academic Year ${state.academicYear}. Generate anyway?`)) return;
  }

  const existing = new Set((state.holidays || []).map((h) => `${h.date}|${h.label.toLowerCase()}`));
  let added = 0;
  while (cur <= end) {
    const dow = cur.getDay();
    const dom = cur.getDate();
    const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(dom).padStart(2, "0")}`;
    let label = "";
    if (dow === 0) label = "— SUNDAY (Holiday) —";
    else if (dow === 6 && dom >= 8 && dom <= 14) label = "— 2nd SATURDAY (Holiday) —";
    if (label) {
      const k = `${iso}|${label.toLowerCase()}`;
      if (!existing.has(k)) {
        existing.add(k);
        state.holidays.push({ date: iso, label });
        added++;
      }
    }
    cur.setDate(cur.getDate() + 1);
  }
  state.holidays = normalizeHolidays(state.holidays);
  saveState();
  renderHolidaysConfig();
  if (added === 0) showToast("All Sundays & 2nd Saturdays in this range are already added.", "info");
  else showToast(`Generated ${added} new weekend holiday ${added === 1 ? "entry" : "entries"}.`, "success");
});

document.getElementById("btnClearHolidays").addEventListener("click", () => {
  if (!state.holidays || state.holidays.length === 0) return;
  if (!confirm(`Clear all holidays for ${state.academicYear}?`)) return;
  state.holidays = [];
  saveState();
  renderHolidaysConfig();
  showToast("Holidays cleared.", "info");
});

document.getElementById("gradeSubjectFilter").addEventListener("change", (e) => {
  gradeSubject = e.target.value;
  renderGradesTab();
});

document.getElementById("gradeScopeFilter").addEventListener("change", (e) => {
  gradeScope = e.target.value;
  renderGradesTab();
});

document.getElementById("btnToggleCriteria").addEventListener("click", (e) => {
  const box = document.getElementById("criteriaBox");
  box.classList.toggle("hidden");
  const isOpen = !box.classList.contains("hidden");
  e.target.textContent = isOpen ? "Hide Grade Rules" : "Show Grade Rules";
  e.target.setAttribute("aria-expanded", isOpen ? "true" : "false");
});

document.getElementById("schoolNotesInput").addEventListener("input", (e) => {
  state.notes = e.target.value;
  saveState();
});

document.getElementById("newStudentYear").addEventListener("change", () => {
  rebuildSectionFilters();
});

document.getElementById("btnAddStudent").addEventListener("click", () => {
  const inp = document.getElementById("newStudentName");
  const name = inp.value.trim().replace(/\s+/g, " ");
  if (!name) return showToast("Enter a student name first.", "error");
  const targetYearKey = document.getElementById("newStudentYear")?.value || store.activeYear;
  const targetYear = store.years[targetYearKey] || state;
  const targetSecs = Array.isArray(targetYear.sections) && targetYear.sections.length ? targetYear.sections : ["A"];
  const chosenSecRaw = document.getElementById("newStudentSection")?.value || targetSecs[0];
  const chosenSec = targetSecs.includes(chosenSecRaw) ? chosenSecRaw : targetSecs[0];

  if (targetYear.students.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return showToast(`"${name}" is already in ${targetYearKey}.`, "error");
  }
  targetYear.students.push(name);
  if (!targetYear.studentSections) targetYear.studentSections = {};
  targetYear.studentSections[targetYear.students.length - 1] = chosenSec;
  inp.value = "";
  saveState();
  updateDynamicLabels();
  renderSettingsTab();
  showToast(`Added "${name}" to ${targetYearKey} (Section ${chosenSec}).`, "success");
});

document.getElementById("newStudentName").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); document.getElementById("btnAddStudent").click(); }
});

// Live student search bars across Marks Entry, Student Grades, and Student Roster
[
  { inp: "entryStudentSearch", btn: "btnClearEntrySearch", set: (v) => { entrySearch = v; }, render: () => renderEntryTab() },
  { inp: "gradeStudentSearch", btn: "btnClearGradeSearch", set: (v) => { gradeSearch = v; }, render: () => renderGradesTab() },
  { inp: "rosterStudentSearch", btn: "btnClearRosterSearch", set: (v) => { rosterSearch = v; }, render: () => renderSettingsTab() }
].forEach(({ inp, btn, set, render }) => {
  const el = document.getElementById(inp);
  const clearBtn = document.getElementById(btn);
  if (el) {
    el.addEventListener("input", (e) => {
      set(e.target.value);
      render();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (el) el.value = "";
      set("");
      render();
      if (el) el.focus();
    });
  }
});

// Google Sheets Cloud Sync buttons
document.getElementById("btnCloudSaveUrl").addEventListener("click", async () => {
  const url = document.getElementById("cloudSyncUrlInput").value.trim();
  if (!isValidCloudUrl(url)) {
    setCloudStatus("✕ Invalid URL. Paste the Google Apps Script Web App URL ending in /exec.", "error", "Invalid URL", "badge-blooming");
    return showToast("Paste a valid Google Apps Script /exec URL.", "error");
  }
  try {
    setCloudStatus("Testing connection to Google Sheet...", "info", "Testing...", "badge-editing");
    const json = await fetchCloudSnapshot(url);
    if (!json.empty && json.store && json.store.years) {
      const ok = confirm("Connected! This Google Sheet already has saved data. Replace your local browser data with the sheet's data?");
      if (!ok) {
        setCloudStatus("Connection cancelled — local data was kept.", "info", "Not Connected", "badge-empty");
        return;
      }
      safeStorageSet(CLOUD_URL_KEY, url);
      applyIncomingCloudStore(json);
      updateCloudButtons();
      const t = new Date().toLocaleTimeString();
      setCloudStatus(`✓ Connected & synced from Google Sheet at ${t}.`, "success", "Connected", "badge-saved");
      showToast("Connected & loaded data from Google Sheet!", "success");
    } else {
      safeStorageSet(CLOUD_URL_KEY, url);
      setLastSyncedUpdatedAt(json.updatedAt || "");
      updateCloudButtons();
      setCloudStatus("Connected to Google Sheet (sheet is empty). Click 'Push to Sheet' to upload your current data.", "info", "Connected", "badge-b");
      showToast("Connected! Sheet is empty — click Push to Sheet to upload.", "info");
    }
  } catch (err) {
    setCloudStatus(`✕ Could not connect to that URL: ${err.message || err}. Previous sync setting kept.`, "error", "Invalid URL", "badge-blooming");
    showToast("Could not connect to Google Sheet URL.", "error");
  }
});

document.getElementById("btnCloudPull").addEventListener("click", async () => {
  if (!getCloudUrl()) return showToast("Connect a Google Sheet URL first.", "error");
  if (!confirmDiscardIfDirty()) return;
  await pullFromCloud(false);
});

document.getElementById("btnCloudPush").addEventListener("click", async () => {
  if (!getCloudUrl()) return showToast("Connect a Google Sheet URL first.", "error");
  await pushToCloud(false);
});

document.getElementById("btnCloudDisconnect").addEventListener("click", () => {
  if (!getCloudUrl()) return;
  if (!confirm("Disconnect Google Sheet sync? Your local data stays safe in this browser.")) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = null;
  safeStorageSet(CLOUD_URL_KEY, "__DISCONNECTED__");
  updateCloudButtons();
  document.getElementById("cloudSyncUrlInput").value = "";
  setCloudStatus("Disconnected. Data is now saved locally in this browser only.", "info", "Not Connected", "badge-empty");
  showToast("Disconnected from Google Sheet.", "info");
});

// Warn before closing/refreshing tab with unsaved Marks Entry edits
window.addEventListener("beforeunload", (e) => {
  if (!isDirty) return;
  e.preventDefault();
  e.returnValue = "";
});

// Flush pending debounced cloud save if tab is hidden or closed right after Save (respecting 64KB beacon limit)
window.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && cloudPushTimer && getCloudUrl()) {
    try {
      const payload = JSON.stringify(store);
      if (new Blob([payload]).size <= 60000) {
        const queued = navigator.sendBeacon(getCloudUrl(), new Blob([payload], { type: "text/plain;charset=utf-8" }));
        if (queued) {
          clearTimeout(cloudPushTimer);
          cloudPushTimer = null;
        }
      }
    } catch { /* keep unsynced flag true so reload detects it */ }
  }
});

// Boot
updateDynamicLabels();
updateCloudButtons();
rebuildSubjectSelect();
rebuildGradeScopeFilter();
loadDraftForCurrentST();
initCustomDatePickers();
["stDateInput", "newHolidayDate", "genStartDate", "genEndDate"].forEach((id) => {
  syncDateFieldState(document.getElementById(id));
});
const initialTab = (location.hash || "").replace("#", "").toLowerCase() || (safeStorageGet(ACTIVE_TAB_KEY) || "entry").toLowerCase();
activateTab(initialTab, false);
if (storeCorruptionWarning) {
  showToast("Saved local data looked corrupted — backed up and restored defaults.", "error");
}
if (getCloudUrl()) {
  pullFromCloud(true);
}
