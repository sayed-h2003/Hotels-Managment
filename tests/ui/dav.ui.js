// V4.16 — شاشة التوافر للكمبيوتر بالتصميم الجديد: خريطة الفنادق، أشرطة الحجوزات ولوحة الحجز، لوحة اليوم، سحب فترة للحجز،
// الأوفر بالأحمر وأسبابه، الفراغات، الطباعة A4 بالعرض، الصلاحيات (الفنادق المسموحة/المالية/بيانات الحجز)، والرجوع للشكل القديم
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('dav.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const A = await start({ browser, env: E, ui: 'dav', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Availability_Screen')); await A.wait(3000);
  const s0 = await p.evaluate(() => ({ on: document.getElementById('Availability_Screen').classList.contains('dav-on'), oldHidden: !document.getElementById('availGridContainer').offsetParent,
    hotels: [...document.querySelectorAll('#dav_heat .dav-lb')].map(b => b.dataset.davh), cells: document.querySelectorAll('#dav_heat .dav-cell').length,
    bars: document.querySelectorAll('.dav-bar').length, rows: DAV.hd && DAV.hd.rows.length, today: document.querySelector('#dav_heat .dav-hd.t b').innerText, hij: document.querySelector('#dav_heat .dav-hd.t small').innerText }));
  ck(s0.on && s0.oldHidden, 'الشكل الجديد هو الأساسي على الكمبيوتر، والقديم مستخبي');
  ck(s0.hotels.length === 2 && s0.cells === 2 * 14, 'الخريطة: كل فندق × 14 ليلة (' + s0.hotels.join('، ') + ')');
  ck(s0.bars > 0 && s0.bars === s0.rows, 'شريط لكل حجز في الفترة من غير تكرار (' + s0.bars + ')');
  ck(/^\d+\/\d+$/.test(s0.today) && /\d/.test(s0.hij) && !/[٠-٩]/.test(s0.today + s0.hij), 'عمود النهارده متميز وفيه الهجري بأرقام لاتيني');
  // أرقام الخريطة = الخادم
  const okNum = await p.evaluate(() => { const h = DAV.heat.hotels[0]; return [...document.querySelectorAll('#dav_heat .dav-cell[data-davc^="' + h.hotel + '|"]')].every((c, i) => c.innerText.replace('−', '-') === String(h.avail[i]) || (c.innerText === '—' && h.avail[i] === 0)); });
  ck(okNum, 'أرقام الخريطة مطابقة للخادم (الفاضي كل ليلة)');
  // ١) الضغط على الشريط ← لوحة الحجز بالأزرار
  const bid = await p.evaluate(() => document.querySelector('.dav-bar').dataset.davb);
  await p.click('.dav-bar'); await A.wait(300);
  const pn = await p.evaluate(() => ({ open: document.getElementById('dav_panel').classList.contains('open'), t: document.getElementById('dav_panel').innerText, acts: [...document.querySelectorAll('#dav_panel [data-dava]')].map(b => b.dataset.dava) }));
  ck(pn.open && pn.t.indexOf(bid) > -1 && /قيمة الحجز/.test(pn.t) && /الدخول/.test(pn.t), 'الضغط على شريط الحجز بيفتح لوحة الحجز (' + bid + ')');
  ck(['e', 'c', 'r', 's'].every(a => pn.acts.indexOf(a) > -1), 'في اللوحة: تعديل، تأكيد PDF، تسكين، واتساب');
  await p.click('#dav_panel [data-dava="e"]'); await A.wait(1500);
  ck(await p.evaluate(id => document.getElementById('Booking_Modal').classList.contains('open') && document.getElementById('bk_edit_id').value === id, bid), '«تعديل» بيفتح نافذة الحجز نفسها');
  await p.evaluate(() => document.getElementById('Booking_Modal').classList.remove('open'));
  await p.keyboard.press('Escape'); await A.wait(200);
  ck(await p.evaluate(() => !DAV.bar && !document.getElementById('dav_panel').classList.contains('open')), 'Esc بيقفل اللوحة');
  // لوحة اليوم
  await p.click('#dav_heat [data-davc="فندق الصفا|1"]'); await A.wait(300);
  const dp = await p.evaluate(() => ({ day: DAV.day, h: DAV.hotel, t: document.getElementById('dav_panel').innerText }));
  ck(dp.day === 1 && dp.h === 'فندق الصفا' && /وصول/.test(dp.t) && /مغادرة/.test(dp.t) && /نازلين/.test(dp.t) && /فندق النور/.test(dp.t), 'الضغط على يوم بيفتح لوحة اليوم (وصول/مغادرة/نازلين + الفاضي في كل فندق)');
  await p.click('[data-davx="pclose"]'); await A.wait(150);
  // سحب فترة ← احجز الفترة دي بالفندق والتواريخ
  await p.hover('#dav_heat [data-davc="فندق النور|3"]'); await p.mouse.down(); await p.hover('#dav_heat [data-davc="فندق النور|6"]'); await p.mouse.up(); await A.wait(300);
  const rb = await p.evaluate(() => ({ open: document.getElementById('dav_rbar').classList.contains('open'), t: document.getElementById('dav_rbar').innerText, rng: document.querySelectorAll('#dav_heat .dav-cell.rng').length }));
  ck(rb.open && rb.rng === 4 && /4 ليلة/.test(rb.t) && /أقل فاضي/.test(rb.t), 'سحب فترة بيعلّمها ويظهر «احجز الفترة دي» بأقل فاضي');
  const exp = await p.evaluate(() => [_nmAdd_(DAV.from, 3), _nmAdd_(DAV.from, 7)]);
  await p.click('[data-davx="radd"]'); await A.wait(2500);
  const bm = await p.evaluate(() => ({ open: document.getElementById('Booking_Modal').classList.contains('open'), ci: document.getElementById('bk_checkin').value, co: document.getElementById('bk_checkout').value, c: (document.getElementById('bk_contract_id').selectedOptions[0] || {}).textContent || '' }));
  ck(bm.open && bm.ci === exp[0] && bm.co === exp[1] && bm.c.indexOf('فندق النور') === 0, 'الحجز بيفتح بالفندق والتواريخ جاهزين (' + bm.ci + ' ← ' + bm.co + ')');
  await p.evaluate(() => document.getElementById('Booking_Modal').classList.remove('open'));
  // ٣) أوفر: نعمل حجز أكبر من السعة في الصفا ← خلية حمرا + لوحة بأسبابه
  await p.evaluate(() => { DAV.cache = {}; });
  const ov = E.fresh(); const T = JSON.parse(JSON.stringify(ov.loginUser('admin', 'x', {}))).token;
  const ciIso = await p.evaluate(() => _nmAdd_(DAV.from, 10)), coIso = await p.evaluate(() => _nmAdd_(DAV.from, 12));
  const sv = JSON.parse(JSON.stringify(E.fresh().api(T, 'saveBooking', { contractId: 'K2', clientName: 'عميل أوفر', collectionAccountId: 'COL-1', status: 'مؤكد', roomCount: '15', checkIn: ciIso, checkOut: coIso, salePrice: '90', notes: '', paymentDate: '', forceOverCapacity: true }, 'admin')));
  await p.click('[data-davx="refresh"]'); await A.wait(3000);
  const red = await p.evaluate(() => ({ c3: [...document.querySelectorAll('#dav_heat .dav-cell.c3')].map(c => c.dataset.davc), ovBar: !!document.querySelector('.dav-bar.ov') }));
  ck(red.c3.length > 0 && red.c3.every(k => k.indexOf('فندق الصفا|') === 0), 'الليالي الأوفر حمرا في الخريطة (' + red.c3.join('، ') + ') ' + (sv && sv.message || ''));
  await p.click('#dav_heat .dav-cell.c3'); await A.wait(1500);
  const op = await p.evaluate(() => ({ t: document.getElementById('dav_panel').innerText, li: [...document.querySelectorAll('#dav_panel .dav-pl [data-davb]')].map(b => b.innerText) }));
  ck(/أوفر \d+ غرفة/.test(op.t) && op.li.some(x => /عميل أوفر/.test(x)), 'الضغط على الليلة الحمرا بيظهر الحجوزات المسببة للأوفر ' + op.li.join(' ; ') + ' || ' + op.t.slice(0, 300));
  await p.click('[data-davx="pclose"]');
  // الفراغات
  await p.click('[data-davv="gaps"]'); await A.wait(300);
  ck(await p.evaluate(() => document.querySelectorAll('.dav-gt tbody tr').length > 0 && !document.getElementById('dav_gantt')), 'عرض «الفراغات» بيطلع جدول الفترات الفاضية');
  await p.click('[data-davv="chart"]'); await A.wait(300);
  // المالي + الفترات
  await p.check('#dav_fin'); await A.wait(300);
  ck(await p.evaluate(() => /المبيعات/.test(document.getElementById('dav_gantt').innerText) && /الربح/.test(document.getElementById('dav_gantt').innerText)), 'البيانات المالية بتظهر بالاختيار');
  await p.click('[data-davn="7"]'); await A.wait(2500);
  ck(await p.evaluate(() => document.querySelectorAll('#dav_heat .dav-cell').length === 2 * 7), '7 ليالي بتغيّر الخريطة');
  const f0 = await p.evaluate(() => DAV.from); await p.click('[data-davx="next"]'); await A.wait(2500);
  ck(await p.evaluate(f => DAV.from === _nmAdd_(f, 7), f0), '‹ بيروح للفترة اللي بعدها');
  await p.click('[data-davx="today"]'); await A.wait(2500);
  // ٢) الطباعة A4 بالعرض بنفس الألوان
  await p.evaluate(() => { window._pd = null; window._openReportPrintAndShare = function(h) { window._pd = h; }; });
  await p.click('[data-davx="print"]'); await A.wait(300);
  const pd = await p.evaluate(() => window._pd || '');
  ck(/size:A4 landscape/.test(pd) && /print-color-adjust:exact/.test(pd) && /#dcfce7/.test(pd) && /فندق النور/.test(pd) && /فندق الصفا/.test(pd), 'الطباعة A4 بالعرض بنفس ألوان الخريطة وكل الفنادق');
  ck(/#1a3d2b|#f5d48a|#c7d2fe/.test(pd), 'الطباعة فيها حجوزات الفندق المختار بألوان الحالات');
  // الرجوع للقديم والعكس
  await p.click('[data-davx="old"]'); await A.wait(1500);
  const od = await p.evaluate(() => ({ on: document.getElementById('Availability_Screen').classList.contains('dav-on'), ls: localStorage.getItem('ha_dav_ui'), back: getComputedStyle(document.getElementById('dav_back_new')).display !== 'none', grid: !!document.getElementById('availGridContainer').offsetParent }));
  ck(!od.on && od.ls === 'old' && od.back && od.grid, '«الشكل القديم» بيرجّع الشاشة القديمة وبيحفظ الاختيار');
  await p.click('#dav_back_new'); await A.wait(1500);
  ck(await p.evaluate(() => document.getElementById('Availability_Screen').classList.contains('dav-on')), '«✨ الشكل الجديد» بيرجّع الجديد');
  // صلاحيات: مستخدم متابعة مسموحله فندق النور بس، من غير مالية ولا إضافة
  E.sheets.Permissions_Master.push(['view', 'availability', true, false, false, false]);
  const B2 = await start({ browser, env: E, ui: 'dav', viewport: { width: 1440, height: 900 } }), q = B2.page;
  await B2.login('view'); await B2.wait(2500); await q.evaluate(() => switchScreen('Availability_Screen')); await B2.wait(3000);
  const pr = await q.evaluate(() => ({ on: DAV.on, hotels: [...document.querySelectorAll('#dav_heat .dav-lb')].map(b => b.dataset.davh), add: getComputedStyle(document.getElementById('dav_add')).display !== 'none', fin: !!document.getElementById('dav_fin'),
    bars: document.querySelectorAll('.dav-bar').length, hid: !!document.querySelector('.dav-hidden') }));
  ck(pr.on && pr.hotels.length === 1 && pr.hotels[0] === 'فندق النور', 'كل مستخدم بيشوف فنادقه بس (' + pr.hotels.join('، ') + ')');
  ck(!pr.add && !pr.fin, 'من غير صلاحية: مفيش «حجز جديد» ولا البيانات المالية');
  ck(pr.bars === 0 && pr.hid, 'من غير صلاحية بيانات الحجز: الأشرطة مستخبية والأرقام بس');
  const pd2 = await q.evaluate(() => { let h = ''; window._openReportPrintAndShare = function(x) { h = x; }; _davPrint_(); return h; });
  ck(pd2.indexOf('فندق الصفا') < 0 && pd2.indexOf('عميل') < 0, 'الطباعة كمان بالفنادق والبيانات المسموحة بس');
  // الموبايل مش متأثر
  const M = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), m = M.page;
  await M.login('admin'); await M.wait(2500); await m.evaluate(() => switchScreen('Availability_Screen')); await M.wait(1500);
  ck(await m.evaluate(() => !document.getElementById('Availability_Screen').classList.contains('dav-on')), 'الموبايل ما اتأثرش');
  ck(A.errors.length + B2.errors.length + M.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B2.errors, M.errors).slice(0, 2).join(' | '));
  await A.close(); await B2.close(); await M.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
