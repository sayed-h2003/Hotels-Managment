// V4.15 — شاشة الحجوزات للكمبيوتر بالتصميم الجديد: الأرقام كفلاتر، البحث، التجميع، لوحة التفاصيل بالأسهم، الفلاتر والكبسولات،
// الترتيب، تحديد أكتر من حجز، الفلاتر المحفوظة، الصلاحيات، الرجوع للشكل القديم، والتحديث بعد الحفظ
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('dbk.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const A = await start({ browser, env: E, ui: 'dbk', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Bookings_Screen')); await A.wait(2500);
  const s0 = await p.evaluate(() => ({ on: document.getElementById('Bookings_Screen').classList.contains('dbk-on'), oldHidden: getComputedStyle(document.getElementById('bookingsTable')).display === 'none' || !document.getElementById('bookingsTable').offsetParent,
    rows: document.querySelectorAll('#dbk_body tr.dbk-r').length, groups: [...document.querySelectorAll('#dbk_body tr.dbk-g')].map(t => t.innerText.split(' · ')[0]), kpi: [...document.querySelectorAll('.dbk-kpi b')].map(b => +b.innerText), live: _bkAll.filter(b => !_bkIsCancelled_(b)).length }));
  ck(s0.on && s0.oldHidden, 'الشكل الجديد هو الأساسي على الكمبيوتر، والقديم مستخبي');
  ck(s0.rows > 0 && s0.groups[0] === 'وصول اليوم', 'التجميع حسب اليوم بيبدأ بوصول اليوم (' + s0.groups.join('، ') + ')');
  const kin = await p.evaluate(() => _bkAll.filter(b => !_bkIsCancelled_(b) && Number(b.roomCount) > 0 && b.checkInIso === _bkTodayIso()).length);
  ck(s0.kpi[0] === kin, 'رقم «وصول اليوم» صح (' + s0.kpi[0] + ')');
  await p.click('[data-dbkk="in"]'); await A.wait(200);
  const s1 = await p.evaluate(() => ({ n: document.querySelectorAll('#dbk_body tr.dbk-r').length, pill: document.getElementById('dbk_pills').innerText }));
  ck(s1.n === kin && /وصول اليوم/.test(s1.pill), 'الضغط على الرقم بيفلتر وبيظهر كبسولة');
  await p.click('[data-dbkrm="k"]'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dbk_body tr.dbk-r').length) === s0.rows, 'شيل الكبسولة بيرجّع الكل');
  // البحث
  const id0 = await p.evaluate(() => _bkAll[3].bookingId);
  await p.fill('#dbk_q', id0); await A.wait(200);
  ck(await p.evaluate(id => [...document.querySelectorAll('#dbk_body tr.dbk-r')].every(r => r.dataset.dbkid === id) && document.querySelectorAll('#dbk_body tr.dbk-r').length === 1, id0), 'البحث برقم الحجز');
  await p.fill('#dbk_q', ''); await A.wait(200);
  // لوحة التفاصيل + الأسهم + Esc
  await p.click('#dbk_body tr.dbk-r'); await A.wait(200);
  const pn = await p.evaluate(() => ({ open: document.querySelector('.dbk-wrap').classList.contains('po'), fw: document.getElementById('dbk_panel').classList.contains('fwin') && getComputedStyle(document.getElementById('dbk_panel')).position === 'fixed' && !!document.getElementById('dbk_panel').offsetWidth, sel: DBK.sel, txt: document.getElementById('dbk_panel').innerText, first: document.querySelector('#dbk_body tr.dbk-r').dataset.dbkid }));
  ck(pn.open && pn.fw && pn.sel === pn.first && /قيمة الحجز/.test(pn.txt) && /سُجّل بواسطة/.test(pn.txt) && /تعديل/.test(pn.txt), 'الضغط على الحجز بيفتح لوحة التفاصيل (نافذة عائمة)');
  await p.keyboard.press('ArrowDown'); await A.wait(150);
  const sec = await p.evaluate(() => document.querySelectorAll('#dbk_body tr.dbk-r')[1].dataset.dbkid);
  ck(await p.evaluate(() => DBK.sel) === sec, 'السهم لتحت بينقل للحجز اللي بعده');
  await p.keyboard.press('Escape'); await A.wait(150);
  ck(await p.evaluate(() => !DBK.sel && !document.querySelector('.dbk-wrap').classList.contains('po')), 'Esc بيقفل اللوحة');
  // درج الفلاتر: الفندق
  await p.click('[data-dbkx="flt"]'); await A.wait(300);
  ck(await p.evaluate(() => document.getElementById('dbk_drawer').classList.contains('open')), 'درج الفلاتر بيفتح');
  await p.selectOption('#dbk_fh', 'فندق الصفا'); await A.wait(200);
  await p.click('#dbk_drawer [data-dbkx="fclose"] >> nth=-1'); await A.wait(300);
  const sh = await p.evaluate(() => ({ all: [...document.querySelectorAll('#dbk_body tr.dbk-r td:nth-child(4)')].every(td => /فندق الصفا/.test(td.innerText)), pill: document.getElementById('dbk_pills').innerText, fn: document.getElementById('dbk_fn').innerText }));
  ck(sh.all && /فندق الصفا/.test(sh.pill) && sh.fn === '(1)', 'فلتر الفندق + الكبسولة + العدد على الزرار');
  // الحالة من الدرج
  await p.click('[data-dbkx="flt"]'); await A.wait(300);
  await p.click('#dbk_fs [data-dbkst="انتظار"]'); await A.wait(200);
  ck(await p.evaluate(() => [...document.querySelectorAll('#dbk_body .dbk-st')].every(s => s.innerText !== 'انتظار')), 'شيل حالة «انتظار» من الفلتر');
  await p.click('#dbk_drawer [data-dbkx="fclr"]'); await A.wait(200); await p.keyboard.press('Escape'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dbk_body tr.dbk-r').length) === s0.rows, '«مسح الكل» بيرجّع كل الحجوزات');
  // الترتيب من رأس العمود بدون تجميع
  await p.click('#dbk_grp'); await A.wait(200);
  await p.click('th[data-dbks="val"]'); await A.wait(200);
  const vals = await p.evaluate(() => [...document.querySelectorAll('#dbk_body .dbk-money')].map(m => +m.innerText.replace(/,/g, '')).filter(v => !isNaN(v)));
  ck(vals.length > 2 && vals.every((v, i) => !i || vals[i - 1] >= v) && await p.evaluate(() => !document.querySelector('#dbk_body tr.dbk-g')), 'الترتيب بالقيمة من رأس العمود (من غير تجميع)');
  await p.click('#dbk_grp'); await p.click('th[data-dbks="ci"]'); await A.wait(200);
  // تحديد أكتر من حجز + طباعة/Excel للمحدد
  await p.click('#dbk_body tr.dbk-r:nth-child(2) input[data-dbkchk]'); await p.click('#dbk_body tr.dbk-r:nth-child(3) input[data-dbkchk]'); await A.wait(150);
  const nChk = await p.evaluate(() => Object.keys(DBK.chk).length);
  ck(nChk === 2 && await p.evaluate(() => /2 حجز محدد/.test(document.getElementById('dbk_bulk').innerText)), 'تحديد حجزين بيظهر شريط المحدد');
  await p.evaluate(() => { window.__pl = null; window.printFilteredBookings = () => { window.__pl = _lastFilteredBookings.map(b => b.bookingId); }; window.exportBookingsToExcel = () => { window.__xl = _lastFilteredBookings.length; }; });
  await p.click('[data-dbkx="bprint"]'); await p.click('[data-dbkx="bxls"]'); await A.wait(100);
  ck(await p.evaluate(() => window.__pl && window.__pl.length === 2 && window.__xl === 2 && window.__pl.every(id => DBK.chk[id])), 'طباعة وExcel للمحدد بس');
  await p.click('[data-dbkx="print"]'); await A.wait(100);
  ck(await p.evaluate(() => window.__pl.length === _dbkList_().length && _dbkList_().length > 0), 'الطباعة العادية بكل الحجوزات المفلترة');
  await p.click('input[data-dbkall]'); await A.wait(150);
  const per = await p.evaluate(() => Math.min(_pgSize_('bookings'), document.querySelectorAll('#dbk_body tr.dbk-r').length));
  ck(await p.evaluate(() => Object.keys(DBK.chk).length) >= per, 'تحديد الصفحة كلها');
  await p.click('[data-dbkx="bclr"]'); await A.wait(150);
  // الفلاتر المحفوظة
  await p.click('[data-dbkk="stay"]'); await A.wait(150);
  await p.click('[data-dbkx="save"]'); await A.wait(200);
  await p.fill('#promptDialogInput', 'النزلاء'); await p.click('#promptDialogOk'); await A.wait(800);
  ck(await p.evaluate(() => /النزلاء/.test(document.getElementById('dbk_saved').innerText)) && E.sheets.User_Preferences.some(r => r[0] === 'admin' && r[1] === 'dbk_saved_filters' && /النزلاء/.test(r[2])), 'حفظ الفلتر (بيتحفظ للمستخدم على الخادم)');
  await p.click('[data-dbkrm="k"]'); await A.wait(150);
  await p.click('[data-dbksv="0"]'); await A.wait(200);
  ck(await p.evaluate(() => DBK.k === 'stay'), 'الضغط على الفلتر المحفوظ بيطبّقه');
  await p.click('[data-dbksvd="0"]'); await A.wait(300);
  await p.evaluate(() => { const b = document.getElementById('confirmYesBtn') || [...document.querySelectorAll('.modal-overlay.open button')].find(x => /نعم|تأكيد|موافق/.test(x.innerText)); if (b) b.click(); }); await A.wait(800);
  ck(await p.evaluate(() => !(DBK.saved || []).length && document.getElementById('dbk_saved').style.display === 'none'), 'مسح الفلتر المحفوظ');
  await p.click('[data-dbkrm="k"]'); await A.wait(150);
  // التحديث بعد الحفظ (نفس مسار الحفظ/التحديث اللحظي)
  const tgt = await p.evaluate(() => { const id = document.querySelectorAll('#dbk_body tr.dbk-r')[2].dataset.dbkid; const b = Object.assign({}, _bkAll.find(x => String(x.bookingId) === id)); b.clientName = 'عميل اتعدّل'; _bkAfterSave_({ row: b }); return b.bookingId; }); await A.wait(300);
  ck(await p.evaluate(id => /عميل اتعدّل/.test(document.querySelector('#dbk_body tr[data-dbkid="' + id + '"]').innerText), tgt), 'تعديل حجز بيظهر في الجدول على طول');
  // إجراءات الصف
  await p.evaluate(() => { window.__ed = null; window.openBookingModal = id => { window.__ed = id; }; });
  await p.hover('#dbk_body tr.dbk-r'); await p.click('#dbk_body tr.dbk-r [data-dbka="e"]'); await A.wait(100);
  ck(await p.evaluate(() => window.__ed === document.querySelector('#dbk_body tr.dbk-r').dataset.dbkid && !DBK.sel), 'زرار التعديل في الصف بيفتح الحجز (من غير ما يفتح اللوحة)');
  // الرجوع للقديم والعكس، والاختيار بيفضل بعد إعادة التحميل
  await p.click('[data-dbkx="old"]'); await A.wait(400);
  const o1 = await p.evaluate(() => ({ on: document.getElementById('Bookings_Screen').classList.contains('dbk-on'), tbl: !!document.getElementById('bookingsTable').offsetParent, back: document.getElementById('dbk_back_new').style.display !== 'none', ls: localStorage.getItem('ha_dbk_ui') }));
  ck(!o1.on && o1.tbl && o1.back && o1.ls === 'old', '«الشكل القديم» بيرجّع الجدول القديم وبيظهر زرار «الشكل الجديد»');
  await p.click('#dbk_back_new'); await A.wait(400);
  ck(await p.evaluate(() => document.getElementById('Bookings_Screen').classList.contains('dbk-on')), '«✨ الشكل الجديد» بيرجّع الجديد');
  // صلاحيات: موظف حجوزات من غير مالية ولا حذف
  const B2 = await start({ browser, env: E, ui: 'dbk', viewport: { width: 1440, height: 900 } }), q = B2.page;
  await B2.login('res'); await B2.wait(2500); await q.evaluate(() => switchScreen('Bookings_Screen')); await B2.wait(2500);
  const pr = await q.evaluate(() => ({ on: DBK.on, th: [...document.querySelectorAll('#dbk_head th')].map(t => t.innerText), del: !!document.querySelector('#dbk_body [data-dbka="d"]'), edit: !!document.querySelector('#dbk_body [data-dbka="e"]'), foot: document.getElementById('dbk_foot').innerText }));
  ck(pr.on && !pr.th.some(t => /القيمة/.test(t)) && !/القيمة/.test(pr.foot), 'من غير صلاحية المالية: مفيش عمود ولا إجمالي قيمة');
  ck(!pr.del && pr.edit, 'زرار الحذف بيظهر بصلاحيته بس');
  // الموبايل مش متأثر
  const M = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), m = M.page;
  await M.login('admin'); await M.wait(2500); await m.evaluate(() => switchScreen('Bookings_Screen')); await M.wait(1500);
  ck(await m.evaluate(() => !document.getElementById('Bookings_Screen').classList.contains('dbk-on')), 'الموبايل ما اتأثرش');
  ck(A.errors.length + B2.errors.length + M.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B2.errors, M.errors).slice(0, 2).join(' | '));
  await A.close(); await B2.close(); await M.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
