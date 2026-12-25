// بيئة محاكاة Google Apps Script لتشغيل apps-script/Code.gs داخل Node (vm) — للاختبارات فقط.
// كل البيانات هنا تجريبية، ولا تُستخدم أي مفاتيح أو بيانات حقيقية.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
const TZ = 'Asia/Riyadh';

// ── تنسيق التواريخ بصيغة SimpleDateFormat (المستخدمة في Code.gs) ──
function fmtDate(d, tz, pattern) {
  if (!(d instanceof Date)) d = new Date(d);
  if (isNaN(d.getTime())) throw new Error('Invalid date');
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz || TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  const H = +p.hour % 24, ms = String(d.getUTCMilliseconds()).padStart(3, '0');
  const map = { yyyy: p.year, yy: p.year.slice(2), MM: p.month, M: String(+p.month), dd: p.day, d: String(+p.day), HH: String(H).padStart(2, '0'), H: String(H),
    hh: String(H % 12 || 12).padStart(2, '0'), h: String(H % 12 || 12), mm: p.minute, m: String(+p.minute), ss: p.second, s: String(+p.second), SSS: ms, a: H < 12 ? 'AM' : 'PM', EEE: p.weekday, u: String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1), Z: '+0300', XXX: '+03:00' };
  return String(pattern).replace(/'([^']*)'|yyyy|yy|MM|M|dd|d|HH|H|hh|h|mm|m|ss|s|SSS|a|EEE|u|XXX|Z/g, (t, lit) => lit !== undefined ? lit : map[t]);
}
const toSigned = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const toBuf = x => Buffer.isBuffer(x) ? x : (Array.isArray(x) ? Buffer.from(x.map(b => b & 255)) : Buffer.from(String(x), 'utf8'));

function makeEnv(opts) {
  opts = opts || {};
  const sheets = {}, props = {}, cache = {}, calls = { fetch: [], triggers: [], drive: {} };
  const clone = v => v instanceof Date ? new Date(v.getTime()) : v;
  // ── الشيت ──
  function Sheet(name) {
    const S = () => (sheets[name] = sheets[name] || []);
    const width = () => S().reduce((m, r) => Math.max(m, r.length), 0);
    const lastRow = () => { const a = S(); let n = a.length; while (n > 0 && a[n - 1].every(v => v === '' || v == null)) n--; return n; };
    const ensure = (r, c) => { const a = S(); while (a.length < r) a.push([]); for (let i = 0; i < r; i++) while (a[i].length < c) a[i].push(''); };
    function Range(r, c, nr, nc) {
      const self = {
        getValues: () => { ensure(r + nr - 1, c + nc - 1); return S().slice(r - 1, r - 1 + nr).map(row => row.slice(c - 1, c - 1 + nc).map(clone)); },
        getDisplayValues: () => self.getValues().map(row => row.map(v => v instanceof Date ? fmtDate(v, TZ, 'dd/MM/yyyy') : String(v))),
        getValue: () => self.getValues()[0][0],
        setValues: vals => { if (vals.length !== nr || vals.some(x => x.length !== nc)) throw new Error('setValues: أبعاد غير مطابقة ' + vals.length + 'x' + (vals[0] || []).length + ' ≠ ' + nr + 'x' + nc); ensure(r + nr - 1, c + nc - 1); vals.forEach((row, i) => row.forEach((v, j) => { S()[r - 1 + i][c - 1 + j] = v === undefined ? '' : clone(v); })); return self; },
        setValue: v => { ensure(r, c); S()[r - 1][c - 1] = clone(v); return self; },
        clearContent: () => { ensure(r + nr - 1, c + nc - 1); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) S()[r - 1 + i][c - 1 + j] = ''; return self; },
        getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc, getLastRow: () => r + nr - 1,
        sort: () => self,
      };
      self.clear = self.clearContent;
      return new Proxy(self, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? () => proxyRange : undefined) });
      // ملاحظة: الدوال غير المحاكاة (تنسيقات) لا تفعل شيئاً وتعيد النطاق
    }
    let proxyRange;
    const sh = {
      getName: () => name, setName: n => { sheets[n] = sheets[name]; delete sheets[name]; name = n; return sh; },
      getSheetId: () => Math.abs([...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)),
      getLastRow: lastRow, getLastColumn: width, getMaxRows: () => Math.max(S().length, 1000), getMaxColumns: () => Math.max(width(), 26),
      getDataRange: () => { const n = lastRow(), w = width(); return Range(1, 1, Math.max(n, 1), Math.max(w, 1)); },
      getRange: (r, c, nr, nc) => { if (typeof r === 'string') throw new Error('A1 غير مدعوم في المحاكاة: ' + r); proxyRange = Range(r, c, nr || 1, nc || 1); return proxyRange; },
      appendRow: row => { const a = S(); const n = lastRow(); a.splice(n, a.length - n); a.push(row.map(clone)); return sh; },
      deleteRow: i => { S().splice(i - 1, 1); return sh; }, deleteRows: (i, n) => { S().splice(i - 1, n); return sh; },
      insertRowsAfter: () => sh, insertRowAfter: () => sh, setFrozenRows: () => sh, hideSheet: () => sh, autoResizeColumns: () => sh,
      clear: () => { sheets[name] = []; return sh; }, clearContents: () => { sheets[name] = []; return sh; },
    };
    return new Proxy(sh, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? () => sh : undefined) });
  }
  const sheetObjs = {};
  const getSheet = n => (sheetObjs[n] = sheetObjs[n] || Sheet(n));
  const SS = {
    getSheetByName: n => sheets[n] ? getSheet(n) : null,
    insertSheet: n => { sheets[n] = sheets[n] || []; return getSheet(n); },
    getSheets: () => Object.keys(sheets).map(getSheet),
    deleteSheet: s => { delete sheets[s.getName()]; delete sheetObjs[s.getName()]; },
    getId: () => 'TEST_SS_ID', getUrl: () => 'https://example.invalid/ss', getName: () => 'Test', getSpreadsheetTimeZone: () => TZ,
  };
  const Cache = {
    get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
    getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    putAll: o => { Object.keys(o).forEach(k => { cache[k] = String(o[k]); }); }, removeAll: ks => ks.forEach(k => delete cache[k]),
  };
  const Props = {
    getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); return Props; }, deleteProperty: k => { delete props[k]; return Props; },
    getProperties: () => Object.assign({}, props), setProperties: o => { Object.keys(o).forEach(k => { props[k] = String(o[k]); }); return Props; },
    getKeys: () => Object.keys(props), deleteAllProperties: () => { Object.keys(props).forEach(k => delete props[k]); return Props; },
  };
  const lock = { tryLock: () => true, waitLock: () => {}, releaseLock: () => {}, hasLock: () => true };
  const blob = (data, mime, name) => { let b = toBuf(data); const o = { getBytes: () => toSigned(b), getDataAsString: () => b.toString('utf8'), getContentType: () => mime || 'application/octet-stream', getName: () => name || '', setName: n => { name = n; return o; }, setContentType: m => { mime = m; return o; }, copyBlob: () => blob(b, mime, name) }; return o; };
  const Utilities = {
    getUuid: () => crypto.randomUUID(), formatDate: fmtDate, sleep: () => {},
    DigestAlgorithm: { SHA_1: 'sha1', SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, s) => toSigned(crypto.createHash(alg).update(toBuf(s)).digest()),
    base64Encode: x => toBuf(x).toString('base64'), base64EncodeWebSafe: x => toBuf(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64Decode: s => toSigned(Buffer.from(String(s), 'base64')), base64DecodeWebSafe: s => toSigned(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
    newBlob: blob, gzip: b => b, ungzip: b => b,
  };
  const chain = () => new Proxy(function () {}, { get: (t, k) => (k === 'create' ? () => ({ getUniqueId: () => 'TRG' }) : chain()), apply: () => chain() });
  const ScriptApp = { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: n => { calls.triggers.push(n); return chain(); }, getService: () => ({ getUrl: () => 'https://example.invalid/exec' }), getOAuthToken: () => 'TEST_TOKEN', WeekDay: {}, EventType: {} };
  let fileSeq = 0;
  const file = (id, b) => ({ getId: () => id, getBlob: () => b, getName: () => b.getName(), setSharing: () => {}, setTrashed: () => {}, getUrl: () => 'https://example.invalid/f/' + id, getSize: () => b.getBytes().length, getMimeType: () => b.getContentType() });
  const folder = { getId: () => 'FOLDER', getName: () => 'FOLDER', setName: () => folder, createFile: b => { const id = 'F' + (++fileSeq); calls.drive[id] = b; return file(id, b); }, getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => folder, setSharing: () => {}, getUrl: () => 'https://example.invalid/folder' };
  // V4.13 — نسخ احتياطية: makeCopy لملف الشيت + getFiles في الفولدر (نسخ بتواريخ إنشاء متزايدة)
  calls.backups = calls.backups || [];
  const bkFile = r => ({ getId: () => r.id, getName: () => r.name, getUrl: () => 'https://example.invalid/b/' + r.id, getSize: () => 1000, getDateCreated: () => new Date(r.t), setTrashed: v => { if (v) r.trashed = true; } });
  folder.getFiles = () => { const live = calls.backups.filter(r => !r.trashed); let i = 0; return { hasNext: () => i < live.length, next: () => bkFile(live[i++]) }; };
  const ssFile = { makeCopy: (name, f) => { if (calls.backupFail) throw new Error(calls.backupFail); const r = { id: 'BK' + (calls.backups.length + 1), name, t: Date.now() + calls.backups.length }; calls.backups.push(r); return bkFile(r); } };
  const DriveApp = { getFolderById: () => folder, getRootFolder: () => folder, getFileById: id => { if (id === 'TEST_SS_ID') return ssFile; if (!calls.drive[id]) throw new Error('no file'); return file(id, calls.drive[id]); }, createFile: b => folder.createFile(b), Access: {}, Permission: {} };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => SS, flush: () => {}, create: () => SS, openById: () => SS },
    CacheService: { getScriptCache: () => Cache, getUserCache: () => Cache, getDocumentCache: () => Cache },
    PropertiesService: { getScriptProperties: () => Props, getUserProperties: () => Props, getDocumentProperties: () => Props },
    LockService: { getScriptLock: () => lock, getDocumentLock: () => lock, getUserLock: () => lock },
    Utilities, Session: { getScriptTimeZone: () => TZ, getEffectiveUser: () => ({ getEmail: () => 'test@example.invalid' }), getActiveUser: () => ({ getEmail: () => '' }) },
    ScriptApp, DriveApp,
    UrlFetchApp: { fetch: (url, o) => { calls.fetch.push({ url, o }); return { getResponseCode: () => 200, getContentText: () => '{"ok":true,"id":"F' + (++fileSeq) + '"}', getBlob: () => blob('') }; } },
    HtmlService: { createHtmlOutputFromFile: () => chain(), createTemplateFromFile: () => chain(), XFrameOptionsMode: { ALLOWALL: 1 } },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    MailApp: { sendEmail: () => {} }, Logger: { log: () => {} },
    console: { log: () => {}, warn: () => {}, error: () => {}, info: () => {} },
    Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, Intl, encodeURIComponent, decodeURIComponent,
  };
  const codePath = opts.code || process.env.CODE_GS || path.join(ROOT, 'apps-script', 'Code.gs');
  const script = new vm.Script(fs.readFileSync(codePath, 'utf8'), { filename: 'Code.gs' });
  const E = { sheets, props, cache, calls, ctx: null, TZ, fmtDate };
  // تنفيذ جديد (مثل نداء جديد في Apps Script): نفس البيانات، ومتغيرات عامة جديدة
  E.fresh = () => { const c = vm.createContext(Object.assign({}, ctx)); script.runInContext(c); E.ctx = c; return c; };
  E.fresh();
  return E;
}

// ── بذور بيانات تجريبية (أسماء وأرقام وهمية) ──
const H = n => Array.from({ length: n }, (_, i) => 'col' + (i + 1)); // رأس غير فاضي (صف رأس فاضي كان بيتشال مع أول إضافة)
const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const D = k => new Date(day0().getTime() + k * 864e5);
function seed(E, o) {
  o = o || {};
  const S = E.sheets, now = new Date();
  S.Users_Master = [['Username', 'Password', 'FullName', 'Role', 'IsActive', 'Salt'],
    ['admin', 'x', 'مدير تجريبي', 'Admin', true, ''],
    ['res', 'x', 'موظف حجوزات تجريبي', 'User', true, ''],
    ['view', 'x', 'متابعة فندق تجريبي', 'User', true, '']];
  S.Permissions_Master = [['Username', 'Screen', 'CanView', 'CanAdd', 'CanEdit', 'CanDelete'],
    ['res', 'bookings', true, true, true, false], ['res', 'availability', true, false, false, false],
    ['view', 'bookings', true, false, false, false]];
  S.User_Preferences = [['Username', 'PrefKey', 'PrefValue'], ['view', 'allowed_hotels', JSON.stringify(['فندق النور'])]];
  S.Contracts_Master = [H(18),
    ['K1', 'فندق النور', 'مورد تجريبي', D(-30), D(60), 90, 20, 100, 180000, 'admin', now, '', false, '', 'رئيسي', '', '', ''],
    ['K2', 'فندق الصفا', 'مورد تجريبي', D(-30), D(60), 90, 10, 80, 72000, 'admin', now, '', false, '', 'رئيسي', '', '', '']];
  S.Collection_Accounts = [H(3), ['COL-1', 'جهة أ', true], ['COL-2', 'جهة ب', true]];
  const clients = ['عميل تجريبي 1', 'عميل تجريبي 2', 'عميل تجريبي 3', 'مجموعة تجريبية'];
  S.Bookings_Master = [H(22)];
  const n = o.bookings == null ? 24 : o.bookings;
  for (let i = 0; i < n; i++) {
    const r = Array.from({ length: 22 }, () => ''), a = (i % 12) - 4, len = 2 + (i % 5);
    r[0] = 'B' + String(1000 + i); r[1] = i % 3 ? 'K1' : 'K2'; r[2] = clients[i % 4]; r[3] = i % 2 ? 'COL-1' : 'COL-2';
    r[4] = ['مؤكد', 'مبدئي', 'مؤكد', 'انتظار', 'مؤكد نسك'][i % 5]; r[5] = 1 + (i % 3); r[6] = D(a); r[7] = D(a + len); r[8] = len;
    r[9] = 100 + i; r[10] = r[5] * len * r[9]; r[11] = 'admin'; r[12] = now; r[14] = false;
    S.Bookings_Master.push(r);
  }
  S.Waitlist_Master = [H(14)]; S.Active_Sessions = [H(3)]; S.ID_Sequences = [H(2)];
  S.Global_Audit_Log = [H(10)]; S.Notifications_Master = [H(8)]; S.Notification_Reads = [H(3)];
  E.fresh();
  return E;
}
module.exports = { makeEnv, seed, fmtDate, D, H, ROOT };
