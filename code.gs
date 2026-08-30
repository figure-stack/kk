/**
 * =========================================================================
 * f1 222 - Infinity Slide Pro | Google Apps Script Backend
 * =========================================================================
 * ระบบฐานข้อมูลและ API สำหรับเชื่อมต่อ Google Sheets กับ Infinity Slide Pro
 * 
 * วิธีการติดตั้ง:
 * 1. สร้าง Google Sheets ใหม่ และตั้งชื่อแท็บว่า "Slides"
 * 2. ตั้งหัวตารางในแถวที่ 1 (A1:G1) ดังนี้:
 *    [ id | title | student | content | media | skills | link ]
 * 3. ไปที่ "ส่วนขยาย" (Extensions) > "Apps Script"
 * 4. วางโค้ดนี้ทั้งหมดลงใน Code.gs
 * 5. กด "ทำให้ใช้งานได้ (Deploy)" > "การทำให้ใช้งานได้รายการใหม่ (New deployment)"
 * 6. เลือกประเภท "เว็บแอป (Web App)"
 * 7. ตั้งค่าการเข้าถึงเป็น "ทุกคน (Anyone)"
 * 8. คัดลอก Web App URL (ลงท้ายด้วย /exec) ไปใส่ในเว็บ Infinity Slide Pro
 * =========================================================================
 */

const SHEET_NAME = "Slides";

/**
 * จัดการคำขอแบบ GET (ดึงข้อมูลผลงาน)
 */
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
    
    // ข้อความต้อนรับและสถานะระบบ
    return ContentService.createTextOutput(JSON.stringify({
      status: "online",
      message: "Infinity Slide Pro API is running successfully.",
      endpoint_info: "Use ?action=getSlides to retrieve slide items."
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * จัดการคำขอแบบ POST (บันทึก / แก้ไข / ลบข้อมูลผลงาน)
 */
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
      
      // ส่งแจ้งเตือน Telegram (หากมีการตั้งค่า Token และ Chat ID)
      if (postData.tgToken && postData.tgChat) {
        sendTelegramNotification(postData.tgToken, postData.tgChat, `🌟 *มีการบันทึกผลงานใหม่ / อัปเดต*\n\n📌 *ชื่อผลงาน:* ${postData.title || '-'}\n👤 *ผู้จัดทำ:* ${postData.student || '-'}\n🛠 *ทักษะ:* ${postData.skills || '-'}`);
      }
      
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "บันทึกข้อมูลเรียบร้อย",
        id: result.id
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "deleteSlide") {
      const slideId = postData.id || (e.parameter ? e.parameter.id : "");
      if (!slideId) {
        throw new Error("Missing slide ID for deletion");
      }
      deleteSlideData(slideId);
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "ลบข้อมูลเรียบร้อย",
        id: slideId
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: "Unknown action parameter"
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * ดึงข้อมูลผลงานทั้งหมดจาก Google Sheet
 */
function getSlidesData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    // หากยังไม่มีชีต ให้สร้างขึ้นใหม่พร้อม Header เริ่มต้น
    sheet = ss.insertSheet(SHEET_NAME);
    const defaultHeaders = ["id", "title", "student", "content", "media", "skills", "link"];
    sheet.appendRow(defaultHeaders);
    return [];
  }

  const values = sheet.getDataRange().getValues();
  if (!values || values.length <= 1) {
    return [];
  }

  const headers = values[0].map(h => String(h).trim().toLowerCase());
  const slides = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    // ตรวจสอบว่าแถวไม่ว่างเปล่า
    if (!row[0] && !row[1]) continue;

    const slideObj = {};
    headers.forEach((header, colIndex) => {
      const val = row[colIndex];
      slideObj[header] = val !== undefined && val !== null ? String(val) : "";
    });

    // กำหนดค่า default ถ้า id ว่าง
    if (!slideObj.id) {
      slideObj.id = String(i);
    }

    slides.push(slideObj);
  }

  return slides;
}

/**
 * บันทึกหรืออัปเดตข้อมูลผลงานลงใน Google Sheet
 */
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
        rowIndex = r + 1; // 1-based index for Google Sheets
        break;
      }
    }
  }

  if (rowIndex > -1) {
    // อัปเดตแถวเดิม
    sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
  } else {
    // เพิ่มแถวใหม่
    sheet.appendRow(rowData);
  }

  return { id: slideId, success: true };
}

/**
 * ลบข้อมูลผลงานตาม ID จาก Google Sheet
 */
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

/**
 * ฟังก์ชันเสริม: ส่งข้อความแจ้งเตือนผ่าน Telegram Bot
 */
function sendTelegramNotification(botToken, chatId, message) {
  try {
    const url = "https://api.telegram.org/bot" + botToken + "/sendMessage";
    const payload = {
      chat_id: chatId,
      text: message,
      parse_mode: "Markdown"
    };
    const options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    UrlFetchApp.fetch(url, options);
  } catch (e) {
    Logger.log("Telegram error: " + e.toString());
  }
}
