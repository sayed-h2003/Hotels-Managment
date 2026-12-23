// V3.93 — الجلسة المحفوظة على الجهاز: الاستئناف، الرفض، الخروج من كل الأجهزة، ومنع النداء المباشر
const { makeEnv, seed } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('session.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const thr = fn => { try { fn(); return null; } catch (e) { return String(e.message || e); } };
const E = makeEnv(); seed(E);
let c = E.fresh();
const L = J(c.loginUser('admin', 'x', {}));
ck(L.success && /^[0-9a-f]{64}$/.test(L.token), 'الدخول يرجع رمز جلسة');
// استئناف
c = E.fresh(); let r = J(c.resumeSession(L.token, { boot: true, noHome: true, brandingVer: '' }));
ck(r.success && r.resumed && r.username === 'admin' && r.token === L.token && r.permissions && r.boot && !r.home, 'resumeSession: نفس الرمز + الصلاحيات + الإقلاع (بلا بيانات الشاشة الرئيسية مع noHome)');
c = E.fresh(); r = J(c.resumeSession(L.token, {}));
ck(r.success && !r.boot, 'resumeSession بلا boot: رد خفيف');
const auditN = E.sheets.Global_Audit_Log.filter(x => /تسجيل دخول/.test(x.join(' '))).length;
ck(auditN === 1, 'الاستئناف لا يُسجَّل «تسجيل دخول» جديد في سجل التعديلات');
c = E.fresh(); r = J(c.resumeSession('0'.repeat(64), {}));
ck(!r.success && r.expired, 'رمز غير موجود ⇒ مرفوض');
c = E.fresh(); r = J(c.resumeSession('not-a-token', {}));
ck(!r.success, 'رمز بصيغة خاطئة ⇒ مرفوض');
// تعطيل المستخدم
const L2 = J(E.fresh().loginUser('res', 'x', {}));
E.sheets.Users_Master.find(u => u[0] === 'res')[4] = false; E.fresh().api; c = E.fresh(); c._invalidateAuthCache_();
r = J(E.fresh().resumeSession(L2.token, {}));
ck(!r.success && r.expired, 'مستخدم معطَّل ⇒ الاستئناف مرفوض');
E.sheets.Users_Master.find(u => u[0] === 'res')[4] = true; E.fresh()._invalidateAuthCache_();
// خمول أكثر من 24 ساعة
const L3 = J(E.fresh().loginUser('view', 'x', {}));
E.fresh().resumeSession(L3.token, {}); // يكتب النسخة الدائمة
const key = Object.keys(E.props).find(k => k === 'SES_' + L3.token);
const rec = JSON.parse(E.props[key]); rec.r = Date.now() - 25 * 3600 * 1000; E.props[key] = JSON.stringify(rec); delete E.cache[key];
r = J(E.fresh().resumeSession(L3.token, {}));
ck(!r.success, 'جلسة خاملة أكثر من 24 ساعة ⇒ مرفوضة وتُحذف');
ck(!E.props[key], 'الرمز المنتهي اتحذف من الخادم');
// خروج من كل الأجهزة
const A1 = J(E.fresh().loginUser('admin', 'x', {})), A2 = J(E.fresh().loginUser('admin', 'x', {}));
E.fresh().api(A1.token, 'getBookingsAll'); E.fresh().api(A2.token, 'getBookingsAll');
r = J(E.fresh().api(A1.token, 'logoutAllMyDevices'));
ck(r.success, 'logoutAllMyDevices عبر البوابة');
ck(!J(E.fresh().resumeSession(A1.token, {})).success && !J(E.fresh().resumeSession(A2.token, {})).success && !J(E.fresh().resumeSession(L.token, {})).success, 'كل أجهزة المدير (3 رموز) خرجت ومنها الجهاز الحالي');
ck(/SESSION_EXPIRED/.test(thr(() => E.fresh().api(A2.token, 'getBookingsAll')) || ''), 'أي نداء برمز خارج ⇒ SESSION_EXPIRED');
// المدير يُخرج مستخدماً
const V = J(E.fresh().loginUser('view', 'x', {})), AD = J(E.fresh().loginUser('admin', 'x', {}));
ck(/غير مصرح/.test(thr(() => E.fresh().api(V.token, 'adminLogoutUserDevices', 'admin')) || ''), 'غير المدير لا يقدر يُخرج غيره');
r = J(E.fresh().api(AD.token, 'adminLogoutUserDevices', 'view'));
ck(r.success && !J(E.fresh().resumeSession(V.token, {})).success && J(E.fresh().resumeSession(AD.token, {})).success, 'المدير أخرج «view» من كل أجهزته وجلسته هو باقية');
ck(/غير موجود/.test(thr(() => E.fresh().api(AD.token, 'adminLogoutUserDevices', 'nobody')) || ''), 'مستخدم غير موجود ⇒ رسالة واضحة');
// منع النداء المباشر للدوال الجديدة خارج البوابة
ck(/SESSION_EXPIRED/.test(thr(() => E.fresh().logoutAllMyDevices('admin')) || '') && /SESSION_EXPIRED/.test(thr(() => E.fresh().adminLogoutUserDevices('view', 'admin')) || ''), 'النداء المباشر بلا بوابة مرفوض');
ck(!E.fresh()._apiTable_().resumeSession, 'resumeSession ليست في جدول البوابة (نقطة دخول موثوقة بالرمز نفسه)');
// تسجيل الخروج العادي ينهي الرمز
const W = J(E.fresh().loginUser('admin', 'x', {}));
E.fresh().api(W.token, 'logoutUser');
ck(!J(E.fresh().resumeSession(W.token, {})).success, 'تسجيل الخروج ينهي الرمز (لا استئناف بعده)');
// تغيير كلمة المرور يُخرج الأجهزة الأخرى
const P1 = J(E.fresh().loginUser('res', 'x', {})), P2 = J(E.fresh().loginUser('res', 'x', {}));
E.fresh().api(P1.token, 'getBookingsAll'); E.fresh().api(P2.token, 'getBookingsAll');
const cp = thr(() => E.fresh().api(P1.token, 'changeUserPassword', 'res', 'x', 'newpass123'));
ck(cp === null && !J(E.fresh().resumeSession(P2.token, {})).success && J(E.fresh().resumeSession(P1.token, {})).success, 'تغيير كلمة المرور يُخرج الأجهزة الأخرى ويُبقي الجهاز الحالي' + (cp ? ' — ' + cp : ''));
R.done();
