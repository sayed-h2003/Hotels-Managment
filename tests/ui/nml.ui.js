// V4.10 — سجل التعديلات في التصميم الجديد: القائمة بالأيام، الأقسام، الفترات، البحث، الفلاتر، التفاصيل (قبل/بعد)، فتح السجل، تحميل 20 كمان، والصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { D, H } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('nml.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const SHOTS = process.env.SHOTS || '';
const at = (k, h, m) => { const d = D(k); d.setHours(h, m, 0, 0); return d; };
const seedMore = E => {
  const A = [];
  let n = 0; const id = () => 'LOG-T' + String(++n).padStart(4, '0');
  // حشو لاختبار الترقيم: 24 حجز جديد على B1002 (فندق النور) على 5 أيام
  for (let i = 0; i < 24; i++) A.push([id(), at(-(i % 5) - 1, 8 + (i % 9), i), 'الحجوزات', 'إنشاء حجز', 'B1002', '', '', '', 'تم إنشاء حجز تجريبي رقم ' + i, 'res']);
  A.push([id(), at(-20, 10, 0), 'الحجوزات', 'إنشاء حجز', 'B1001', '', '', '', 'حجز قديم برا آخر 7 أيام', 'res']);
  A.push([id(), at(-2, 11, 3), 'النظام', 'تصحيح تقويم هجري', '1448', '', '', '', 'رجب: 0 ← +1', 'admin']);
  A.push([id(), at(-1, 18, 5), 'التعاقدات', 'تعديل', 'K1', 'عدد الغرف', '20', '22', 'عدد الغرف: 20 ← 22', 'admin']);
  A.push([id(), at(0, 9, 58), 'الحجوزات', 'إنشاء حجز', 'B1003', '', '', '', 'حجز في فندق الصفا', 'admin']);
  A.push([id(), at(0, 10, 15), 'نسك', 'إنشاء اتفاقية', '0001', '', '', '', 'اتفاقية جديدة رقم 2027-1001 على الحجز B1004 — 30 فرد — 6 ليلة', 'admin']);
  A.push([id(), at(0, 10, 20), 'النظام', 'تسجيل دخول', 'res', '', '', '', 'دخول', 'res']);
  const t = at(0, 10, 42);
  A.push([id(), t, 'الحجوزات', 'تعديل', 'B1001', 'عدد الغرف', '10', '12', 'عدد الغرف: 10 ← 12', 'res']);
  A.push([id(), t, 'الحجوزات', 'تعديل', 'B1001', 'تاريخ الخروج', '15/01/2027', '16/01/2027', 'تاريخ الخروج: 15/01/2027 ← 16/01/2027', 'res']);
  A.push([id(), t, 'الحجوزات', 'تعديل', 'B1001', 'سعر البيع', '380', '360', 'سعر البيع: 380 ← 360', 'res']);
  A.sort((a, b) => a[1] - b[1]);
  E.sheets.Global_Audit_Log = [H(10)].concat(A);
  E.sheets.Nusuk_Agreements = [H(13), ['0001', 'فندق النور', 'B1004', '2027-1001', 30, D(0), D(6), 6, '', 'admin', new Date(), '', false]];
  E.sheets.Contracts_Master.forEach((r, i) => { if (i && r[0] === 'K1') r[17] = 80; });
  // al: سجل التعديلات + الحجوزات عرض بس، فندق النور بس، من غير المالي
  E.sheets.Permissions_Master.push(['al', 'audit_log', true, false, false, false], ['al', 'bookings', true, false, false, false]);
  const u = E.sheets.Users_Master.find(x => x[0] === 'res').slice(); u[0] = 'al'; u[2] = 'مراجع سجل تجريبي'; E.sheets.Users_Master.push(u);
  E.sheets.User_Preferences.push(['al', 'allowed_hotels', JSON.stringify(['فندق النور'])]);
};
const lastLog = T => T.calls.filter(c => c.fn === 'getGlobalAuditLogPage').pop();
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="L"]') && !/AuditLog_Screen/.test(document.getElementById('nm_main').innerHTML)), '«المزيد»: سجل التعديلات بالتصميم الجديد (والقديم مش مكرر)');
  await p.click('[data-nmgoscr="L"]'); await T.wait(2000);
  let c = lastLog(T);
  const today = await p.evaluate(() => _nmToday_());
  ck(c && !c.err && c.args[1] === 1 && c.args[2] === 20 && c.args[0].fromDate && c.args[0].toDate === today && c.args[0].showLogin === false, 'التحميل الأول: صفحة 1 × 20، آخر 7 أيام، من غير الدخول والخروج');
  const L0 = await p.evaluate(() => ({ title: document.querySelector('.nm-top h2').innerText, days: [].map.call(document.querySelectorAll('.nm-aldh'), x => x.innerText), cards: document.querySelectorAll('.nm-al').length, first: document.querySelector('.nm-al').innerText, more: (document.querySelector('[data-nmlmore]') || {}).innerText || '', sub: document.querySelector('#nm_main > .nm-sub').innerText, per: document.querySelector('[data-nmlper="w"]').getAttribute('aria-pressed'), back: !!document.querySelector('[data-nmback]') }));
  ck(/سجل التعديلات/.test(L0.title) && L0.back, 'العنوان + زرار الرجوع للمزيد');
  ck(/^اليوم · .*هـ/.test(L0.days[0]) && /^أمس/.test(L0.days[1]), 'تقسيم بالأيام بالهجري: اليوم · … هـ / أمس');
  ck(/\d\d:42/.test(L0.first) && /#B1001/.test(L0.first) && /\(3 خانات\)/.test(L0.first) && /عدد الغرف: 10 ← 12/.test(L0.first.replace(/\s+/g, ' ')), 'تعديلات نفس الدقيقة على نفس الحجز = كارت واحد (3 خانات)' + (R.last ? '' : ' :: ' + L0.first.replace(/\s+/g, ' ')));
  ck(L0.per === 'true' && /عملية · الأحدث أولًا · بدون الدخول والخروج/.test(L0.sub), 'شريحة «آخر 7 أيام» مختارة + سطر العدد');
  ck(/تحميل 20 إضافية \(20 من 2[0-9]\)/.test(L0.more) || /تحميل \d+ إضافية \(20 من/.test(L0.more), '«تحميل … إضافية» ظاهر: ' + L0.more);
  // تحميل كمان
  await p.click('[data-nmlmore]'); await T.wait(1500); c = lastLog(T);
  const L1 = await p.evaluate(() => ({ n: NM.l.rows.length, t: NM.l.total, more: !!document.querySelector('[data-nmlmore]') }));
  ck(c.args[1] === 2 && L1.n === L1.t && !L1.more, 'تحميل كمان: صفحة 2 واتضافت تحت (' + L1.n + ' من ' + L1.t + ')');
  // الفترات
  await p.click('[data-nmlper="d"]'); await T.wait(1500); c = lastLog(T);
  ck(c.args[0].fromDate === today && c.args[0].toDate === today && await p.evaluate(() => document.querySelectorAll('.nm-aldh').length === 1), '«النهارده»: من = إلى = النهارده ويوم واحد بس');
  await p.click('[data-nmlper=""]'); await T.wait(1500); c = lastLog(T);
  ck(c.args[0].fromDate === '' && c.args[0].toDate === '', '«كل الفترات»: من غير تواريخ');
  await p.click('[data-nmlper="m"]'); await T.wait(1500); c = lastLog(T);
  ck(c.args[0].fromDate === today.slice(0, 8) + '01', '«الشهر ده»: من أول الشهر');
  await p.click('[data-nmlper=""]'); await T.wait(1500);
  // الأقسام
  await p.click('[data-nmlsec="نسك"]'); await T.wait(1500); c = lastLog(T);
  ck(c.args[0].screen === 'نسك' && await p.evaluate(() => document.querySelectorAll('.nm-al').length === 1 && /إنشاء اتفاقية/.test(document.querySelector('.nm-al').innerText)), 'شريحة القسم «نسك» بتتبعت للخادم وتفلتر');
  await p.click('[data-nmlsec=""]'); await T.wait(1500);
  // البحث برقم السجل
  await p.click('#nml_q'); await p.keyboard.type('K1'); await T.wait(1800); c = lastLog(T);
  const sq = await p.evaluate(() => ({ n: document.querySelectorAll('.nm-al').length, f: document.activeElement && document.activeElement.id, v: document.getElementById('nml_q').value }));
  ck(c.args[0].recordId === 'K1' && sq.n === 1 && sq.f === 'nml_q' && sq.v === 'K1', 'البحث برقم السجل (K1) بيتبعت للخادم والكتابة مش بتتقطع');
  // تفاصيل تعاقد + فتح التعاقد
  await p.click('.nm-al'); await T.wait(300);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && !!s.querySelector('.nm-aldif') && /20/.test(s.querySelector('.nm-aldif .o').innerText) && /22/.test(s.querySelector('.nm-aldif .n').innerText) && /فتح التعاقد/.test(s.innerText); }), 'تفاصيل التعاقد: جدول قبل/بعد + «فتح التعاقد»');
  await p.click('[data-nmlrec]'); await T.wait(2500);
  ck(await p.evaluate(() => NM.scr === 'K' && /عقد #K1/.test(document.getElementById('nm_sheet').innerText) && document.getElementById('nm_sheet').classList.contains('on')), '«فتح التعاقد» ⇒ شاشة العقود وتفاصيل K1');
  // رجوع للسجل: البحث بيفضل
  await p.evaluate(() => { nmCloseSheet(); nmGoScr('L'); }); await T.wait(1500);
  ck(await p.evaluate(() => document.getElementById('nml_q').value === 'K1' && NM.l.rows.length === 1), 'الرجوع للسجل: البحث محفوظ');
  await p.fill('#nml_q', ''); await T.wait(1800);
  // تفاصيل الحجز (3 خانات) + فتح الحجز
  await p.click('.nm-al[data-nmlo="0"]'); await T.wait(300);
  const dt = await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return { rows: s.querySelectorAll('.nm-aldif .o').length, txt: s.innerText, hotel: /فندق النور/.test(s.querySelector('.nm-shh').innerText) }; });
  ck(dt.rows === 3 && /التغييرات/.test(dt.txt) && /380/.test(dt.txt) && /هـ/.test(dt.txt) && /فتح الحجز/.test(dt.txt), 'تفاصيل الحجز: 3 خانات قبل/بعد + الهجري + «فتح الحجز»');
  ck(dt.hotel, 'اسم الفندق في التفاصيل (من الحجوزات المحمّلة)');
  await p.click('[data-nmlrec]'); await T.wait(2000);
  ck(await p.evaluate(() => NM.scr === 'B' && /B1001/.test(document.getElementById('nm_sheet').innerText) && document.getElementById('nm_sheet').classList.contains('on')), '«فتح الحجز» ⇒ بيانات الحجز B1001');
  // فتح الاتفاقية
  await p.evaluate(() => { nmCloseSheet(); nmGoScr('L'); }); await T.wait(1500);
  await p.click('[data-nmlsec="نسك"]'); await T.wait(1500); await p.click('.nm-al'); await T.wait(300);
  ck(await p.evaluate(() => /فتح الاتفاقية/.test(document.getElementById('nm_sheet').innerText) && !document.querySelector('#nm_sheet .nm-aldif') && /2027-1001/.test(document.querySelector('#nm_sheet .nm-box').innerText)), 'تفاصيل من غير خانات = الملخص + «فتح الاتفاقية»');
  await p.click('[data-nmlrec]'); await T.wait(3500);
  ck(await p.evaluate(() => NM.scr === 'N' && /2027-1001/.test(document.getElementById('nm_sheet').innerText)), '«فتح الاتفاقية» ⇒ شاشة نسك وتفاصيل الاتفاقية');
  // الفلاتر
  await p.evaluate(() => { nmCloseSheet(); nmGoScr('L'); }); await T.wait(1500);
  await p.click('[data-nmlsec=""]'); await T.wait(1500);
  await p.click('.nm-top [data-nmlflt]'); await T.wait(600);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && !!s.querySelector('[data-nmlfs]') && !!s.querySelector('[data-nmlfh="فندق النور"]') && !!s.querySelector('#nml_from') && !!s.querySelector('[data-nmlfl]'); }), 'شيت الفلاتر: القسم/الإجراء/المستخدم/الفندق/من-إلى/الدخول والخروج');
  await p.click('[data-nmlfs="الحجوزات"]'); await T.wait(150);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmlfa="إصدار تأكيد حجز"]') && !document.querySelector('[data-nmlfa="إنشاء اتفاقية"]')), 'الإجراءات بتتغيّر حسب القسم');
  await p.click('[data-nmlfa="تعديل"]'); await p.fill('#nml_u', 'res'); await p.click('[data-nmlfh="فندق النور"]'); await p.click('[data-nmlfl]');
  await p.click('[data-nmlfok]'); await T.wait(1500); c = lastLog(T);
  ck(c.args[0].screen === 'الحجوزات' && c.args[0].actionType === 'تعديل' && c.args[0].user === 'res' && c.args[0].hotel === 'فندق النور' && c.args[0].showLogin === true, 'الفلاتر بتتبعت للخادم زي الكمبيوتر بالظبط');
  ck(await p.evaluate(() => document.querySelectorAll('.nm-al').length === 1 && /4/.test(document.querySelector('.nm-top .nm-dot').innerText) && !!document.querySelector('[data-nmlclr]')), 'النتيجة كارت واحد + عدّاد الفلاتر على الزرار + «مسح»');
  // تواريخ مخصصة
  await p.click('.nm-top [data-nmlflt]'); await T.wait(300);
  await p.evaluate(d => { const i = document.getElementById('nml_from'); i.value = d; i.dispatchEvent(new Event('change', { bubbles: true })); }, await p.evaluate(() => _nmAdd_(_nmToday_(), -2)));
  await T.wait(150);
  ck(await p.evaluate(() => NM.l.d.per === 'c' && document.querySelector('[data-nmlfp="w"]').getAttribute('aria-pressed') === 'false'), 'اختيار تاريخ ⇒ فترة مخصصة');
  await p.click('[data-nmlfclr]'); await T.wait(1500);
  const cf = await p.evaluate(() => _nmlFilters_());
  ck(!cf.screen && !cf.actionType && !cf.user && !cf.hotel && !cf.showLogin && !cf.recordId, '«مسح الكل» بيرجّع كل حاجة');
  ck(await p.evaluate(() => NM.l.per === 'w' && !document.querySelector('.nm-top .nm-dot')), 'بعد المسح: آخر 7 أيام ومفيش عدّاد');
  // الإغلاق بالخلفية مش بيعلّق الشاشة
  await p.click('.nm-al'); await T.wait(300); await p.mouse.click(195, 60); await T.wait(300);
  await p.click('[data-nmlper="d"]'); await T.wait(1500);
  ck(await p.evaluate(() => NM.l.per === 'd' && !NM.l.cur), 'بعد قفل الشيت من الخلفية الشرايح شغّالة');
  // خطأ الخادم
  T.failNext = r => r.fn === 'getGlobalAuditLogPage';
  await p.fill('#nml_q', 'ZZ9'); await T.wait(1800);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmlr]') && /إعادة المحاولة/.test(document.getElementById('nm_main').innerText)), 'خطأ الاتصال ⇒ «إعادة المحاولة»');
  await p.click('[data-nmlr]'); await T.wait(1500);
  ck(await p.evaluate(() => !NM.l.err && !!NM.l.rows && /لا توجد عمليات/.test(document.getElementById('nm_main').innerText)), '«إعادة المحاولة» بيحمّل تاني');
  await p.fill('#nml_q', ''); await T.wait(1800);
  if (SHOTS) {
    await p.click('[data-nmlper=""]'); await T.wait(1500); await p.screenshot({ path: SHOTS + '/L_list.png' });
    await p.click('.nm-al[data-nmlo="0"]'); await T.wait(500); await p.screenshot({ path: SHOTS + '/L_detail.png' }); await p.evaluate(() => nmCloseSheet());
    await p.click('.nm-top [data-nmlflt]'); await T.wait(600); await p.screenshot({ path: SHOTS + '/L_filters.png' }); await p.evaluate(() => nmCloseSheet());
  }
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (أدمن)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // مستخدم محدود: فندق النور بس ومن غير المالي
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('al'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="L"]') && !document.querySelector('[data-nmgoscr="K"]')), 'al: سجل التعديلات في المزيد (ومن غير العقود)');
  await p.click('[data-nmgoscr="L"]'); await T.wait(2000);
  await p.click('[data-nmlper=""]'); await T.wait(1500);
  const al = await p.evaluate(() => ({ txt: document.getElementById('nm_main').innerText, ids: NM.l.rows.map(r => r.recordId) }));
  ck(al.ids.indexOf('B1003') < 0 && al.ids.indexOf('B1001') > -1, 'al: سجلات فندق الصفا مش ظاهرة (نفس فلترة الخادم)');
  await p.click('.nm-al[data-nmlo="0"]'); await T.wait(300);
  const as = await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return { t: s.innerText, rec: !!s.querySelector('[data-nmlrec]') }; });
  ck(!/380|360/.test(as.t) && /•••/.test(as.t) && /الجانب المالي/.test(as.t), 'al: السعر مخفي (•••) مع ملاحظة الجانب المالي');
  ck(as.rec, 'al: «فتح الحجز» ظاهر لأنه بيشوف الحجوزات');
  await p.evaluate(() => nmCloseSheet());
  const kc = await p.evaluate(() => { const g = _nmlGroups_().findIndex(x => x.screen === 'التعاقدات'); return g; });
  if (kc > -1) { await p.evaluate(i => nmlDet(i), kc); await T.wait(300); ck(await p.evaluate(() => !document.querySelector('#nm_sheet [data-nmlrec]')), 'al: تعاقد من غير «فتح التعاقد» (مالوش صلاحية العقود)'); await p.evaluate(() => nmCloseSheet()); }
  else ck(true, 'al: مفيش سجلات تعاقدات ظاهرة');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (al)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // مستخدم من غير صلاحية السجل
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !document.querySelector('[data-nmgoscr="L"]') && !_nmCan_('L')), 'res: مفيش سجل التعديلات خالص');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (res)');
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
