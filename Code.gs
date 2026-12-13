const RECORD_SHEET = '解謎紀錄';
const HEADERS = [
  '紀錄編號', '寫入時間', '學生代碼', '遊玩編號', '關卡編號', '關卡名稱',
  '是否解開', '首次檢查是否答對', '檢查次數', '提示次數', '解謎秒數', '累計解謎秒數'
];
const ROOM_NAMES = [
  '橡皮筋的祕密', '鼓面的大小聲', '動物的聲音訊息', '聲音走哪條路', '暗櫃裡的光源',
  '小孔排成一線', '鏡面反射', '工坊聲光值班', '接通傳聲筒', '鏡中的寶石展'
];
const ITEM_SHEET = '測驗逐題';
const SCORE_SHEET = '前後測總分';
const ITEM_HEADERS = ['提交編號','寫入時間','學生代碼','遊玩編號','測驗階段','題號','所選選項','是否答對','迷思代碼'];
const SCORE_HEADERS = ['遊玩編號','學生代碼','前測總分','後測總分','進步分數','滿分'];
const LEGACY_ASSESSMENT_COUNT = 5;
const STUDENT_CODE_PATTERN = /^(?:4(?:0[1-9]|[1-9][0-9])(?:0[1-9]|[1-9][0-9])|999(?:0[1-9]|[1-9][0-9]))$/;
// A、B、C、D 依序對應的診斷代碼；空字串代表正確答案。
const DIAGNOSES = {
  pre:[
    ['VIB_UNSEEN','','VIB_LARGE','VIB_ONLY_START'],
    ['AMP_REVERSED','AMP_SAME_OBJECT','AMP_UNRELATED',''],
    ['','MEDIUM_AIR_ONLY','MEDIUM_SINGLE_ONLY','MEDIUM_VACUUM'],
    ['LIGHT_SELF','LIGHT_BENDS','','LIGHT_SELF|LIGHT_BENDS'],
    ['REF_BRIGHTNESS','','REF_THROUGH','REF_SELF_TURNS'],
    ['SIGNAL_DECORATION','SIGNAL_ENTERTAINMENT','','SIGNAL_DIRECTION'],
    ['','PHONE_SLACK','PHONE_TENSION_IRRELEVANT','PHONE_SOLID_CANNOT_CARRY'],
    ['MIRROR_COUNT_REVERSED','MIRROR_COUNT_FIXED','MIRROR_IMAGES_DISAPPEAR','']
  ],
  post:[
    ['VIB_ONLY_START','VIB_LARGE','','VIB_UNSEEN'],
    ['','AMP_REVERSED','AMP_UNRELATED','AMP_SAME_OBJECT'],
    ['MEDIUM_AIR_ONLY','MEDIUM_SINGLE_ONLY','MEDIUM_VACUUM',''],
    ['LIGHT_BENDS','','LIGHT_SELF|LIGHT_BENDS','LIGHT_SELF'],
    ['REF_SELF_TURNS','REF_THROUGH','','REF_BRIGHTNESS'],
    ['','SIGNAL_DECORATION','SIGNAL_ENTERTAINMENT','SIGNAL_WARNING'],
    ['PHONE_SLACK','PHONE_TENSION_IRRELEVANT','PHONE_BROKEN_STILL_CARRIES',''],
    ['MIRROR_COUNT_REVERSED','','MIRROR_COUNT_FIXED','MIRROR_IMAGES_DISAPPEAR']
  ]
};

function setupAssessmentSheet_(spreadsheet,name,headers,codeColumn) {
  const sheet=spreadsheet.getSheetByName(name)||spreadsheet.insertSheet(name);
  const header=sheet.getRange(1,1,1,headers.length);
  if(sheet.getLastRow()===0){
    header.setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange(codeColumn).setNumberFormat('@');
  }else{
    const actual=header.getValues()[0];
    if(name===SCORE_SHEET&&actual.slice(0,-1).every((value,index)=>value===headers[index])){
      ensureScoreMaxHeader_(sheet);
    }else if(actual.some((value,index)=>value!==headers[index])){
      throw new Error(name+'的表頭與程式設定不同。');
    }
  }
}

function ensureScoreMaxHeader_(sheet){
  const column=SCORE_HEADERS.length;
  const title=SCORE_HEADERS[column-1];
  const header=sheet.getRange(1,column);
  if(header.getValue()===title)return;
  if(!sheet.getRange(1,column,Math.max(1,sheet.getLastRow()),1).isBlank()){
    throw new Error('「前後測總分」F 欄已有其他資料。');
  }
  header.setValue(title).setFontWeight('bold');
}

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
  setupAssessmentSheet_(spreadsheet,ITEM_SHEET,ITEM_HEADERS,'C:C');
  setupAssessmentSheet_(spreadsheet,SCORE_SHEET,SCORE_HEADERS,'B:B');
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
      const spreadsheet=SpreadsheetApp.openById(sheetId);
      if(record.type==='assessment'){
        writeAssessment_(spreadsheet,record);
        SpreadsheetApp.flush();
        return reply_({ok:true,id:record.id});
      }
      const sheet = spreadsheet.getSheetByName(RECORD_SHEET);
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
    console.error('Game record processing failed.');
    return reply_({ok:false});
  }
}

function isValid_(record) {
  if (!record || typeof record !== 'object') return false;
  const {runId,studentCode,room,cleared,firstCorrect,checks,hints,seconds,totalSeconds} = record;
  if(typeof runId!=='string'||!/^([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})$/i.test(runId)
    ||typeof studentCode!=='string'||!STUDENT_CODE_PATTERN.test(studentCode))return false;
  if(record.type==='assessment'){
    const {phase,answers}=record;
    return (phase==='pre'||phase==='post')&&record.id===runId+':'+phase
      &&Array.isArray(answers)&&(answers.length===LEGACY_ASSESSMENT_COUNT||answers.length===DIAGNOSES[phase].length)
      &&answers.every(answer=>typeof answer==='string'&&/^[A-D]?$/.test(answer));
  }
  return (record.type===undefined||record.type==='room')
    && Number.isInteger(room) && room >= 1 && room <= ROOM_NAMES.length
    && record.id === runId + ':' + room && cleared === true && typeof firstCorrect === 'boolean'
    && Number.isSafeInteger(checks) && checks >= 1 && Number.isSafeInteger(hints) && hints >= 0
    && Number.isSafeInteger(seconds) && seconds >= 0
    && (totalSeconds === undefined || (Number.isSafeInteger(totalSeconds) && totalSeconds >= seconds));
}

function findRecord_(sheet,id){
  return sheet.getLastRow()>1
    ?sheet.getRange(2,1,sheet.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext()
    :null;
}
function writeAssessment_(spreadsheet,record){
  const detail=spreadsheet.getSheetByName(ITEM_SHEET);
  const summary=spreadsheet.getSheetByName(SCORE_SHEET);
  ensureScoreMaxHeader_(summary);
  const match=findRecord_(summary,record.runId);
  const summaryRow=match?match.getRow():summary.getLastRow()+1;
  const previous=match?summary.getRange(summaryRow,1,1,SCORE_HEADERS.length).getValues()[0]
    :[record.runId,record.studentCode,'','','',''];
  if(previous[1]!==record.studentCode)throw new Error('學生代碼與遊玩編號不符');
  const hasPreviousScore=typeof previous[2]==='number'||typeof previous[3]==='number';
  const count=record.answers.length;
  const existingCount=previous[5]||(hasPreviousScore?LEGACY_ASSESSMENT_COUNT:count);
  if(existingCount!==count)throw new Error('同一次遊玩的前後測題數必須一致');
  const submitted=detail.getLastRow()>1
    ?detail.getRange(2,1,detail.getLastRow()-1,1).createTextFinder(record.id).matchEntireCell(true).findAll()
    :[];
  let score;
  if(submitted.length){
    if(submitted.length!==count)throw new Error('與已交卷的測驗題數不符');
    score=submitted.filter(cell=>detail.getRange(cell.getRow(),8).getValue()===true).length;
  }else{
    const timestamp=new Date();
    const rows=record.answers.map((answer,index)=>{
      const diagnosis=answer?DIAGNOSES[record.phase][index]['ABCD'.indexOf(answer)]:'BLANK';
      return [record.id,timestamp,record.studentCode,record.runId,record.phase==='pre'?'前測':'後測',
        index+1,answer,diagnosis==='',diagnosis];
    });
    detail.getRange(detail.getLastRow()+1,1,rows.length,ITEM_HEADERS.length).setValues(rows);
    score=rows.filter(row=>row[7]).length;
  }
  previous[record.phase==='pre'?2:3]=score;
  previous[4]=typeof previous[2]==='number'&&typeof previous[3]==='number'?previous[3]-previous[2]:'';
  previous[5]=count;
  summary.getRange(summaryRow,1,1,SCORE_HEADERS.length).setValues([previous]);
}

function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
