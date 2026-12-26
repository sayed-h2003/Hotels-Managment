// V4.06 — قائمة الانتظار في التصميم الجديد: القائمة والمتاح ليلة بليلة، التحويل، «احجز المتاح بس»، التعديل، الإلغاء، «＋ طلب انتظار»، والصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { D } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('nmw.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const seedMore = E => {
  const now = new Date(), W = E.sheets.Waitlist_Master;
  W.push(['W0001', 'K1', 'عميل انتظار كامل', 'COL-1', D(40), D(45), 5, 150, '', 'نشط', 'admin', now, false, '']);
  W.push(['W0002', 'K1', 'عميل انتظار عدد', 'COL-1', D(40), D(45), 25, 140, '', 'نشط', 'admin', now, false, '']);
  W.push(['W0003', 'K2', 'عميل انتظار فترة', 'COL-2', D(57), D(63), 5, 0, 'ملاحظة', 'نشط', 'admin', now, false, '']);
  W.push(['W0004', 'K2', 'عميل انتظار مفيش', 'COL-2', D(70), D(72), 2, 99, '', 'نشط', 'admin', now, false, '']);
  W.push(['W0005', 'K1', 'عميل اتحوّل', 'COL-1', D(10), D(12), 1, 0, '', 'تم التحويل', 'admin', now, false, '']);
  E.sheets.Permissions_Master.push(['wv', 'waitlist', true, false, true, false], ['wv', 'bookings', true, false, false, false]);
  const u = E.sheets.Users_Master.find(x => x[0] === 'res').slice(); u[0] = 'wv'; E.sheets.Users_Master.push(u);
};
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="W"]') && !/data-nmold="Waitlist_Screen"/.test(document.getElementById('nm_main').innerHTML)), '«المزيد»: قائمة الانتظار بالتصميم الجديد');
  await p.click('[data-nmgoscr="W"]'); await T.wait(2000);
  const L = await p.evaluate(() => ({ cards: document.querySelectorAll('#nm_wl > .nm-bk').length, kp: document.querySelector('.nm-kpis').innerText, fab: !!document.querySelector('[data-nmwnew]'), chk: !!document.querySelector('[data-nmwchk]'), back: !!document.querySelector('[data-nmback]'),
    cls: NM.w.list.filter(_nmWOpen_).map(w => w.waitlistId + ':' + _nmWCls_(w)).sort().join(',') }));
  ck(L.cards === 4 && L.fab && L.chk && L.back, 'القائمة: 4 طلبات مستنية + «＋ طلب انتظار» + ⚡ + رجوع');
  ck(L.cls === 'W0001:متاح كاملة,W0002:متاح جزء من العدد,W0003:متاح جزء من الفترة,W0004:نشط', 'الحالة محسوبة من المتاح دلوقتي (' + L.cls + ')');
  ck(/4\s*طلب بالانتظار/.test(L.kp) && /3\s*تتوفر لها إمكانية/.test(L.kp) && /37/.test(L.kp), 'فوق: 4 طلب بالانتظار · 3 تتوفر لها إمكانية · 37 غرفة');
  ck(await p.evaluate(() => { const c = document.querySelector('#nm_wl > .nm-bk[data-nmwd="W0001"]'), f = document.querySelector('#nm_wl > .nm-bk'); return _nmWAv_(_nmWFind_(f.dataset.nmwd)) && c.querySelectorAll('.nm-wbar i.ok').length === 5 && !!c.querySelector('[data-nmwconv="W0001"]') && /هـ/.test(c.querySelector('.nm-hjl').textContent); }), 'الكارت: الأول اللي فيه إمكانية، شريط 5 ليالي، الهجري، و«حوّل لحجز»');
  ck(await p.evaluate(() => !!document.querySelector('[data-nmwpart="W0002"]') && !!document.querySelector('[data-nmwpart="W0003"]') && !document.querySelector('[data-nmwpart="W0004"],[data-nmwconv="W0004"]')), '«احجز المتاح بس» على الجزئي بس');
  await p.click('[data-nmwf="closed"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_wl > .nm-bk').length === 1 && !document.querySelector('#nm_wl [data-nmwconv]')), 'اتحولت/اتلغت: من غير أزرار');
  await p.click('[data-nmwf="open"]'); await p.fill('#nm_wq', 'فترة'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_wl > .nm-bk').length === 1), 'البحث');
  await p.fill('#nm_wq', ''); await p.click('[data-nmwh="فندق الصفا"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_wl > .nm-bk').length === 2), 'فلتر الفندق');
  await p.click('[data-nmwh=""]'); await T.wait(200);
  // التفاصيل + الجزء من الفترة
  await p.click('#nm_wl .nm-bk[data-nmwd="W0003"] .c'); await T.wait(400);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return s.classList.contains('on') && s.querySelectorAll('.nm-wnt span').length === 6 && s.querySelectorAll('.nm-wnt span.ok').length === 3 && /3 ليالي متتالية/.test(s.innerText) && !!s.querySelector('[data-nmwedit]') && !!s.querySelector('[data-nmwcan]'); }), 'التفاصيل: 6 ليالي (3 متاحة) + شرح المتاح + تعديل وإلغاء');
  await p.click('#nm_sheet [data-nmwpart="W0003"]'); await T.wait(1500);
  const f3 = await p.evaluate(() => NMF && { c: NMF.F.contractId, ci: NMF.F.ci, co: NMF.F.co, r: +NMF.F.rooms, st: NMF.step, t: document.querySelector('#nm_sheet h4').textContent, wl: !!NMF.wl });
  ck(f3 && f3.c === 'K2' && f3.ci === iso(D(57)) && f3.co === iso(D(60)) && f3.r === 5 && !f3.wl && /حجز المتاح من طلب #W0003/.test(f3.t), '«احجز المتاح بس» (الفترة): حجز جديد بالـ 3 ليالي المتاحة وبيتراجع قبل الحفظ');
  await p.evaluate(() => nmCloseForm()); await T.wait(200);
  await p.click('[data-nmwpart="W0002"]'); await T.wait(1500);
  const f2 = await p.evaluate(() => NMF && { ci: NMF.F.ci, co: NMF.F.co, r: +NMF.F.rooms, price: NMF.F.price });
  ck(f2 && f2.r === 20 && f2.ci === iso(D(40)) && f2.co === iso(D(45)) && f2.price === '140', '«احجز المتاح بس» (العدد): 20 غرفة لنفس التواريخ وبنفس السعر');
  await p.evaluate(() => nmCloseForm()); await T.wait(200);
  // التحويل
  await p.click('[data-nmwconv="W0001"]'); await T.wait(300); await p.click('#confirmDialogYes'); await T.wait(2500);
  const cv = T.calls.filter(c => c.fn === 'convertWaitlistToBooking').pop();
  ck(cv && !cv.err && cv.args[0] === 'W0001' && await p.evaluate(() => _nmWFind_('W0001').status === 'تم التحويل'), 'حوّل لحجز: نفس convertWaitlistToBooking والطلب بقى «اتحوّل»');
  // التعديل
  await p.click('#nm_wl .nm-bk[data-nmwd="W0004"] .c'); await T.wait(300); await p.click('[data-nmwedit="W0004"]'); await T.wait(300);
  ck(await p.evaluate(() => NMW && document.getElementById('nmw_r').value === '2' && document.getElementById('nmw_p').value === '99' && document.querySelectorAll('#nm_sheet [data-nmdp]').length === 2), 'التعديل: النموذج متعبّي والتواريخ بالتقويم الجديد');
  await p.click('[data-nmwrm="1"]'); await p.fill('#nmw_n', 'تعديل من الموبايل'); await p.click('[data-nmwfsave]'); await T.wait(2500);
  const ed = T.calls.filter(c => c.fn === 'editWaitlistEntry').pop();
  ck(ed && !ed.err && ed.args[0].roomCount === 3 && ed.args[0].salePrice === 99 && ed.args[0].notes === 'تعديل من الموبايل' && await p.evaluate(() => !NMW), 'حفظ التعديل بنفس editWaitlistEntry (3 غرف)');
  ck(await p.evaluate(() => { const w = _nmWFind_('W0004'); return +w.roomCount === 3 && /الغرف: 2 ← 3/.test(w.lastEditSummary); }), 'القائمة اتحدّثت وآخر تعديل ظاهر');
  // الإلغاء
  await p.click('#nm_wl .nm-bk[data-nmwd="W0004"] .c'); await T.wait(300); await p.click('[data-nmwcan="W0004"]'); await T.wait(300); await p.click('#confirmDialogYes'); await T.wait(2500);
  ck(await p.evaluate(() => _nmWFind_('W0004').status === 'ملغى'), 'إلغاء الطلب بتأكيد ⇒ «اتلغى»');
  // ⚡
  await p.click('[data-nmwchk]'); await T.wait(2000);
  ck(T.calls.some(c => c.fn === 'checkWaitlistAvailabilityAndNotify' && !c.err), '⚡ = إعادة فحص الإمكانية الآن');
  // ＋ طلب انتظار: مفيش سعة ⇒ بيتضاف
  await p.click('[data-nmwnew]'); await T.wait(1500);
  await p.evaluate(([a, b]) => { Object.assign(NMF.F, { contractId: 'K1', clientName: 'عميل انتظار جديد', acc: 'COL-1', ci: a, co: b, rooms: 30, price: '120' }); NMF.step = 3; _nmfRender_(); }, [iso(D(41)), iso(D(43))]); await T.wait(300);
  ck(await p.evaluate(() => NMF.wl && /طلب انتظار جديد/.test(document.querySelector('#nm_sheet h4').textContent) && /إضافة إلى الانتظار/.test(document.getElementById('nmf_save').textContent) && !document.querySelector('[data-nmfst]')), '«＋ طلب انتظار»: نفس نموذج الحجز بعنوان وزرار الانتظار ومن غير حالة');
  await p.click('#nmf_save'); await T.wait(2500);
  const ad = T.calls.filter(c => c.fn === 'addToWaitlist').pop();
  ck(ad && !ad.err && ad.args[0].contractId === 'K1' && ad.args[0].roomCount === '30' && !(await p.evaluate(() => !!NMF)) && await p.evaluate(() => NM.w.list.some(w => w.clientName === 'عميل انتظار جديد')), 'مفيش سعة ⇒ اتضاف للانتظار وظهر في القائمة');
  // السعة كفاية ⇒ يعرض الحجز على طول
  await p.click('[data-nmwnew]'); await T.wait(1500);
  await p.evaluate(([a, b]) => { Object.assign(NMF.F, { contractId: 'K1', clientName: 'عميل سعة كفاية', acc: 'COL-1', ci: a, co: b, rooms: 2, price: '120' }); NMF.step = 3; _nmfRender_(); }, [iso(D(41)), iso(D(43))]); await T.wait(300);
  await p.click('#nmf_save'); await T.wait(400);
  ck(await p.evaluate(() => { const r = document.getElementById('nm_reason'); return !!r && /السعة كافية/.test(r.innerText) && !!r.querySelector('[data-nmwlbook]') && !!r.querySelector('[data-nmwladd]'); }), 'السعة كفاية ⇒ بيقولك احجز على طول أو أضف برضه');
  const nB = T.calls.filter(c => c.fn === 'saveBooking').length;
  await p.click('[data-nmwlbook]'); await T.wait(2500);
  ck(T.calls.filter(c => c.fn === 'saveBooking').length === nB + 1 && T.calls.filter(c => c.fn === 'addToWaitlist').length === 1, '«احجز على طول» ⇒ اتسجل حجز عادي مش انتظار');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (أدمن)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // مستخدم بصلاحية عرض وتعديل الانتظار بس (من غير إضافة حجوزات ولا مالي)
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('wv'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('W')); await T.wait(2000);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_wl > .nm-bk').length === 4 && !document.querySelector('[data-nmwnew],[data-nmwconv],[data-nmwpart]') && !/ر\.س/.test(document.getElementById('nm_wl').innerText)), 'wv: بيشوف الطلبات من غير تحويل ولا إضافة ولا أسعار');
  await p.click('#nm_wl .nm-bk[data-nmwd="W0001"] .c'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmwedit]') && !document.querySelector('[data-nmwcan],[data-nmwconv],[data-nmwpart]')), 'wv: «تعديل» بس في التفاصيل');
  await p.click('[data-nmwedit]'); await T.wait(300);
  ck(await p.evaluate(() => !document.getElementById('nmw_p')), 'wv: من غير خانة السعر');
  await p.click('[data-nmwrm="1"]'); await p.click('[data-nmwfsave]'); await T.wait(2500);
  const row = T.E.sheets.Waitlist_Master.find(r => r[0] === 'W0001');
  ck(+row[6] === 6 && +row[7] === 150, 'تعديل غير المالي ما بيصفّرش السعر (الغرف 6 والسعر لسه 150)');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (wv)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
