// Google Apps Script backend for 100 Days Action Plan (https://sscmarksentry.vercel.app)
// Updated with LockService to prevent simultaneous-save corruption.

const SHEET_NAME = "AppData";
const CHUNK_SIZE = 45000;
const MAX_PAYLOAD_CHARS = 5000000;

function isPlainObject(val) {
  return val !== null && typeof val === "object" && !Array.isArray(val);
}

function validateStorePayload(parsed) {
  if (!isPlainObject(parsed)) {
    throw new Error("Invalid payload: expected a JSON object");
  }
  if (!isPlainObject(parsed.years)) {
    throw new Error("Invalid payload: missing 'years' object");
  }
  const yearKeys = Object.keys(parsed.years);
  if (yearKeys.length === 0) {
    throw new Error("Invalid payload: 'years' must contain at least one academic year");
  }
  for (let i = 0; i < yearKeys.length; i++) {
    if (!isPlainObject(parsed.years[yearKeys[i]])) {
      throw new Error("Invalid payload: year entry '" + yearKeys[i] + "' must be an object");
    }
  }
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange("A1").setValue("Updated At");
    sheet.getRange("B1").setValue("Chunk Count");
    sheet.getRange("A2").setNumberFormat("@").setValue("");
    sheet.getRange("B2").setValue(0);
  }
  return sheet;
}

function doGet() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sheet = getOrCreateSheet();
    const rawUpdatedAt = sheet.getRange("A2").getValue();
    const updatedAt = rawUpdatedAt instanceof Date ? rawUpdatedAt.toISOString() : String(rawUpdatedAt || "");
    const count = Number(sheet.getRange("B2").getValue()) || 0;
    if (count === 0) {
      return ContentService.createTextOutput(JSON.stringify({ ok: true, empty: true, updatedAt: updatedAt }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const vals = sheet.getRange(3, 1, count, 1).getValues();
    const raw = vals.map((r) => String(r[0] || "")).join("");
    const data = JSON.parse(raw);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, empty: false, updatedAt: updatedAt, store: data }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : "";
    if (!raw) throw new Error("Empty request body");
    if (raw.length > MAX_PAYLOAD_CHARS) throw new Error("Payload exceeds maximum allowed size");

    const parsed = JSON.parse(raw);
    validateStorePayload(parsed);

    const sheet = getOrCreateSheet();
    const chunks = [];
    for (let i = 0; i < raw.length; i += CHUNK_SIZE) {
      chunks.push([raw.slice(i, i + CHUNK_SIZE)]);
    }

    const prevLastRow = sheet.getLastRow();
    // Write new chunks as plain text first so old data stays intact if setValues fails,
    // and chunks starting with '=', '+', '-', or '@' are never parsed as formulas.
    const dataRange = sheet.getRange(3, 1, chunks.length, 1);
    dataRange.setNumberFormat("@");
    dataRange.setValues(chunks);

    const now = new Date().toISOString();
    sheet.getRange("A2").setNumberFormat("@");
    sheet.getRange("A2:B2").setValues([[now, chunks.length]]);

    // Only clear stale trailing rows after the new data and chunk count are safely saved.
    const newEndRow = 2 + chunks.length;
    if (prevLastRow > newEndRow) {
      sheet.getRange(newEndRow + 1, 1, prevLastRow - newEndRow, 1).clearContent();
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true, updatedAt: now }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
