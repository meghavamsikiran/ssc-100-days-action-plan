// Google Apps Script backend for 100 Days Action Plan (https://sscmarksentry.vercel.app)
// Setup:
// 1. Open Google Sheets -> Create a blank spreadsheet
// 2. Click Extensions -> Apps Script
// 3. Delete any existing code, paste ALL of this code, and click Save
// 4. Click Deploy -> New deployment -> Select type: Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 5. Click Deploy -> Authorize access -> Copy the Web app URL
// 6. Paste that URL into Settings & Sync -> Google Sheets Cloud Sync in the website!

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
  try {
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
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) throw new Error("Empty request body");
    // Validate JSON before saving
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
  }
}
