// V3.93 — سجل التنفيذ بالعينة + تنظيف صفوف القياس القديمة (Perf/PerfSlow/PerfLog)
const { makeEnv, seed, fmtDate } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('perf.test'), ck = R.ck;
const E = makeEnv(); seed(E); const c = E.fresh();
const keep = it => c._perfLogKeep_(it);
const N = 4000; let kept = 0;
for (let i = 0; i < N; i++) if (keep({ kind: 'exec', name: 'getBookingsAll', ms: 300, ok: true })) kept++;
ck(kept > N * 0.12 && kept < N * 0.28, 'قراءة سريعة ناجحة: تقريباً 1 من 5 (' + kept + ' من ' + N + ')');
ck(keep({ kind: 'exec', name: 'getBookingsAll', ms: 300, ok: false }) && keep({ kind: 'exec', name: 'getX', ms: 10, err: 'x' }), 'كل فشل يُسجَّل');
ck(keep({ kind: 'exec', name: 'getBookingsAll', ms: 2500, ok: true }), 'كل نداء بطيء (≥ 1.5 ث) يُسجَّل');
ck(keep({ kind: 'exec', name: 'saveBooking', ms: 100, ok: true }) && keep({ kind: 'network', name: 'deleteAccountPayment', ms: 50, ok: true }), 'كل كتابة تُسجَّل');
ck(keep({ kind: 'console', name: 'x', ms: 0 }) && keep({ kind: 'nav', name: 'x' }), 'أنواع السجل الأخرى (console/nav) كما هي');
// التنظيف
const day = k => new Date(Date.now() - k * 864e5);
E.sheets.Perf = [['Day', 'Hour', 'Fn', 'Count', 'Sum', 'Max', 'Fails', 'Ver'], ...[60, 50, 46, 30, 1].map(k => [fmtDate(day(k), 'Asia/Riyadh', 'yyyyMMdd'), '10', 'f', 1, 1, 1, 0, 'V'])];
E.sheets.PerfSlow = [['T', 'Fn', 'Ms', 'User', 'Ok', 'Ver'], ...[40, 25, 22, 10, 1].map(k => [day(k), 'f', 4000, '', 'نجاح', 'V'])];
E.sheets.PerfLog = [['T', 'Src', 'Kind', 'Name', 'Ms', 'Status', 'User', 'Ver', 'Det'], ...[9, 6, 4, 1].map(k => [day(k), 'server', 'exec', 'f', 1, 'ok', '', 'V', ''])];
const c2 = E.fresh(), props = c2.PropertiesService.getScriptProperties();
const n = c2._perfPruneLog_(props);
ck(E.sheets.Perf.length === 3 && E.sheets.PerfSlow.length === 3 && E.sheets.PerfLog.length === 3, 'التنظيف: Perf يبقى 45 يوماً، PerfSlow 21، PerfLog 5 (' + n + ' صف اتحذف)');
ck(E.fresh()._perfPruneLog_(props) === 0, 'التنظيف مرة كل ساعة على الأكثر');
R.done();
