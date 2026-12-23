// كل دالة تناديها الواجهة (google.script.run.X) لازم تكون في جدول البوابة _apiTable_ (أو نقطة دخول موثوقة صريحة)
const fs = require('fs'), path = require('path');
const { makeEnv, ROOT } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('apitable.test'), ck = R.ck;
const html = fs.readFileSync(process.env.INDEX_HTML || path.join(ROOT, 'apps-script', 'Index.html'), 'utf8');
const called = new Set();
let i = 0;
while ((i = html.indexOf('google.script.run', i)) !== -1) {
  let j = i + 'google.script.run'.length;
  for (;;) {
    const m = /^\s*\.\s*([A-Za-z_$][\w$]*)\s*\(/.exec(html.slice(j, j + 200));
    if (!m) break;
    j += m[0].length; let depth = 1;
    while (depth && j < html.length) { const ch = html[j++]; if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === "'" || ch === '"') { const q = ch; while (j < html.length && html[j] !== q) { if (html[j] === '\\') j++; j++; } j++; } }
    if (!/^with(Success|Failure)Handler$|^withUserObject$/.test(m[1])) { called.add(m[1]); break; }
  }
  i += 10;
}
const E = makeEnv(), table = E.ctx._apiTable_();
const TRUSTED = new Set(['loginUser', 'resumeSession', 'resumeByReloadKey', 'api']); // V4.09 — مفتاح تحديث الصفحة نقطة دخول موثوقة زي resumeSession
const missing = [...called].filter(f => !table[f] && !TRUSTED.has(f));
ck(called.size > 100, 'الدوال المنادَاة من الواجهة: ' + called.size);
ck(!missing.length, 'كلها في جدول البوابة أو نقاط دخول موثوقة' + (missing.length ? ' — ناقص: ' + missing.join(', ') : ''));
const notFn = Object.keys(table).filter(k => typeof table[k].f !== 'function');
ck(!notFn.length, 'كل صفوف الجدول تشير لدوال موجودة' + (notFn.length ? ' — ' + notFn.join(', ') : ''));
const src = fs.readFileSync(path.join(ROOT, 'apps-script', 'Code.gs'), 'utf8'); // فحص المصدر (نسخة النشر تُغلِّف الدوال)
const unguarded = Object.keys(table).filter(k => { const m = new RegExp('function\\s+' + k + '\\s*\\([^)]*\\)\\s*\\{\\s*([^\\n]*)').exec(src); return m && !/_apiGuard_\(\)/.test(m[1]); });
ck(!unguarded.length, 'كل دوال البوابة تبدأ بـ _apiGuard_()' + (unguarded.length ? ' — بدون حارس: ' + unguarded.join(', ') : ''));
R.done();
