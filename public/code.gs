/**
 * =========================================================================
 * f1 222 - Infinity Slide Pro | Google Apps Script Backend
 * =========================================================================
 * คัดลอกโค้ดนี้ไปวางใน Google Apps Script (Extensions > Apps Script)
 * =========================================================================
 */

const SHEET_NAME = "Slides";

function doGet(e) {
  try {
    const action = e && e.parameter ? e.parameter.action : "";
    if (action === "getSlides") {
      const slides = getSlidesData();
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        slides: slides,
        count: slides.length,
        timestamp: new Date().toISOString()
      })).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({
      status: "online",
      message: "Infinity Slide Pro API is running successfully."
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const action = e && e.parameter ? e.parameter.action : "";
    let postData = {};
    if (e && e.postData && e.postData.contents) {
      try {
        postData = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        postData = e.parameter || {};
      }
    }

    if (action === "saveSlide") {
      const result = saveSlideData(postData);
      if (postData.tgToken && postData.tgChat) {
        sendTelegramNotification(postData.tgToken, postData.tgChat, `🌟 *ผลงานใหม่/อัปเดต*\n📌 *ชื่อ:* ${postData.title || '-'}\n👤 *ผู้จัดทำ:* ${postData.student || '-'}`);
      }
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "บันทึกข้อมูลเรียบร้อย",
        id: result.id
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "deleteSlide") {
      const slideId = postData.id || (e.parameter ? e.parameter.id : "");
      deleteSlideData(slideId);
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "ลบข้อมูลเรียบร้อย",
        id: slideId
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: "Unknown action"
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function getSlidesData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["id", "title", "student", "content", "media", "skills", "link"]);
    return [];
  }
  const values = sheet.getDataRange().getValues();
  if (!values || values.length <= 1) return [];
  const headers = values[0].map(h => String(h).trim().toLowerCase());
  const slides = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0] && !row[1]) continue;
    const slideObj = {};
    headers.forEach((header, colIndex) => {
      const val = row[colIndex];
      slideObj[header] = val !== undefined && val !== null ? String(val) : "";
    });
    if (!slideObj.id) slideObj.id = String(i);
    slides.push(slideObj);
  }
  return slides;
}

function saveSlideData(slideObj) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  const headers = ["id", "title", "student", "content", "media", "skills", "link"];
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(headers);
  }
  const slideId = String(slideObj.id || Date.now());
  const rowData = [
    slideId,
    slideObj.title ? String(slideObj.title) : "",
    slideObj.student ? String(slideObj.student) : "",
    slideObj.content ? String(slideObj.content) : "",
    slideObj.media ? String(slideObj.media) : "",
    slideObj.skills ? String(slideObj.skills) : "",
    slideObj.link ? String(slideObj.link) : ""
  ];
  const values = sheet.getDataRange().getValues();
  let rowIndex = -1;
  if (values && values.length > 1) {
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][0]) === slideId) {
        rowIndex = r + 1;
        break;
      }
    }
  }
  if (rowIndex > -1) {
    sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  return { id: slideId, success: true };
}

function deleteSlideData(slideId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) return;
  const values = sheet.getDataRange().getValues();
  if (!values || values.length <= 1) return;
  for (let r = values.length - 1; r >= 1; r--) {
    if (String(values[r][0]) === String(slideId)) {
      sheet.deleteRow(r + 1);
      break;
    }
  }
}

function sendTelegramNotification(botToken, chatId, message) {
  try {
    const url = "https://api.telegram.org/bot" + botToken + "/sendMessage";
    UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "Markdown" }),
      muteHttpExceptions: true
    });
  } catch (e) {
    Logger.log("Telegram error: " + e.toString());
  }
}
