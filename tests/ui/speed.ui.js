// V3.98 — الدفعة 2: الحساب على الجهاز والحفظ في الخلفية (التوافر = الخادم بالظبط، فتح النموذج من غير انتظار، رجوع آمن لو الخادم رفض)
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('speed.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const J = x => JSON.parse(JSON.stringify(x));
const seedMore = E => { const t = E.fresh().loginUser('admin', 'x', {}).token; E.fresh().api(t, 'saveHotelRooms', 'فندق النور', { add: { list: '101-110', beds: 2 } }, 'admin'); };
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(3000);
  ck(T.calls.some(c => c.fn === 'getAvailabilityBasis') && T.calls.some(c => c.fn === 'getBookingModalBootstrap'), 'بعد الدخول: أساس التوافر وقوائم النموذج بيتجهزوا بالخلفية');
  const tk = await p.evaluate(() => sessionUser.token);
  // التوافر على الجهاز = الخادم بالظبط لكل فندق ولكل ليلة (60 ليلة)
  const loc = await p.evaluate(() => _nmAvLocal_(_nmToday_(), 60).hotels.map(h => [h.hotel, h.avail.join(',')]));
  const srv = J(T.E.fresh().api(tk, 'getNightlyAvailability', await p.evaluate(() => _nmToday_()), 60, 'admin')).hotels.map(h => [h.hotel, h.avail.join(',')]);
  ck(JSON.stringify(loc) === JSON.stringify(srv), 'التوافر المحسوب على الجهاز = حساب الخادم (فندقين × 60 ليلة)');
  T.calls.length = 0;
  await p.click('[data-nmbn="V"]'); await T.wait(300);
  ck(await p.evaluate(() => NM.av.data && NM.av.data.local && document.querySelectorAll('[data-nmavd]').length >= 11) && !T.calls.some(c => c.fn === 'getNightlyAvailability'), 'شاشة التوافر بتظهر فوراً من غير ما تستنى الخادم');
  await p.click('[data-nmavpl="1"]'); await T.wait(100);
  ck(await p.evaluate(() => NM.av.data.local && NM.av.data.fromIso === NM.av.from) && !T.calls.some(c => c.fn === 'getNightlyAvailability'), 'تغيير الفترة فوري (من غير نداء)');
  // النموذج يفتح من غير انتظار
  await p.click('[data-nmbn="B"]'); await T.wait(300);
  T.calls.length = 0;
  await p.evaluate(() => nmOpenForm());
  ck(await p.evaluate(() => NMF && NMF.boot && NMF.boot.contracts.length === 2 && !/جارٍ التحميل/.test(document.getElementById('nm_sheet').innerText)), '«حجز جديد» بيفتح جاهز فوراً (القوائم من الجهاز)');
  await p.evaluate(() => { NMF.F.contractId = 'K1'; NMF.step = 1; _nmfRender_(); });
  ck(await p.evaluate(() => NMF.avail && typeof NMF.avail.min === 'number' && /متاح \d+ غرفة طوال الفترة/.test(document.getElementById('nmf_body').innerText)), 'المتاح في النموذج فوري من الجهاز');
  await p.evaluate(() => nmCloseForm());
  const eid = await p.evaluate(() => NM.rows.find(b => b.status !== 'ملغي' && Number(b.roomCount) > 0).bookingId);
  await p.evaluate(i => nmOpenForm(i), eid);
  ck(await p.evaluate(i => NMF && NMF.edit === i && NMF.F.contractId && NMF.F.clientName && !/جارٍ التحميل/.test(document.getElementById('nm_sheet').innerText), eid) && !T.calls.some(c => c.fn === 'getBookingModalBootstrap' && c.args[1]), 'التعديل بيفتح فوراً من بيانات الحجز اللي في القائمة');
  await p.evaluate(() => nmCloseForm());
  // الحفظ في الخلفية
  await p.evaluate(() => nmOpenForm(null, { clientName: 'عميل سريع', contractId: 'K1', acc: 'COL-1', rooms: 1 }));
  const st = await p.evaluate(() => { NMF.step = 3; _nmfRender_(); document.querySelector('[data-nmfsave]').click(); const r = NM.rows[0]; return { closed: !NMF, pend: !!r._pending, name: r.clientName, tmp: /^TMP-/.test(r.bookingId), flag: /جارٍ الحفظ/.test(document.getElementById('nm_main').innerText) }; });
  ck(st.closed && st.pend && st.name === 'عميل سريع' && st.tmp && st.flag, 'الحفظ: النموذج اتقفل والحجز ظهر فوراً «⏳ جارٍ الحفظ»');
  await T.wait(3000);
  ck(await p.evaluate(() => { const r = NM.rows.find(b => b.clientName === 'عميل سريع'); return r && !r._pending && /^[A-Z]/.test(String(r.bookingId)) && !/^TMP-/.test(r.bookingId) && NM.pending === 0; }), 'بعد رد الخادم: رقم الحجز الحقيقي ومفيش «جارٍ الحفظ»');
  ck(T.E.sheets.Bookings_Master.some(r => r[2] === 'عميل سريع'), 'الحجز اتسجل فعلاً في الشيت');
  // الخادم يرفض ⇒ رجوع
  const n0 = await p.evaluate(() => NM.rows.length);
  await p.evaluate(() => nmOpenForm(null, { clientName: 'س'.repeat(205), contractId: 'K1', acc: 'COL-1', rooms: 1 }));
  await p.evaluate(() => { NMF.step = 3; _nmfRender_(); document.querySelector('[data-nmfsave]').click(); });
  await T.wait(2500);
  ck(await p.evaluate(n => NM.rows.length === n && NMF && NMF.step === 3 && NMF.F.clientName.length === 205 && NM.pending === 0, n0), 'الخادم رفض ⇒ الحجز المؤقت اتشال والنموذج رجع ببياناته');
  await p.evaluate(() => nmCloseForm());
  // تعديل يترفض ⇒ الحجز يرجع زي ما كان
  const before = await p.evaluate(i => JSON.stringify(NM.rows.find(b => b.bookingId === i)), eid);
  await p.evaluate(i => nmOpenForm(i), eid);
  await p.evaluate(() => { NMF.F.notes = 'ن'.repeat(2001); NMF.step = 3; _nmfRender_(); document.querySelector('[data-nmfsave]').click(); });
  ck(await p.evaluate(i => NM.rows.find(b => b.bookingId === i)._pending, eid), 'التعديل ظهر فوراً «جارٍ الحفظ»');
  await T.wait(2500);
  ck(await p.evaluate(([i, b]) => JSON.stringify(NM.rows.find(x => x.bookingId === i)) === b && NMF && NMF.edit === i, [eid, before]), 'التعديل اترفض ⇒ الحجز رجع زي ما كان بالظبط والنموذج اتفتح تاني');
  await p.evaluate(() => nmCloseForm());
  // السعة: الجهاز بيسأل قبل الإرسال، ولو الأساس قديم الخادم بيرجّع السؤال
  T.calls.length = 0;
  await p.evaluate(() => nmOpenForm(null, { clientName: 'عميل تجريبي 1', contractId: 'K1', acc: 'COL-1', rooms: 60 }));
  await p.evaluate(() => { NMF.step = 3; _nmfRender_(); document.querySelector('[data-nmfsave]').click(); });
  ck(await p.evaluate(() => !!document.getElementById('nm_reason') && !!NMF) && !T.calls.some(c => c.fn === 'saveBooking'), 'أكتر من السعة ⇒ السؤال ظهر فوراً قبل أي إرسال');
  await p.evaluate(() => { document.getElementById('nm_reason').remove(); NM.basis.contracts = NM.basis.contracts.map(c => [c[0], c[1], c[2], 9999, c[4]]); NMF.avail = null; });
  await p.evaluate(() => document.querySelector('[data-nmfsave]').click());
  await T.wait(2500);
  ck(await p.evaluate(() => !!NMF && !!document.getElementById('nm_reason') && !NM.rows.some(b => b._pending)), 'لو بيانات الجهاز قديمة: الخادم رفض، والنموذج رجع بسؤال الأوفر');
  await p.evaluate(() => { nmCloseForm(); NM.basis = null; nmBasisLoad(true); }); await T.wait(1500);
  // التسكين في الخلفية + رجوع لو اترفض
  await p.click('[data-nmbn="R"]'); await T.wait(1500);
  await p.click('[data-nmrmh="فندق النور"]'); await T.wait(200);
  const rid = await p.evaluate(() => document.querySelector('#nm_rmb [data-nmrmo]') && NM.rm.data.rows.find(r => r.bookingId === document.querySelector('#nm_rmb [data-nmrmo]').dataset.nmrmo && r.assigned === 0) ? document.querySelector('#nm_rmb [data-nmrmo]').dataset.nmrmo : NM.rm.data.rows.find(r => r.hotel === 'فندق النور' && r.assigned === 0 && /مؤكد/.test(r.status) && r.coIso > _nmToday_()).bookingId);
  await p.evaluate(i => nmRmOpen(i), rid); await T.wait(1500);
  ck(await p.evaluate(i => { NMR.step = 2; _nmRmRender_(); document.querySelector('[data-nmrmsave]').click(); return !NMR && NM.rm.data.rows.find(r => r.bookingId === i)._pending && /جارٍ الحفظ/.test(document.getElementById('nm_rmb').innerText); }, rid), 'حفظ التسكين: اتقفل والقائمة بيّنت «جارٍ الحفظ» فوراً');
  await T.wait(3000);
  ck(await p.evaluate(i => { const r = NM.rm.data.rows.find(x => x.bookingId === i); return r && !r._pending && r.assigned > 0; }, rid), 'بعد رد الخادم: الحجز مسكّن');
  const rid2 = await p.evaluate(() => NM.rm.data.rows.find(r => r.hotel === 'فندق النور' && r.assigned === 0 && /مؤكد/.test(r.status) && r.coIso > _nmToday_()).bookingId);
  await p.evaluate(i => nmRmOpen(i), rid2); await T.wait(1500);
  await p.evaluate(() => { NMR.list[0].pax = 9; NMR.step = 2; _nmRmRender_(); document.querySelector('[data-nmrmsave]').click(); });
  await T.wait(2500);
  ck(await p.evaluate(i => { const r = NM.rm.data.rows.find(x => x.bookingId === i); return r.assigned === 0 && !r._pending && NMR && NMR.id === i && NMR.step === 2; }, rid2), 'التسكين اترفض ⇒ القائمة رجعت والخطوات اتفتحت تاني');
  await p.evaluate(() => nmRmClose());
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  // الخروج بيمسح بيانات الجهاز دي
  const keys0 = await p.evaluate(() => Object.keys(localStorage).filter(k => /^ha_(avb|nmboot)_v1_/.test(k)).length);
  await p.evaluate(() => doLogout()); await T.wait(1500);
  ck(keys0 === 2 && await p.evaluate(() => Object.keys(localStorage).filter(k => /^ha_(avb|nmboot)_v1_/.test(k)).length === 0), 'تسجيل الخروج بيمسح أساس التوافر وقوائم النموذج من الجهاز');
  await T.close();
  // بلا صلاحية التوافر: مفيش أساس على الجهاز
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  ck(!T.calls.some(c => c.fn === 'getAvailabilityBasis') && await p.evaluate(() => !NM.basis), 'view: مفيش أساس توافر بيتجاب');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
