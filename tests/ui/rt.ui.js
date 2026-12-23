// V4.08 — التحديث اللحظي: تعديل حجز من مستخدم يظهر عند الباقيين (الشاشة الحالية + التصميم الجديد: الحجوزات والتوافر)
// من غير ما يعيدوا تحميل كل الحجوزات، وخلال ثواني
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('rt.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E); E.fresh()._bumpAvailabilityVersion_();
  const M = { mobile: true, viewport: { width: 390, height: 844 } };
  const A = await start({ browser, env: E }); // الشاشة الحالية (كمبيوتر)
  await A.login('admin'); await A.wait(2500);
  await A.page.evaluate(() => switchScreen('Bookings_Screen')); await A.wait(2500);
  const B = await start(Object.assign({ browser, env: E }, M)); // التصميم الجديد: الحجوزات
  await B.page.evaluate(() => localStorage.setItem('ha_ui_v1', 'new')); await B.login('res'); await B.wait(3000);
  const C = await start(Object.assign({ browser, env: E }, M)); // التصميم الجديد: التوافر
  await C.page.evaluate(() => localStorage.setItem('ha_ui_v1', 'new')); await C.login('admin'); await C.wait(2500);
  await C.page.click('[data-nmbn="V"]'); await C.wait(2500);
  const k1 = E.sheets.Bookings_Master.find(r => r[1] === 'K1' && r[4] === 'مؤكد' && r[5] > 0);
  const id = String(k1[0]);
  ck(await A.page.evaluate(id => _bkAllMode === 'local' && _bkAll.some(b => String(b.bookingId) === id), id) && await B.page.evaluate(id => NM.rows.some(b => String(b.bookingId) === id), id), 'الحجز ظاهر عند الكل قبل التعديل');
  const avBefore = await C.page.evaluate(() => JSON.stringify(_nmAvLocal_(_nmToday_(), 30, 'فندق النور')));
  // مستخدم تالت بيعدّل الحجز (عدد الغرف + ملاحظة) ويضيف حجز جديد
  const tok = J(E.fresh().loginUser('admin', 'x', {})).token;
  const ed = J(E.fresh().api(tok, 'getBookingModalBootstrap', 'admin', id)).booking;
  [A, B, C].forEach(T => { T.mark = T.calls.length; });
  const t0 = Date.now();
  J(E.fresh().api(tok, 'saveBooking', Object.assign({}, ed, { editId: id, roomCount: String(Number(ed.roomCount) - 1), notes: 'اتعدل من مستخدم تاني' }), 'admin'));
  const nw = J(E.fresh().api(tok, 'saveBooking', { contractId: 'K1', clientName: 'عميل لحظي', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: iso(D(1)), checkOut: iso(D(4)), roomCount: '2', salePrice: '100', notes: '', paymentDate: '' }, 'admin'));
  const waitFor = async (T, fn, arg) => { for (let i = 0; i < 30; i++) { if (await T.page.evaluate(fn, arg)) return Date.now() - t0; await T.wait(500); } return -1; };
  const ta = await waitFor(A, a => { const r = _bkAll.find(b => String(b.bookingId) === a.id); return r && r.notes === 'اتعدل من مستخدم تاني' && _bkAll.some(b => String(b.bookingId) === a.nw); }, { id, nw: nw.bookingId });
  ck(ta > 0 && ta < 12500, 'الشاشة الحالية: التعديل والحجز الجديد وصلوا (' + ta + ' م.ث)');
  ck(await A.page.evaluate(nw => document.getElementById('Bookings_Screen').innerText.includes('عميل لحظي'), nw.bookingId), 'الشاشة الحالية: جدول الحجوزات اتحدّث قدامه');
  const tb = await waitFor(B, a => { const r = NM.rows.find(b => String(b.bookingId) === a.id); return r && r.notes === 'اتعدل من مستخدم تاني' && NM.rows.some(b => String(b.bookingId) === a.nw); }, { id, nw: nw.bookingId });
  ck(tb > 0 && tb < 12500, 'التصميم الجديد: الحجوزات اتحدّثت (' + tb + ' م.ث)');
  ck(await B.page.evaluate(() => document.getElementById('nm_main').innerText.includes('عميل لحظي')), 'التصميم الجديد: الكارت الجديد ظاهر');
  ck(await B.page.evaluate(() => !('salePrice' in NM.rows[0])), 'من غير المالية: الصف اللي وصل من غير سعر');
  const tc = await waitFor(C, a => JSON.stringify(_nmAvLocal_(_nmToday_(), 30, 'فندق النور')) !== a, avBefore);
  ck(tc > 0 && tc < 12500, 'التصميم الجديد: التوافر اتحسب من جديد على الجهاز (' + tc + ' م.ث)');
  const full = T => T.calls.slice(T.mark).filter(c => c.fn === 'getBookingsAll' || c.fn === 'getAvailabilityBasis').length;
  ck(full(A) === 0 && full(B) === 0 && full(C) === 0, 'من غير تحميل كامل للحجوزات/التوافر (الخادم بعت اللي اتغير بس)');
  const pb = B.calls.slice(B.mark).filter(c => c.fn === 'pollAppState' && c.ret && c.ret.bk).pop();
  ck(pb && pb.ret.bk.ids.length === 2, 'الرد فيه الحجزين اللي اتغيروا بس');
  // تغيير عام (تعاقد) ⇒ تحميل كامل زي الأول
  [A, B].forEach(T => { T.mark = T.calls.length; });
  E.fresh()._bumpAvailabilityVersion_();
  await B.wait(11500);
  ck(B.calls.slice(B.mark).some(c => c.fn === 'getBookingsAll'), 'تغيير عام ⇒ التصميم الجديد يعيد التحميل كامل');
  // تبويبين على نفس الجهاز: الحفظ في واحد يخلّي التاني يفحص فوراً
  const p2 = await A.context.newPage();
  ck(await A.page.evaluate(() => typeof _rtBroadcast_ === 'function' && !!_rtBc), 'قناة بين التبويبات شغّالة');
  await p2.close();
  ck(A.errors.length + B.errors.length + C.errors.length === 0, 'لا أخطاء JavaScript' + (A.errors.concat(B.errors, C.errors).slice(0, 2).join(' | ')));
  await A.close(); await B.close(); await C.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
