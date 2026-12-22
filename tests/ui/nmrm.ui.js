// V3.97 — التسكين على 3 خطوات في التصميم الجديد: القائمة، التوزيعة العادلة، اختيار الغرف والأفراد، الحفظ، حفظ غرف المورد والنزلاء، الصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nmrm.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const J = x => JSON.parse(JSON.stringify(x));
const seedMore = E => {
  E.sheets.Permissions_Master.push(['rmv', 'rooming', true, false, false, false]);
  const u = E.sheets.Users_Master.find(x => x[0] === 'res').slice(); u[0] = 'rmv'; E.sheets.Users_Master.push(u);
  const t = E.fresh().loginUser('admin', 'x', {}).token;
  E.fresh().api(t, 'saveHotelRooms', 'فندق النور', { add: { list: '101-110', beds: 2 } }, 'admin');
  E.fresh().api(t, 'saveHotelRooms', 'فندق النور', { add: { list: '201-204', beds: 3 } }, 'admin');
};
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="R"]'); await T.wait(1500);
  ck(await p.evaluate(() => NM.scr === 'R' && !document.body.classList.contains('nm-old-tmp') && NM.rm.data && NM.rm.data.rows.length > 0), 'زرار «التسكين» بيفتح الشاشة الجديدة بالحجوزات');
  ck(await p.evaluate(() => /محتاج تسكين <small>\d+/.test(document.querySelector('[data-nmrmf="need"]').innerHTML) && document.querySelectorAll('[data-nmrmh]').length === 3), 'العدّادات وفلتر الفنادق ظاهرين من أول تحميل');
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('[data-nmrmo]')).every(b => { const r = NM.rm.data.rows.find(x => x.bookingId === b.dataset.nmrmo); return r.due && r.assigned < r.rooms; })), '«محتاج تسكين»: المؤكد غير المسكّن بس');
  ck(/الصفا: لسه ما اتعرّفتش غرفه/.test(await p.evaluate(() => document.getElementById('nm_rmb').innerText)), 'تنبيه الفندق اللي مالوش غرف');
  await p.click('[data-nmrmf="all"]'); await T.wait(200);
  const id = await p.evaluate(() => NM.rm.data.rows.find(r => r.hotel === 'فندق النور' && r.rooms >= 2 && r.assigned === 0).bookingId);
  const need = await p.evaluate(i => NM.rm.data.rows.find(r => r.bookingId === i).rooms, id);
  await p.click('[data-nmrmo="' + id + '"]'); await T.wait(1500);
  ck(await p.evaluate(() => NMR && NMR.step === 1 && document.querySelectorAll('.nm-stp').length === 3), 'الضغط على الحجز ⇒ الخطوة 2 (الغرف) من 3');
  ck(await p.evaluate(n => NMR.order.length === n, need), 'التوزيعة العادلة جاهزة (' + need + ' غرفة)');
  // تبديل غرفة
  const first = await p.evaluate(() => NMR.order[0]);
  await p.click('[data-nmrmt="' + first + '"]'); await T.wait(150);
  ck(await p.evaluate(f => NMR.sel[f] == null, first), 'دوس على غرفة مختارة ⇒ اتشالت');
  const other = await p.evaluate(() => _nmRmRooms_().find(r => NMR.sel[r.roomId] == null && /^20/.test(r.roomNo)).roomId);
  await p.click('[data-nmrmt="' + other + '"]'); await T.wait(150);
  ck(await p.evaluate(o => NMR.sel[o] === 3, other), 'غرفة جديدة (ثلاثي) ⇒ اتختارت بأسرّتها (3)');
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('.nm-tile')).filter(t => t.getAttribute('aria-pressed') !== 'true').every(t => t.disabled)), 'بعد ما الغرف اكتملت الباقي مقفول');
  await p.click('[data-nmrmp="' + other + '|1"]'); await T.wait(150);
  ck(await p.evaluate(o => NMR.sel[o] === 3, other), 'الأفراد ما يزيدوش عن أسرّة الغرفة');
  await p.click('[data-nmrmp="' + other + '|-1"]'); await T.wait(150);
  // المتوسط + اقتراح جديد
  await p.click('[data-nmrmavg="0.5"]'); await p.click('[data-nmrmavg="0.5"]'); await p.click('[data-nmrmavg="0.5"]'); await p.click('[data-nmrmavg="0.5"]');
  await p.click('[data-nmrmfair]'); await T.wait(1500);
  const sc = T.calls.filter(c => c.fn === 'suggestRooming').pop();
  ck(sc.args[1] === 2 && await p.evaluate(n => NMR.order.length === n && NMR.avg === 2, need), '«وزّع بالعدل» بالمتوسط اللي اخترته (2) ⇒ اقتراح جديد من نفس النظام');
  await p.click('[data-nmrmgo="2"]'); await T.wait(200);
  ck(await p.evaluate(() => NMR.step === 2 && /كل غرف الحجز اتسكّنت/.test(document.getElementById('nmr_body').innerText)), 'المراجعة: «كل غرف الحجز اتسكّنت»');
  await p.fill('#nmr_ref', 'HTL-55'); await p.fill('#nmr_n', 'دور عالي');
  const sel = await p.evaluate(() => NMR.order.map(i => ({ roomId: i, pax: NMR.sel[i] })));
  await p.click('[data-nmrmsave]'); await T.wait(3000);
  const sv = T.calls.filter(c => c.fn === 'saveRoomAssignment').pop();
  ck(sv && !sv.err && sv.args[0] === id && JSON.stringify(sv.args[1].rooms) === JSON.stringify(sel) && sv.args[1].hotelRef === 'HTL-55' && sv.args[1].notes === 'دور عالي', 'الحفظ بنفس saveRoomAssignment وبالغرف والأفراد ورقم حجز الفندق');
  ck(await p.evaluate(i => !NMR && NM.rm.data.rows.find(r => r.bookingId === i).assigned > 0, id), 'بعد الحفظ القائمة اتحدثت والحجز بقى مسكّن');
  // إعادة الفتح: التسكين الحالي يظهر كما هو
  await p.evaluate(i => nmRmOpen(i), id); await T.wait(1500);
  ck(await p.evaluate(s => JSON.stringify(NMR.order.map(i => ({ roomId: i, pax: NMR.sel[i] }))) === JSON.stringify(s) && NMR.ref === 'HTL-55', sel), 'إعادة الفتح ⇒ نفس الغرف والأفراد ورقم الفندق');
  await p.evaluate(() => nmRmClose());
  // حفظ غرف المورد وأسماء النزلاء المسجّلة
  const keep = await p.evaluate(async () => {
    const T0 = _nmToday_();
    const b = NM.rm.data.rows.find(r => r.hotel === 'فندق النور' && r.assigned === 0 && r.rooms >= 2);
    return b && { id: b.bookingId, ci: b.ciIso, co: b.coIso };
  });
  T.E.fresh(); const tk = await p.evaluate(() => sessionUser.token);
  const buy = J(T.E.fresh().api(tk, 'saveBooking', { contractId: 'K1', clientName: 'مورد تجريبي', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: keep.ci, checkOut: keep.co, roomCount: '-2', salePrice: '0', notes: '', paymentDate: '' }, 'admin'));
  const s3 = J(T.E.fresh().api(tk, 'suggestRooming', { bookingId: keep.id }, 0, 'admin'));
  J(T.E.fresh().api(tk, 'saveRoomAssignment', keep.id, { rooms: [{ roomId: s3.free[0].roomId, pax: 2 }, { ext: true, roomNo: 'S-9', beds: 2, purchaseId: buy.bookingId, pax: 2 }], guests: [{ roomNo: s3.free[0].roomNo, name: 'نزيل تجريبي', passport: 'P1' }] }, 'admin'));
  await p.evaluate(() => nmRmLoad(true)); await T.wait(1200);
  await p.evaluate(i => nmRmOpen(i), keep.id); await T.wait(1500);
  ck(await p.evaluate(() => _nmRmExt_().length === 1 && /S-9/.test(document.getElementById('nmr_body').innerText)), 'غرفة المورد ظاهرة ومكتوب إنها بتفضل');
  await p.evaluate(() => { NMR.step = 2; _nmRmRender_(); });
  await p.click('[data-nmrmsave]'); await T.wait(3000);
  const after = J(T.E.fresh().api(tk, 'suggestRooming', { bookingId: keep.id }, 0, 'admin'));
  ck(after.current.some(c => c.kind === 'ext' && c.roomNo === 'S-9') && after.guests.some(g => g.name === 'نزيل تجريبي'), 'الحفظ من الموبايل ما مسحش غرفة المورد ولا اسم النزيل');
  // إلغاء التسكين
  await p.evaluate(i => nmRmOpen(i), id); await T.wait(1500);
  await p.evaluate(() => { NMR.step = 2; _nmRmRender_(); });
  p.once('dialog', dlg => dlg.accept());
  await p.click('[data-nmrmdel]'); await T.wait(2500);
  ck(await p.evaluate(i => NM.rm.data.rows.find(r => r.bookingId === i).assigned === 0, id), '«إلغاء تسكين الحجز» شغال');
  // من كارت الحجز
  await p.click('[data-nmbn="B"]'); await T.wait(800);
  const bid = await p.evaluate(() => NM.rows.find(b => b.hotelName === 'فندق النور' && /مؤكد/.test(b.status) && Number(b.roomCount) > 0 && b.checkOutIso > _nmToday_()).bookingId);
  await p.evaluate(i => nmDoAct('r', i), bid); await T.wait(1500);
  ck(await p.evaluate(i => NMR && NMR.id === i && !document.querySelector('#Rooming_Screen.active-screen'), bid), '«تسكين» من كارت الحجز ⇒ الخطوات الجديدة');
  await p.evaluate(() => nmRmClose());
  ck(await p.evaluate(() => /[٠-٩]/.test(document.getElementById('nm_root').innerText) === false), 'كل الأرقام لاتيني');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // مشاهدة بس
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('rmv'); await T.wait(2500);
  await p.click('[data-nmbn="R"]'); await T.wait(1500);
  await p.click('[data-nmrmf="all"]'); await T.wait(200);
  await p.evaluate(() => nmRmOpen(NM.rm.data.rows.find(r => r.hotel === 'فندق النور').bookingId)); await T.wait(1500);
  await p.evaluate(() => { NMR.step = 2; _nmRmRender_(); });
  ck(await p.evaluate(() => !document.querySelector('[data-nmrmsave]') && !document.querySelector('[data-nmrmdel]') && /مش من صلاحيتك/.test(document.getElementById('nmr_body').innerText)), 'مشاهدة بس: من غير حفظ ولا إلغاء، ورسالة واضحة');
  await T.close();
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  ck(await p.evaluate(() => !document.querySelector('[data-nmbn="R"]')), 'view: زرار التسكين مخفي');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
