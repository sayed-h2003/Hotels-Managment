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
  // V4.02 — زي المعاينة: شرايح الفنادق + يحتاج تسكين / موقف اليوم / رف الغرف
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('[data-nmrmv]')).map(b => b.innerText).join(',') === 'يحتاج إلى تسكين,موقف اليوم,رف الغرف' && document.querySelectorAll('[data-nmrmh]').length >= 2 && !document.querySelector('[data-nmrmh=""]')), 'شرايح الفنادق (من غير «كل الفنادق») + 3 طرق عرض');
  await p.click('[data-nmrmh="فندق النور"]'); await T.wait(200);
  ck(await p.evaluate(() => /متوسط التسكين في فندق النور/.test(document.getElementById('nm_rmb').innerText) && document.querySelectorAll('#nm_rmb .nm-gh').length > 0 && Array.from(document.querySelectorAll('#nm_rmb [data-nmrmo]')).every(b => NM.rm.data.rows.find(r => r.bookingId === b.dataset.nmrmo).hotel === 'فندق النور')), '«يحتاج تسكين»: كروت الفندق المختار متجمّعة باليوم + متوسط التسكين');
  const id = await p.evaluate(() => NM.rm.data.rows.find(r => r.hotel === 'فندق النور' && r.rooms >= 2 && r.assigned === 0 && /مؤكد/.test(r.status)).bookingId);
  const need = await p.evaluate(i => NM.rm.data.rows.find(r => r.bookingId === i).rooms, id);
  await p.click('#nm_rmb [data-nmrmo="' + id + '"]'); await T.wait(1500);
  ck(await p.evaluate(() => NMR && NMR.step === 0 && Array.from(document.querySelectorAll('.nm-stp')).map(b => b.innerText.replace(/\d/g, '').trim()).join(',') === 'الغرف,النزلاء,المراجعة'), 'نافذة التسكين: الغرف ← النزلاء ← المراجعة');
  ck(await p.evaluate(n => _nmRmOn_().length === n && /اقتراح عادل/.test(document.getElementById('nmr_body').innerText) && document.querySelectorAll('.nm-prop').length === n, need), 'الاقتراح العادل جاهز (' + need + ' غرفة) كصفوف بصح وعدّاد أفراد');
  // شيل غرفة وزوّد غرفة تانية من الفاضية
  await p.evaluate(() => { const c = document.querySelector('[data-nmrmon="0"]'); c.click(); }); await T.wait(150);
  ck(await p.evaluate(n => _nmRmOn_().length === n - 1 && /ناقص 1/.test(document.getElementById('nmr_body').innerText), need), 'شيل الصح ⇒ «ناقص 1»');
  const add = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('[data-nmrmadd]')).find(x => /^20/.test(x.innerText)); return b && b.dataset.nmrmadd; });
  await p.click('[data-nmrmadd="' + add + '"]'); await T.wait(150);
  const k3 = await p.evaluate(a => NMR.list.findIndex(x => x.roomId === a), add);
  ck(await p.evaluate(([n, k]) => _nmRmOn_().length === n && NMR.list[k].pax === 3, [need, k3]), 'غرفة من «غرف تانية فاضية» (ثلاثي) ⇒ اتضافت بأسرّتها (3)');
  await p.click('[data-nmrmp="' + k3 + '|1"]'); await T.wait(150);
  ck(await p.evaluate(k => NMR.list[k].pax === 3, k3), 'الأفراد ما يزيدوش عن أسرّة الغرفة');
  await p.click('[data-nmrmp="' + k3 + '|-1"]'); await T.wait(150);
  // المتوسط ⇒ اقتراح جديد من نفس النظام
  await p.click('[data-nmrmavg="0.1"]'); await T.wait(1800);
  const sc = T.calls.filter(c => c.fn === 'suggestRooming').pop();
  ck(sc.args[1] > 0 && await p.evaluate(n => _nmRmOn_().length === n, need), 'تغيير المتوسط ⇒ اقتراح جديد من suggestRooming (' + sc.args[1] + ')');
  // النزلاء
  await p.click('[data-nmrmnext]'); await T.wait(200);
  const firstNo = await p.evaluate(() => _nmRmOn_()[0].roomNo);
  ck(await p.evaluate(() => NMR.step === 1 && document.querySelectorAll('[data-nmgn$="|n"]').length === _nmRmOn_().reduce((t, x) => t + x.pax, 0)), 'النزلاء: اسم ورقم جواز لكل فرد');
  await p.fill('[data-nmgn="' + firstNo + '|0|n"]', 'نزيل تجريبي ب'); await p.fill('[data-nmgn="' + firstNo + '|0|p"]', 'P000001');
  await p.click('[data-nmrmnext]'); await T.wait(200);
  ck(await p.evaluate(() => NMR.step === 2 && /1 اسم مسجّل/.test(document.getElementById('nmr_body').innerText) && /غرف مُسكَّنة/.test(document.getElementById('nmr_body').innerText) && !!document.querySelector('[data-nmrmprint]')), 'المراجعة: قبل الحفظ + الغرف + نموذج التسكين للعميل');
  await p.fill('#nmr_ref', 'HTL-55');
  const sel = await p.evaluate(() => _nmRmOn_().map(x => ({ roomId: x.roomId, pax: x.pax })));
  await p.click('[data-nmrmsave]'); await T.wait(3000);
  const sv = T.calls.filter(c => c.fn === 'saveRoomAssignment').pop();
  ck(sv && !sv.err && sv.args[0] === id && JSON.stringify(sv.args[1].rooms) === JSON.stringify(sel) && sv.args[1].hotelRef === 'HTL-55' && sv.args[1].guests.some(g => g.name === 'نزيل تجريبي ب' && g.passport === 'P000001' && g.roomNo === firstNo), 'الحفظ بنفس saveRoomAssignment بالغرف والأفراد ورقم الفندق والنزلاء');
  ck(await p.evaluate(i => !NMR && NM.rm.data.rows.find(r => r.bookingId === i).assigned > 0, id), 'بعد الحفظ القائمة اتحدثت والحجز بقى مسكّن');
  await p.evaluate(i => nmRmOpen(i), id); await T.wait(1500);
  ck(await p.evaluate(s => JSON.stringify(_nmRmOn_().map(x => ({ roomId: x.roomId, pax: x.pax }))) === JSON.stringify(s) && NMR.ref === 'HTL-55' && /التسكين المحفوظ/.test(document.getElementById('nmr_body').innerText) && (NMR.guests[Object.keys(NMR.guests)[0]] || [])[0].n === 'نزيل تجريبي ب', sel), 'إعادة الفتح ⇒ نفس الغرف والأفراد ورقم الفندق والأسماء');
  await p.evaluate(() => nmRmClose());
  // موقف اليوم
  await p.click('[data-nmrmv="day"]'); await T.wait(1500);
  const dv = await p.evaluate(i => ({ tiles: document.querySelectorAll('.nm-rtile').length, mine: document.querySelectorAll('.nm-rtile[data-nmrmo="' + i + '"]').length, chips: document.querySelectorAll('[data-nmrmday]').length, t: document.getElementById('nm_rmb').innerText }), id);
  ck(dv.tiles === 14 && dv.chips === 14 && /تأكيد التسكين يوم/.test(dv.t) && /متاحة/.test(dv.t), 'موقف اليوم: 14 غرفة بحالتها + أيام + الأعداد');
  const ci = await p.evaluate(i => NM.rm.data.rows.find(r => r.bookingId === i).ciIso, id);
  if (await p.$('[data-nmrmday="' + ci + '"]')) { await p.click('[data-nmrmday="' + ci + '"]'); await T.wait(200);
    ck(await p.evaluate(i => document.querySelectorAll('.nm-rtile.s-arr[data-nmrmo="' + i + '"]').length > 0, id), 'يوم وصول الحجز: غرفه «وصول»'); }
  ck(await p.evaluate(() => !!document.querySelector('[data-nmrmdue]') && !!document.querySelector('[data-nmrmlist]')), 'زراير «تأكيد الوصول والمغادرة» و«توزيعة اليوم»');
  await p.click('[data-nmrmdue]'); await T.wait(300);
  ck(await p.evaluate(() => /وصول لم يُؤكَّد بعد/.test(document.getElementById('nm_sheet').innerText) && /مغادرة لم تُؤكَّد بعد/.test(document.getElementById('nm_sheet').innerText)), 'تأكيد اليوم: الوصول والمغادرة');
  await p.evaluate(() => nmCloseSheet());
  // رف الغرف
  await p.click('[data-nmrmv="rack"]'); await T.wait(300);
  ck(await p.evaluate(i => document.querySelectorAll('.nm-rackg .dh').length === 14 && document.querySelectorAll('.nm-rackg .br[data-nmrmo="' + i + '"]').length > 0, id), 'رف الغرف: 14 يوم والحجز أشرطة على غرفه');
  await p.evaluate(i => document.querySelector('.nm-rackg .br[data-nmrmo="' + i + '"]').click(), id); await T.wait(1500);
  ck(await p.evaluate(i => NMR && NMR.id === i, id), 'دوسة على الشريط ⇒ نافذة التسكين');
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
  await p.evaluate(() => nmRmOpen(NM.rm.data.rows.find(r => r.hotel === 'فندق النور').bookingId)); await T.wait(1500);
  await p.evaluate(() => { NMR.step = 2; _nmRmRender_(); });
  ck(await p.evaluate(() => !document.querySelector('[data-nmrmsave]') && !document.querySelector('[data-nmrmdel]') && /ليس ضمن صلاحياتك/.test(document.getElementById('nmr_body').innerText)), 'مشاهدة بس: من غير حفظ ولا إلغاء، ورسالة واضحة');
  await T.close();
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  ck(await p.evaluate(() => !document.querySelector('[data-nmbn="R"]')), 'view: زرار التسكين مخفي');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
