// Google Apps Script backend for 100 Days Action Plan (https://sscmarksentry.vercel.app)
// Updated with LockService to prevent simultaneous-save corruption.

const SHEET_NAME = "AppData";
const CHUNK_SIZE = 45000;

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange("A1").setValue("Updated At");
    sheet.getRange("B1").setValue("Chunk Count");
    sheet.getRange("A2").setValue("");
    sheet.getRange("B2").setValue(0);
  }
  return sheet;
}

function doGet() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sheet = getOrCreateSheet();
    const updatedAt = sheet.getRange("A2").getValue() || "";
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
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) throw new Error("Empty request body");
    JSON.parse(raw);

    const sheet = getOrCreateSheet();
    const chunks = [];
    for (let i = 0; i < raw.length; i += CHUNK_SIZE) {
      chunks.push([raw.slice(i, i + CHUNK_SIZE)]);
    }

    const lastRow = sheet.getLastRow();
    if (lastRow >= 3) {
      sheet.getRange(3, 1, lastRow - 2, 1).clearContent();
    }
    if (chunks.length > 0) {
      sheet.getRange(3, 1, chunks.length, 1).setValues(chunks);
    }
    const now = new Date().toISOString();
    sheet.getRange("A2").setValue(now);
    sheet.getRange("B2").setValue(chunks.length);

    return ContentService.createTextOutput(JSON.stringify({ ok: true, updatedAt: now }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
