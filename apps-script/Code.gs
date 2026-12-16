/**
 * 單字大冒險 — 帳號＋進度後端（Google Apps Script Web App）
 *
 * 安裝（只做一次）：
 * 1. 打開記錄用的 Google 試算表 → 擴充功能 → Apps Script → 把這整個檔案貼進 Code.gs → 儲存。
 * 2. 右上「部署」→「新增部署作業」→ 類型「網頁應用程式」
 *    執行身分：我　／　誰可以存取：所有人 → 部署 → 授權 → 複製「網頁應用程式網址」（…/exec）。
 * 3. 把網址貼進遊戲的 config.js（SHEET_API）。
 * 4. 試算表「共用」改成「限制」：只有你看得到，遊戲只能透過這支腳本讀寫。
 * 之後改了這個檔：部署 → 管理部署作業 → 編輯 → 版本選「新版本」→ 部署（網址不變）。
 *
 * 工作表 words（單字）：第一次請在 Apps Script 編輯器上方選 setupWords →「執行」，會建立頁籤並放入目前的單元。
 *   單元 | 句型 | 英文 | 中文 | emoji　　一列一個字；由上往下＝舊到新，新單元直接往下加列。
 *   - 「單元」一樣的列＝同一個單元；「句型」該單元填一次就好，___ 會換成單字（a 遇母音自動變 an）。
 *   - 改完試算表，遊戲重新整理就會看到（不用 push）。新字沒有圖會先顯示 emoji＋中文。
 *
 * 工作表 users（自動建立）：
 *   username | salt | passHash | token | stars | pet | mistakes | createdAt | updatedAt
 * - 密碼只存「加鹽 SHA-256 雜湊」，看不到也還原不了明碼。
 * - 忘記密碼：試算表上方選單「單字遊戲 → 重設密碼」，輸入帳號和新密碼即可（試算表仍只存雜湊）。
 *   或把那一列的 passHash 格子清空，下次用任何密碼登入就會設成新密碼。
 * - 改帳號名稱：直接改 username 格子（大小寫不分）。
 * - 想直接改星星：改 stars 欄，小朋友下次開遊戲就會套用。
 *
 * 錄音（遊戲首頁「🎙️ 錄音」）：存在你的 Google 雲端硬碟「單字大冒險-錄音」資料夾，一個字一個檔（檔名＝英文）。
 * - 資料夾不用共用；遊戲只能透過這支腳本、而且要登入才能讀寫。
 * - 想刪某個字的錄音：遊戲裡按 🗑，或直接在雲端硬碟把檔案丟到垃圾桶。
 * - 加了錄音功能後第一次部署，會多要一個「Google 雲端硬碟」的授權。
 */
const SHEET_NAME = 'users';
const WORDS_SHEET = 'words';
const WORD_HEADERS = ['單元', '句型', '英文', '中文', 'emoji'];
const HEADERS = ['username', 'salt', 'passHash', 'token', 'stars', 'pet', 'mistakes', 'createdAt', 'updatedAt'];
const COL = HEADERS.reduce((m, h, i) => (m[h] = i, m), {});

function doGet() {
  return json({ ok: true, msg: 'vocab game api' });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, error: '資料格式錯誤' }); }
  // 只讀的動作不用排隊（錄音一次會抓好幾個，排隊會很慢）
  if (req.action === 'words') return json({ ok: true, weeks: readWords() });
  if (req.action === 'voices' || req.action === 'voice') {
    try { return json(req.action === 'voices' ? voices(req) : voice(req)); }
    catch (err) { return json({ ok: false, error: '伺服器錯誤：' + err.message }); }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    switch (req.action) {
      case 'register': return json(register(req));
      case 'login': return json(login(req));
      case 'load': return json(load(req));
      case 'save': return json(save(req));
      case 'saveVoice': return json(saveVoice(req));
      default: return json({ ok: false, error: '未知的動作' });
    }
  } catch (err) {
    return json({ ok: false, error: '伺服器錯誤：' + err.message });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- 動作 ---------- */
function register(req) {
  const username = cleanName(req.username);
  const password = String(req.password || '');
  if (!username) return { ok: false, error: '帳號要 2–20 個字，不能有空白' };
  if (password.length < 4) return { ok: false, error: '密碼至少 4 個字' };
  if (findRow(username)) return { ok: false, error: '這個帳號已經有人用了' };
  const salt = Utilities.getUuid();
  const token = Utilities.getUuid();
  const now = new Date();
  const stars = Math.max(0, Math.floor(Number(req.stars) || 0));
  const pet = jsonText(req.pet, '{}');
  const mistakes = jsonText(req.mistakes, '{}');
  sheet().appendRow([username, salt, hash(salt, password), token, stars, pet, mistakes, now, now]);
  return { ok: true, username, token, stars, pet: JSON.parse(pet), mistakes: JSON.parse(mistakes) };
}

function login(req) {
  const found = findRow(cleanName(req.username));
  if (!found) return { ok: false, error: '找不到這個帳號' };
  const { row, values } = found;
  const password = String(req.password || '');
  let salt = values[COL.salt];
  if (!values[COL.passHash]) {
    // 管理者清空了 passHash → 這次輸入的密碼就是新密碼
    if (password.length < 4) return { ok: false, error: '密碼至少 4 個字' };
    salt = Utilities.getUuid();
    setCell(row, 'salt', salt);
    setCell(row, 'passHash', hash(salt, password));
  } else if (hash(salt, password) !== values[COL.passHash]) {
    return { ok: false, error: '密碼不對喔' };
  }
  // 沿用既有 token：同一個帳號在 iPad 和電腦都能保持登入
  let token = values[COL.token];
  if (!token) { token = Utilities.getUuid(); setCell(row, 'token', token); }
  return { ok: true, username: values[COL.username], token, ...progress(values) };
}

function load(req) {
  const found = auth(req);
  if (!found) return { ok: false, error: '請重新登入', relogin: true };
  return { ok: true, ...progress(found.values) };
}

function save(req) {
  const found = auth(req);
  if (!found) return { ok: false, error: '請重新登入', relogin: true };
  const r = found.row;
  if (req.stars != null) setCell(r, 'stars', Math.max(0, Math.floor(Number(req.stars) || 0)));
  if (req.pet != null) setCell(r, 'pet', jsonText(req.pet, '{}'));
  if (req.mistakes != null) setCell(r, 'mistakes', jsonText(req.mistakes, '{}'));
  setCell(r, 'updatedAt', new Date());
  return { ok: true };
}

/* ---------- 錄音 ---------- */
const VOICE_FOLDER = '單字大冒險-錄音';
const VOICE_MIME = /^audio\/(mp4|x-m4a|aac|webm|ogg|mpeg)$/;
const voiceKey = s => (/^[a-z0-9' ]{1,80}$/.test(String(s || '')) ? String(s) : '');
function voiceFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('voiceFolder');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder(VOICE_FOLDER);
  props.setProperty('voiceFolder', f.getId());
  return f;
}
const keyOf = file => file.getName().replace(/\.[a-z0-9]+$/, '');
function voiceFiles(folder) {
  const out = [], it = folder.getFiles();
  while (it.hasNext()) out.push(it.next());
  return out;
}
// 清單：[{ key, id, t }]
function voices(req) {
  if (!auth(req)) return { ok: false, error: '請重新登入', relogin: true };
  return { ok: true, voices: voiceFiles(voiceFolder()).map(f => ({ key: keyOf(f), id: f.getId(), t: f.getLastUpdated().getTime() })) };
}
// 一段錄音：{ mime, data(base64) }；只給錄音資料夾裡的檔案
function voice(req) {
  if (!auth(req)) return { ok: false, error: '請重新登入', relogin: true };
  let file;
  try { file = DriveApp.getFileById(String(req.id || '')); } catch (e) { return { ok: false, error: '找不到錄音' }; }
  const folderId = voiceFolder().getId(), parents = file.getParents();
  let inFolder = false;
  while (parents.hasNext()) if (parents.next().getId() === folderId) inFolder = true;
  if (!inFolder || file.isTrashed()) return { ok: false, error: '找不到錄音' };
  const blob = file.getBlob();
  return { ok: true, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}
// 存（或 data 空白＝刪除）一個字的錄音；同一個字只留最新一份
function saveVoice(req) {
  if (!auth(req)) return { ok: false, error: '請重新登入', relogin: true };
  const key = voiceKey(req.key);
  if (!key) return { ok: false, error: '單字格式不對' };
  const data = String(req.data || '');
  if (data.length > 300000) return { ok: false, error: '錄音太長了' };
  const mime = String(req.mime || '').split(';')[0];
  if (data && !VOICE_MIME.test(mime)) return { ok: false, error: '錄音格式不支援' };
  const folder = voiceFolder();
  voiceFiles(folder).forEach(f => { if (keyOf(f) === key) f.setTrashed(true); });
  if (!data) return { ok: true, deleted: true };
  const ext = { 'audio/webm': '.webm', 'audio/ogg': '.ogg', 'audio/mpeg': '.mp3' }[mime] || '.m4a';
  const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, key + ext));
  return { ok: true, voice: { key, id: file.getId(), t: file.getLastUpdated().getTime() } };
}

/* ---------- 試算表選單（管理者用） ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('單字遊戲')
    .addItem('重設密碼', 'resetPasswordMenu')
    .addItem('建立單字頁籤', 'setupWords')
    .addToUi();
}

function resetPasswordMenu() {
  const ui = SpreadsheetApp.getUi();
  const r1 = ui.prompt('重設密碼', '要重設哪個帳號？', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  const found = findRow(cleanName(r1.getResponseText()));
  if (!found) { ui.alert('找不到這個帳號：' + r1.getResponseText()); return; }
  const name = found.values[COL.username];
  const r2 = ui.prompt('重設密碼', '幫「' + name + '」設定新密碼（至少 4 個字）：', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  const password = r2.getResponseText();
  if (password.length < 4) { ui.alert('密碼至少 4 個字，沒有修改'); return; }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const salt = Utilities.getUuid();
    setCell(found.row, 'salt', salt);
    setCell(found.row, 'passHash', hash(salt, password));
  } finally {
    lock.releaseLock();
  }
  ui.alert('已把「' + name + '」的密碼改好了，記得把新密碼告訴小朋友。');
}

/* ---------- 單字 ---------- */
// 回傳 [{ title, sentence, words: [{ en, zh, emoji }] }]，最新的單元在最前面（跟 words.js 的順序一樣）
function readWords() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(WORDS_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  const data = sh.getRange(2, 1, sh.getLastRow() - 1, WORD_HEADERS.length).getValues();
  const weeks = [], byTitle = {};
  data.forEach(r => {
    const title = String(r[0]).trim(), en = String(r[2]).trim();
    if (!title || !en) return;
    let wk = byTitle[title];
    if (!wk) { wk = byTitle[title] = { title, sentence: '', words: [] }; weeks.push(wk); }
    const sentence = String(r[1]).trim();
    if (sentence && !wk.sentence) wk.sentence = sentence;
    wk.words.push({ en: en.toLowerCase(), zh: String(r[3]).trim(), emoji: String(r[4]).trim() });
  });
  weeks.forEach(wk => { if (!wk.sentence) delete wk.sentence; });
  return weeks.reverse();
}

// 在 Apps Script 編輯器手動執行一次：建立 words 頁籤並放入目前的單元（已經有資料就不動）
function setupWords() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(WORDS_SHEET);
  if (!sh) sh = ss.insertSheet(WORDS_SHEET);
  if (sh.getLastRow() > 1) return 'words 頁籤已經有資料，沒有覆蓋';
  if (sh.getLastRow() === 0) { sh.appendRow(WORD_HEADERS); sh.setFrozenRows(1); }
  SEED_WORDS.forEach(r => sh.appendRow(r));
  return '已寫入 ' + SEED_WORDS.length + ' 個字';
}

const SEED_WORDS = [
  ["Week 1 頭髮 Hair","","hair","頭髮","💇‍♀️"],
  ["Week 1 頭髮 Hair","","long","長的","📏"],
  ["Week 1 頭髮 Hair","","short","短的","✂️"],
  ["Week 1 頭髮 Hair","","curly","捲的","🌀"],
  ["Week 1 頭髮 Hair","","straight","直的","📐"],
  ["Week 1 頭髮 Hair","","braided","編辮子的","🎀"],
  ["Week 1 頭髮 Hair","","blond","金色的","👱‍♀️"],
  ["Week 1 頭髮 Hair","","dark","深色的","🌑"],
  ["Week 2 工作職位 Jobs","I want to be a ___.","mechanic","修車技師","🔧"],
  ["Week 2 工作職位 Jobs","","dentist","牙醫","🦷"],
  ["Week 2 工作職位 Jobs","","firefighter","消防員","🚒"],
  ["Week 2 工作職位 Jobs","","pilot","飛行員","✈️"],
  ["Week 2 工作職位 Jobs","","chef","廚師","👩‍🍳"],
  ["Week 2 工作職位 Jobs","","veterinarian","獸醫","🐶"],
  ["Week 2 工作職位 Jobs","","hairdresser","美髮師","💇‍♀️"],
  ["Week 2 工作職位 Jobs","","engineer","工程師","👷"],
  ["Week 3 家事 Chores","I ___ every day.","mop the floor","拖地","🧹"],
  ["Week 3 家事 Chores","","wash the dishes","洗碗","🍽️"],
  ["Week 3 家事 Chores","","fold the clothes","摺衣服","👕"],
  ["Week 3 家事 Chores","","take out the trash","倒垃圾","🗑️"],
  ["Week 3 家事 Chores","","make the bed","整理床鋪","🛏️"],
  ["Week 3 家事 Chores","","feed the pet","餵寵物","🐱"],
  ["Week 3 家事 Chores","","water the plants","澆花","🪴"],
  ["Week 4 家裡 House","There is a ___ in my house.","pillow","枕頭","🛏️"],
  ["Week 4 家裡 House","","rice cooker","電鍋","🍚"],
  ["Week 4 家裡 House","","mirror","鏡子","🪞"],
  ["Week 4 家裡 House","","laundry basket","洗衣籃","🧺"]
];

/* ---------- 工具 ---------- */
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  return sh;
}

function findRow(username) {
  if (!username) return null;
  const sh = sheet();
  const last = sh.getLastRow();
  if (last < 2) return null;
  const data = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const key = username.toLowerCase();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][COL.username]).trim().toLowerCase() === key) return { row: i + 2, values: data[i] };
  }
  return null;
}

function auth(req) {
  const found = findRow(cleanName(req.username));
  if (!found || !req.token || found.values[COL.token] !== req.token) return null;
  return found;
}

function progress(values) {
  return {
    stars: Number(values[COL.stars]) || 0,
    pet: parse(values[COL.pet]),
    mistakes: parse(values[COL.mistakes]),
  };
}

function setCell(row, name, value) { sheet().getRange(row, COL[name] + 1).setValue(value); }
function cleanName(s) { s = String(s || '').trim(); return /^\S{2,20}$/.test(s) ? s : ''; }
function parse(s) { try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; } }
function jsonText(v, d) { try { return v == null ? d : JSON.stringify(v); } catch (e) { return d; } }
function hash(salt, password) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password, Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
