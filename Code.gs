const RECORD_SHEET = '解謎紀錄';
const HEADERS = [
  '紀錄編號', '寫入時間', '學生代碼', '遊玩編號', '關卡編號', '關卡名稱',
  '是否解開', '首次檢查是否答對', '檢查次數', '提示次數', '解謎秒數', '累計解謎秒數'
];
const ROOM_NAMES = [
  '橡皮筋的祕密', '鼓面的大小聲', '動物的聲音訊息', '聲音走哪條路', '暗櫃裡的光源',
  '小孔排成一線', '鏡面反射', '工坊聲光值班', '接通傳聲筒', '鏡中的寶石展'
];

// 在目標試算表開啟「擴充功能 → Apps Script」，貼上程式並執行一次。
function setupRecords() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('請從目標試算表開啟 Apps Script 後執行 setupRecords');
  const sheet = spreadsheet.getSheetByName(RECORD_SHEET) || spreadsheet.insertSheet(RECORD_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('C:C').setNumberFormat('@');
  } else {
    const actual = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    if (HEADERS.slice(0, -1).some((heading, index) => heading !== actual[index])) {
      throw new Error('「解謎紀錄」有不同表頭。請先保留既有工作表並將它重新命名。');
    }
    const totalHeader = HEADERS[HEADERS.length - 1];
    if (actual[HEADERS.length - 1] !== totalHeader) {
      const totalColumn = sheet.getRange(1, HEADERS.length, sheet.getLastRow(), 1);
      if (!totalColumn.isBlank()) throw new Error('L 欄已有資料，請先移到右側再執行 setupRecords。');
      sheet.getRange(1, HEADERS.length).setValue(totalHeader).setFontWeight('bold');
    }
  }
  PropertiesService.getScriptProperties().setProperty('RECORDS_SHEET_ID', spreadsheet.getId());
}

function doPost(e) {
  const payload = e && e.postData && e.postData.contents;
  if (typeof payload !== 'string' || payload.length > 2048) return reply_({ok:false});
  try {
    const record = JSON.parse(payload);
    if (!isValid_(record)) return reply_({ok:false});
    const properties = PropertiesService.getScriptProperties();
    const sheetId = properties.getProperty('RECORDS_SHEET_ID');
    const allowed = (properties.getProperty('STUDENT_CODES') || '').split(/[,\s]+/).filter(Boolean);
    if (!sheetId || (allowed.length && !allowed.includes(record.studentCode))) return reply_({ok:false});

    const lock = LockService.getScriptLock();
    lock.waitLock(8000);
    try {
      const sheet = SpreadsheetApp.openById(sheetId).getSheetByName(RECORD_SHEET);
      if (sheet.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) {
        return reply_({ok:false});
      }
      const lastRow = sheet.getLastRow();
      const exists = lastRow > 1 && sheet.getRange(2, 1, lastRow - 1, 1)
        .createTextFinder(record.id).matchEntireCell(true).findNext();
      if (!exists) {
        sheet.appendRow([
          record.id, new Date(), record.studentCode, record.runId, record.room,
          ROOM_NAMES[record.room - 1], true, record.firstCorrect, record.checks, record.hints,
          record.seconds, record.totalSeconds ?? ''
        ]);
        SpreadsheetApp.flush();
      }
      return reply_({ok:true,id:record.id});
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error(error.message);
    return reply_({ok:false});
  }
}

function isValid_(record) {
  if (!record || typeof record !== 'object') return false;
  const {runId,studentCode,room,cleared,firstCorrect,checks,hints,seconds,totalSeconds} = record;
  return typeof runId === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(runId)
    && typeof studentCode === 'string' && /^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(studentCode)
    && Number.isInteger(room) && room >= 1 && room <= ROOM_NAMES.length
    && record.id === runId + ':' + room && cleared === true && typeof firstCorrect === 'boolean'
    && Number.isSafeInteger(checks) && checks >= 1 && Number.isSafeInteger(hints) && hints >= 0
    && Number.isSafeInteger(seconds) && seconds >= 0
    && (totalSeconds === undefined || (Number.isSafeInteger(totalSeconds) && totalSeconds >= seconds));
}

function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
