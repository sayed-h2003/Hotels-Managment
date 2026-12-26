// V4.10 — الصلاحيات في التصميم الجديد (للمدير بس): القايمة + الملخص، حسب الشاشة، الصلاحيات/الفنادق، الدور، الإضافة، التعطيل، الخروج، الحذف، الأدوار
const { start, reporter } = require('../lib/ui.js');
require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('nmp.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const SHOTS = process.env.NMP_SHOTS || '';
const yes = p => p.evaluate(() => document.getElementById('confirmDialogYes').click());
const perm = (T, u, s) => (T.E.sheets.Permissions_Master.filter(r => r[0] === u && r[1] === s).pop() || null);
const last = (T, fn) => T.calls.filter(c => c.fn === fn).pop();
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="P"]') && !/data-nmold="Permissions_Screen"/.test(document.getElementById('nm_main').innerHTML)), 'المدير: «الصلاحيات» في المزيد بالتصميم الجديد');
  await p.click('[data-nmgoscr="P"]'); await T.wait(2500);
  const L = await p.evaluate(() => ({ n: document.querySelectorAll('#nm_main [data-nmpm="u"]').length, kp: document.getElementById('nmpm_kp').innerText.replace(/\s+/g, ' '),
    res: document.querySelector('[data-u="res"]').innerText, view: document.querySelector('[data-u="view"]').innerText, adm: document.querySelector('[data-u="admin"]').innerText,
    fab: !!document.querySelector('.nm-fab[data-nmpm="add"]'), roles: !!document.querySelector('.nm-top [data-nmpm="roles"]') }));
  ck(L.n === 3 && /3 مستخدم/.test(L.kp) && /3 نشط/.test(L.kp) && /4 أدوار/.test(L.kp), 'القايمة: 3 مستخدمين + فوق 3 مستخدم/3 نشط/4 أدوار (' + L.kp + ')');
  ck(/شاشتين · 🏨 كل الفنادق/.test(L.res) && /بلا دور/.test(L.res), 'ملخص res: شاشتين · كل الفنادق');
  ck(/شاشة واحدة · 🏨 فندق النور/.test(L.view), 'ملخص view: شاشة واحدة · فندق النور');
  ck(/👑/.test(L.adm) && /كل الصلاحيات وكل الفنادق/.test(L.adm) && L.fab && L.roles, 'المدير 👑 + «＋ مستخدم» + زرار الأدوار');
  const ok5 = u => Object.keys(u).sort().join() === 'fullName,isActive,permissions,role,username';
  const src = T.calls.filter(c => !c.err && c.ret && (c.fn === 'getUsersScreenData' ? c.ret.users : c.fn === 'getPrefetchBundle' && c.ret.users && c.ret.users.users));
  ck(src.length && src.every(c => (c.fn === 'getUsersScreenData' ? c.ret.users : c.ret.users.users).every(ok5)) && await p.evaluate(() => NMPM.users.every(u => Object.keys(u).sort().join() === 'fullName,isActive,permissions,role,username')), 'البيانات من getUsersScreenData (أو حزمة التحميل المسبق) ومفيهاش كلمات مرور (' + src.map(c => c.fn).join(',') + ')');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/P_list.png' });
  // البحث
  await p.fill('#nmpm_q', 'view'); await T.wait(150);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_main [data-nmpm="u"]').length === 1 && document.activeElement.id === 'nmpm_q'), 'البحث بيفلتر والكتابة مكمّلة');
  await p.fill('#nmpm_q', ''); await T.wait(100);
  // حسب الشاشة
  await p.click('[data-nmpm="v"][data-v="s"]'); await T.wait(200);
  const S = await p.evaluate(() => { const c = document.querySelector('[data-nmpmscr="bookings"]'); const r = a => c.querySelector('.r[data-a="' + a + '"]').innerText; return { v: r('canView'), a: r('canAdd'), d: r('canDelete'), nt: document.querySelector('[data-nmpmscr="notif_new_booking"]').querySelectorAll('.r').length }; });
  ck(/موظف حجوزات تجريبي/.test(S.v) && /متابعة فندق تجريبي/.test(S.v) && /موظف حجوزات تجريبي/.test(S.a) && !/متابعة/.test(S.a) && /لا أحد/.test(S.d) && S.nt === 1, 'حسب الشاشة: الحجوزات (عرض: الاتنين، إضافة: res، حذف: لا أحد) والتنبيهات عرض بس');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/P_byscreen.png' });
  await p.click('[data-nmpm="v"][data-v="u"]'); await T.wait(200);
  // صلاحيات res: تبديل + حفظ
  await p.click('[data-u="res"]'); await T.wait(400);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('full') && s.querySelectorAll('.nmpm-tg').length >= 4 * 20 && /الشاشات الرئيسية/.test(s.innerText) && /صلاحيات فرعية/.test(s.innerText) && s.querySelector('[data-s="bookings"][data-a="canAdd"]').getAttribute('aria-pressed') === 'true' && s.querySelector('[data-s="notif_new_booking"][data-a="canAdd"]').disabled; }), 'شيت المستخدم: نفس المجموعات، عرض/إضافة/تعديل/حذف، والتنبيهات عرض بس');
  ck(await p.evaluate(() => ['udet', 'pw', 'out', 'act', 'del'].every(k => document.querySelector('#nm_sheet [data-nmpm="' + k + '"]')) && document.querySelectorAll('#nm_sheet [data-nmpm="role"]').length === 4), 'إجراءات المستخدم الخمسة + 4 أدوار للتطبيق');
  ck(await p.evaluate(() => { document.getElementById('nm_scrim').click(); return document.getElementById('nm_sheet').classList.contains('on'); }), 'الضغط برّه الشيت ما بيقفلوش (فيه تعديلات)');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/P_user.png' });
  await p.click('[data-s="contracts"][data-a="canView"]'); await p.click('[data-s="bookings"][data-a="canEdit"]');
  await p.click('[data-nmpm="save"]'); await T.wait(2000);
  let sv = last(T, 'saveUserPermissions');
  ck(sv && !sv.err && sv.args[0] === 'res' && sv.args[1].find(x => x.screen === 'contracts').canView === true && sv.args[1].find(x => x.screen === 'bookings').canEdit === false, 'الحفظ بنفس saveUserPermissions');
  ck(perm(T, 'res', 'contracts') && perm(T, 'res', 'contracts')[2] === true && perm(T, 'res', 'bookings')[4] === false, 'شيت Permissions_Master اتغيّر (contracts عرض، bookings من غير تعديل)');
  ck(await p.evaluate(() => !NMPM.sh && /3 شاشات/.test(document.querySelector('[data-u="res"]').innerText)), 'الشيت اتقفل والملخص بقى 3 شاشات');
  // الفنادق
  await p.click('[data-u="res"]'); await T.wait(300); await p.click('[data-nmpm="tab"][data-t="hotels"]'); await T.wait(300);
  ck(await p.evaluate(() => document.querySelector('[data-nmpm="allh"]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#nm_sheet [data-nmpm="h"]').length === 2), 'الفنادق: «كل الفنادق» شغّال + الفندقين');
  const nh0 = T.calls.filter(c => c.fn === 'saveUserAllowedHotels').length;
  await p.click('[data-nmpm="allh"]'); await T.wait(150); await p.click('[data-nmpm="save"]'); await T.wait(300);
  ck(await p.evaluate(() => !!NMPM.sh) && T.calls.filter(c => c.fn === 'saveUserAllowedHotels').length === nh0, 'من غير فندق ⇒ ما بيحفظش');
  await p.click('[data-nmpm="h"][data-h="فندق الصفا"]'); await p.click('[data-nmpm="save"]'); await T.wait(2000);
  sv = last(T, 'saveUserAllowedHotels');
  ck(sv && !sv.err && sv.args[0] === 'res' && JSON.stringify(sv.args[1]) === '["فندق الصفا"]', 'قصر الفنادق بنفس saveUserAllowedHotels');
  ck(T.E.sheets.User_Preferences.some(r => r[0] === 'res' && r[1] === 'allowed_hotels' && r[2] === '["فندق الصفا"]') && await p.evaluate(() => /🏨 فندق الصفا/.test(document.querySelector('[data-u="res"]').innerText)), 'اتسجّل في الشيت والملخص بقى «فندق الصفا»');
  // إضافة مستخدم
  await p.click('[data-nmpm="add"]'); await T.wait(300);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/P_add.png' });
  await p.fill('#nmpm_afn', 'مستخدم جديد تجريبي'); await p.fill('#nmpm_aun', 'nu1'); await p.fill('#nmpm_apw', '12'); await p.click('[data-nmpm="addsave"]'); await T.wait(200);
  ck(await p.evaluate(() => /4 أحرف/.test(document.getElementById('nmpm_err').textContent)) && !T.calls.some(c => c.fn === 'addUser'), 'كلمة مرور قصيرة ⇒ رسالة ومفيش إضافة');
  await p.fill('#nmpm_apw', '12345'); await p.click('[data-nmpm="addsave"]'); await T.wait(2500);
  sv = last(T, 'addUser');
  ck(sv && !sv.err && sv.args[0] === 'nu1' && sv.args[3] === 'User' && T.E.sheets.Users_Master.some(r => r[0] === 'nu1' && r[2] === 'مستخدم جديد تجريبي'), 'الإضافة بنفس addUser واتسجل في Users_Master');
  ck(await p.evaluate(() => NMPM.sh && NMPM.sh.k === 'user' && NMPM.sh.u === 'nu1' && !!document.querySelector('[data-u="nu1"]')), 'بعد الإضافة بتفتح صلاحياته وظهر في القايمة');
  // تطبيق دور
  await p.click('[data-nmpm="role"][data-r="محاسب"]'); await T.wait(200); await yes(p); await T.wait(2500);
  sv = last(T, 'applyRoleToUser');
  ck(sv && !sv.err && sv.args[0] === 'nu1' && sv.args[1] === 'محاسب' && perm(T, 'nu1', 'financial_report') && perm(T, 'nu1', 'financial_report')[2] === true, 'تطبيق الدور بنفس applyRoleToUser والشيت اتملى');
  ck(await p.evaluate(() => document.querySelector('[data-s="financial_report"][data-a="canView"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-nmpm="role"][data-r="محاسب"]').getAttribute('aria-pressed') === 'true'), 'المصفوفة اتحدّثت والدور متعلّم');
  // خروج من كل الأجهزة
  await p.click('[data-nmpm="out"]'); await T.wait(200); await yes(p); await T.wait(1200);
  sv = last(T, 'adminLogoutUserDevices');
  ck(sv && !sv.err && sv.args[0] === 'nu1', 'خروج من كل الأجهزة بنفس adminLogoutUserDevices');
  // تعطيل
  await p.click('[data-nmpm="act"]'); await T.wait(2000);
  sv = last(T, 'setUserActiveState');
  ck(sv && !sv.err && sv.args[1] === false && T.E.sheets.Users_Master.find(r => r[0] === 'nu1')[4] === false, 'التعطيل بنفس setUserActiveState والشيت اتغيّر');
  ck(await p.evaluate(() => /تفعيل المستخدم/.test(document.querySelector('[data-nmpm="act"]').innerText) && /معطّل/.test(document.querySelector('[data-u="nu1"]').innerText)), 'الزرار بقى «تفعيل» والكارت «معطّل»');
  // بيانات المستخدم + كلمة المرور
  await p.click('[data-nmpm="udet"]'); await T.wait(200); await p.fill('#nmpm_fn', 'اسم معدّل تجريبي'); await p.click('[data-nmpm="udetsave"]'); await T.wait(2000);
  ck(T.E.sheets.Users_Master.find(r => r[0] === 'nu1')[2] === 'اسم معدّل تجريبي' && await p.evaluate(() => NMPM.sh && !NMPM.sh.sub), 'بيانات المستخدم بنفس updateUserDetails ورجع للصلاحيات');
  await p.click('[data-nmpm="pw"]'); await T.wait(200); await p.fill('#nmpm_pw', 'abcd1'); await p.click('[data-nmpm="pwsave"]'); await T.wait(1500);
  sv = last(T, 'adminResetPassword');
  ck(sv && !sv.err && sv.args[0] === 'nu1' && await p.evaluate(() => !document.getElementById('nm_sheet').innerText.includes('abcd1')), 'كلمة المرور بنفس adminResetPassword');
  // حذف
  await p.click('[data-nmpm="del"]'); await T.wait(200);
  ck(await p.evaluate(() => /الحذف نهائي/.test(document.getElementById('nm_sheet').innerText)) && !T.calls.some(c => c.fn === 'deleteUser'), 'الحذف بيطلب تأكيد الأول');
  await p.click('[data-nmpm="delok"]'); await T.wait(2000);
  sv = last(T, 'deleteUser');
  ck(sv && !sv.err && !T.E.sheets.Users_Master.some(r => r[0] === 'nu1') && await p.evaluate(() => !NMPM.sh && !document.querySelector('[data-u="nu1"]')), 'الحذف بنفس deleteUser واختفى');
  // المدير: بيانات/كلمة مرور/خروج بس
  await p.click('[data-u="admin"]'); await T.wait(300);
  ck(await p.evaluate(() => ['udet', 'pw', 'out'].every(k => document.querySelector('#nm_sheet [data-nmpm="' + k + '"]')) && !document.querySelector('#nm_sheet [data-nmpm="act"],#nm_sheet [data-nmpm="del"],#nm_sheet .nmpm-tg')), 'المدير: بيانات + كلمة مرور + خروج بس');
  await p.click('#nm_sheet [data-nmpm="x"]'); await T.wait(200);
  // الأدوار
  await p.click('.nm-top [data-nmpm="roles"]'); await T.wait(800);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_sheet [data-nmpm="roleed"]').length === 4), 'الأدوار: 4');
  await p.click('[data-nmpm="rolenew"]'); await T.wait(300); await p.fill('#nmpm_rn', 'دور تجريبي'); await p.click('[data-s="bookings"][data-a="canView"]'); await p.click('[data-nmpm="rolesave"]'); await T.wait(2500);
  sv = last(T, 'saveRole');
  ck(sv && !sv.err && sv.args[0] === 'دور تجريبي' && sv.args[1].bookings.canView === true && await p.evaluate(() => !!document.querySelector('[data-nmpm="roleed"][data-r="دور تجريبي"]')), 'دور جديد بنفس saveRole وظهر في القايمة');
  await p.click('[data-nmpm="roleed"][data-r="محاسب"]'); await T.wait(1500);
  ck(await p.evaluate(() => !document.querySelector('[data-nmpm="roledel"]') && document.querySelector('[data-s="financial_report"][data-a="canView"]').getAttribute('aria-pressed') === 'true'), 'دور افتراضي: صلاحياته ظاهرة ومن غير حذف');
  await p.click('[data-s="dashboard"][data-a="canView"]'); await p.click('[data-nmpm="rolesave"]'); await T.wait(2500);
  sv = last(T, 'updateRoleAndPropagate');
  ck(sv && !sv.err && sv.args[0] === 'محاسب' && sv.args[1].dashboard.canView === true, 'تعديل الدور بنفس updateRoleAndPropagate');
  await p.click('[data-nmpm="roleed"][data-r="دور تجريبي"]'); await T.wait(1500); await p.click('[data-nmpm="roledel"]'); await T.wait(200); await yes(p); await T.wait(2500);
  sv = last(T, 'deleteRole');
  ck(sv && !sv.err && await p.evaluate(() => !document.querySelector('[data-nmpm="roleed"][data-r="دور تجريبي"]')), 'حذف الدور بنفس deleteRole');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/P_roles.png' });
  await p.click('#nm_sheet [data-nmpm="x"]'); await T.wait(200);
  ck(await p.evaluate(() => { nmGoScr('B'); return !NMPM.sh && !_nmExtBusy_(); }), 'الخروج من الشاشة بيصفّر حالتها');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (أدمن)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // مستخدم عادي
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !document.querySelector('[data-nmgoscr="P"]') && !_nmCan_('P')), 'res: مفيش «الصلاحيات» في المزيد');
  await p.evaluate(() => nmGoScr('P')); await T.wait(1500);
  ck(await p.evaluate(() => NM.scr !== 'P' && !document.querySelector('[data-nmpm="u"]')) && !T.calls.some(c => c.fn === 'getUsersScreenData'), 'res: فتحها بالعافية بيرجّعه ومفيش نداء بيانات');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (res)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
