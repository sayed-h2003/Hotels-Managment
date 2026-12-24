// V4.10 — لوحة المعلومات في التصميم الجديد: الأرقام فوق، أداء الفنادق، الحجوزات القريبة، فترات الفراغ ← التوافر، مبيعات الجهات، الإلغاء والأوفر، والصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { D } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('nmd.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const SHOT = process.env.NMD_SHOTS || '';
const _isoOf = s => { const p = s.split('/'); return p[2] + '-' + p[1] + '-' + p[0]; };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const seedMore = E => {
  const P = E.sheets.Permissions_Master, U = E.sheets.Users_Master, base = U.find(x => x[0] === 'res');
  const mk = n => { const u = base.slice(); u[0] = n; U.push(u); };
  mk('dv'); P.push(['dv', 'dashboard', true, false, false, false], ['dv', 'bookings', true, false, false, false], ['dv', 'availability', true, false, false, false]);
  mk('dn'); P.push(['dn', 'dashboard', true, false, false, false]);
  P.push(['view', 'dashboard', true, false, false, false]);
  // حجز داخل النهارده ومغادرة النهارده معروفين
  const B = E.sheets.Bookings_Master, r = Array.from({ length: 22 }, () => '');
  r[0] = 'B9001'; r[1] = 'K2'; r[2] = 'عميل اللوحة'; r[3] = 'COL-2'; r[4] = 'مؤكد'; r[5] = 3; r[6] = D(0); r[7] = D(4); r[8] = 4; r[9] = 90; r[10] = 1080; r[11] = 'admin'; r[12] = new Date(); r[14] = false;
  B.push(r);
  const c = r.slice(); c[0] = 'B9002'; c[2] = 'عميل ملغي'; c[4] = 'ملغي'; c[6] = D(1); c[7] = D(3); B.push(c);
};
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="D"]') && !/data-nmold="Dashboard_Screen"/.test(document.getElementById('nm_main').innerHTML)), '«المزيد»: لوحة المعلومات بالتصميم الجديد (والقديمة مش متكررة)');
  await p.click('[data-nmgoscr="D"]'); await T.wait(2500);
  const c0 = T.calls.filter(c => c.fn === 'getDashboardData').length;
  const S = await p.evaluate(() => {
    const d = NM.dsh.data, t = _nmToday_(), m = document.getElementById('nm_main');
    const deps = NM.rows.filter(b => b.checkOutIso === t && b.status !== 'ملغي' && b.status !== 'لاغي' && +b.roomCount > 0).length;
    const arr = d.upcomingBookings.filter(b => _nmIso_(b.checkIn) === t).length;
    const kp = [...document.querySelectorAll('.nm-kpis .nm-kp b')].map(b => b.textContent);
    return { title: document.querySelector('.nm-top h2').textContent, back: !!document.querySelector('[data-nmback]'), ref: !!document.querySelector('.nm-top [data-nmdr]'),
      kp, arr, deps, up: d.upcomingBookings.length, ucards: m.querySelectorAll('[data-nmdbk]').length, hb: m.querySelectorAll('.nmd-hb').length, hs: d.hotelSummary.length,
      low: Math.min(30, _nmDshLows_().length), past: d.lowOccPeriods.length - _nmDshLows_().length, lcards: m.querySelectorAll('[data-nmdlow]').length, mx: m.querySelectorAll('.nmd-mx').length, mxn: Object.keys(d.salesMatrix).length + 1,
      kr: m.querySelectorAll('.nmd-kr:not(.h)').length, krn: d.kpis.byHotel.length, upd: !!/آخر تحديث/.test(m.innerText), first: (m.querySelector('[data-nmdbk]') || {}).dataset,
      firstTxt: (m.querySelector('[data-nmdbk]') || { innerText: '' }).innerText, cancelled: m.querySelectorAll('[data-nmdbk="B9002"]').length,
      hj: !!(m.querySelector('[data-nmdbk] small') || {}).textContent, fab: !!document.querySelector('.nm-fab') };
  });
  ck(/لوحة المعلومات/.test(S.title) && S.back && S.ref && !S.fab, 'العنوان + رجوع + 🔄 تحديث، ومن غير زرار عائم');
  ck(c0 <= 1, 'getDashboardData: نداء واحد على الأكتر (من الحزمة المسبقة لو موجودة) (' + c0 + ')');
  ck(S.kp.length === 3 && +S.kp[0] === S.arr && S.arr >= 1 && +S.kp[1] === S.deps && +S.kp[2] === S.up, 'فوق: وصول ' + S.kp[0] + ' · مغادرة ' + S.kp[1] + ' · دخول الأسبوع ' + S.kp[2]);
  ck(S.upd, 'سطر «آخر تحديث»');
  ck(S.hb === S.hs && S.hs === 2, 'أداء الفنادق: كارت لكل فندق (' + S.hb + ')');
  ck(await p.evaluate(() => { const c = document.querySelector('.nmd-hb'); return c.querySelectorAll('.nmd-hc > div').length === 3 && /ربح|خسارة/.test(c.innerText) && /المبيعات/.test(c.innerText) && /التكلفة/.test(c.innerText); }), 'كارت الفندق: المبيعات / التكلفة / الربح-الخسارة + شارة');
  ck(S.ucards === S.up && S.up > 0 && S.cancelled === 0, 'الحجوزات القريبة: ' + S.ucards + ' كارت والملغي مش ظاهر');
  ck(S.first && /النهارده/.test(S.firstTxt) && S.hj, 'أول حجز قريب عليه «النهارده» والهجري');
  ck(S.lcards === S.low && S.low > 0 && await p.evaluate(() => /التوافر ←/.test(document.querySelector('[data-nmdlow]').innerText) && /%/.test(document.querySelector('[data-nmdlow] .dd').innerText)), 'فترات الفراغ: ' + S.lcards + ' كارت بنسبة الإشغال و«التوافر ←»');
  ck(S.past >= 1 && await p.evaluate(() => _nmDshLows_().every(l => _nmIso_(l.endDate) >= _nmToday_())), 'فترات الفراغ اللي خلصت مش ظاهرة (' + S.past + ' فترة قديمة)');
  ck(S.mx === S.mxn, 'مبيعات جهات التحصيل: سطر لكل جهة + الإجمالي (' + S.mx + ')');
  ck(S.kr === S.krn, 'الإلغاء والأوفر حسب الفندق (' + S.kr + ')');
  await p.click('[data-nmdkt="byCollectionAccount"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_main .nmd-kr:not(.h)').length === NM.dsh.data.kpis.byCollectionAccount.length && /جهة التحصيل/.test(document.querySelector('.nmd-kr.h').innerText)), 'تبديل: حسب جهة التحصيل');
  await p.click('[data-nmdkt="byUser"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_main .nmd-kr:not(.h)').length === NM.dsh.data.kpis.byUser.length), 'تبديل: حسب المستخدم');
  if (SHOT) { await p.evaluate(() => { NM.dsh.kt = 'byHotel'; nmRenderMain(); document.getElementById('nm_main').scrollTop = 0; }); await T.wait(200); await p.screenshot({ path: SHOT + '/D_main.png', fullPage: false }); }
  // 🔄
  await p.click('.nm-top [data-nmdr]'); await T.wait(2000);
  ck(T.calls.filter(c => c.fn === 'getDashboardData').length === c0 + 1, '🔄 بيجيب البيانات من الخادم تاني');
  // لمسة حجز قريب ← تفاصيل الحجز
  await p.click('[data-nmdbk="B9001"]'); await T.wait(500);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && /B9001/.test(s.innerText) && /عميل اللوحة/.test(s.innerText); }), 'لمسة الحجز القريب بتفتح تفاصيل الحجز (نفس nmDetail)');
  if (SHOT) await p.screenshot({ path: SHOT + '/D_bk.png' });
  await p.evaluate(() => nmCloseSheet()); await T.wait(300);
  // لمسة فترة فراغ ← التوافر
  const L0 = await p.evaluate(() => _nmDshLows_()[0]);
  await p.click('[data-nmdlow="0"]'); await T.wait(400);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && /فترة فراغ/.test(s.innerText) && !!s.querySelector('[data-nmdav="0"]') && /هـ/.test(s.innerText); }), 'لمسة فترة الفراغ: ملخص بالهجري + «افتح في التوافر»');
  if (SHOT) await p.screenshot({ path: SHOT + '/D_low.png' });
  await p.click('[data-nmdav="0"]'); await T.wait(1500);
  const AV = await p.evaluate(() => ({ scr: NM.scr, from: NM.av.from, n: NM.av.n, h: NM.av.hotel, sheet: document.getElementById('nm_sheet').classList.contains('on'), chip: (document.querySelector('[data-nmavh][aria-pressed="true"]') || {}).textContent, nav: (document.querySelector('[data-nmbn="V"]') || {}).getAttribute && document.querySelector('[data-nmbn="V"]').getAttribute('aria-current') }));
  const td = iso(D(0)), lf0 = _isoOf(L0.startDate), lf = lf0 < td ? td : lf0, le = _isoOf(L0.endDate), ln = Math.round((Date.parse(le) - Date.parse(lf)) / 864e5) + 1;
  if (process.env.NMD_DBG) console.log(JSON.stringify(AV), JSON.stringify(L0));
  ck(AV.scr === 'V' && AV.from === lf && AV.h === L0.hotelName && AV.n === Math.min(62, ln) && !AV.sheet && AV.chip === L0.hotelName && AV.nav === 'page', '«افتح في التوافر»: التوافر على ' + AV.h + ' من ' + AV.from + ' لمدة ' + AV.n + ' ليلة');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (أدمن)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();

  // dv: لوحة + حجوزات + توافر، من غير الجانب المالي
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('dv'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('D')); await T.wait(2500);
  const V = await p.evaluate(() => { const m = document.getElementById('nm_main'); return { hb: m.querySelectorAll('.nmd-hb').length, mx: m.querySelectorAll('.nmd-mx').length, up: m.querySelectorAll('[data-nmdbk]').length, low: m.querySelectorAll('[data-nmdlow]').length, fin: NM.dsh.data.canViewFinance, sm: NM.dsh.data.salesMatrix, txt: m.innerText }; });
  ck(!V.fin && V.sm === null && V.hb === 0 && V.mx === 0 && !/ر\.س|المبيعات/.test(V.txt), 'من غير «الجانب المالي»: لا أداء فنادق ولا مبيعات جهات (والخادم بيرجع null)');
  ck(V.up > 0 && V.low > 0, 'الحجوزات القريبة وفترات الفراغ ظاهرين');
  if (SHOT) { await p.screenshot({ path: SHOT + '/D_nofin.png' }); }
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (dv)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();

  // dn: لوحة بس (من غير حجوزات ولا توافر)
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('dn'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('M')); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="D"]')), 'dn: لوحة المعلومات في «المزيد»');
  await p.click('[data-nmgoscr="D"]'); await T.wait(2500);
  const N = await p.evaluate(() => ({ calls: 0, kp1: document.querySelectorAll('.nm-kpis .nm-kp b')[1].textContent, go: /التوافر ←/.test(document.getElementById('nm_main').innerText) }));
  ck(T.calls.filter(c => c.fn === 'getBookingsAll').length === 0 && !N.go, 'dn: ما بيطلبش الحجوزات، ومفيش «التوافر ←»');
  await p.click('[data-nmdbk="B9001"]'); await T.wait(400);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && /B9001/.test(s.innerText) && /جهة التحصيل/.test(s.innerText) && !s.querySelector('[data-nmedit],[data-nmconf]'); }), 'dn: لمسة الحجز بتفتح ملخص من غير أوامر');
  await p.evaluate(() => nmCloseSheet()); await T.wait(300);
  await p.click('[data-nmdlow="0"]'); await T.wait(400);
  ck(await p.evaluate(() => !document.querySelector('#nm_sheet [data-nmdav]')), 'dn: فترة الفراغ من غير «افتح في التوافر»');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (dn)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();

  // view: فندق مسموح واحد · res: مالوش لوحة
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('D')); await T.wait(2500);
  ck(await p.evaluate(() => { const d = NM.dsh.data; return d.upcomingBookings.length > 0 && d.upcomingBookings.every(b => b.hotelName === 'فندق النور') && d.lowOccPeriods.every(l => l.hotelName === 'فندق النور') && !/فندق الصفا/.test(document.getElementById('nm_main').innerText); }), 'view: الفندق المسموح بس في كل اللوحة');
  await T.close();
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('M')); await T.wait(300);
  ck(await p.evaluate(() => !document.querySelector('[data-nmgoscr="D"]') && !_nmCan_('D')), 'res (من غير صلاحية اللوحة): مش ظاهرة');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (res)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
