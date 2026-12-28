// V3.95 — الحجز الجديد/التعديل على 4 خطوات في التصميم الجديد: التحقق، الأرقام، المتاح، الأوفر، الانتظار، التعديل، الصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nmform.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const step = p => p.evaluate(() => NMF && NMF.step);
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  const n0 = await p.evaluate(() => NM.rows.length);
  await p.click('[data-nmnew]'); await T.wait(1500);
  ck(await p.evaluate(() => document.getElementById('nm_sheet').classList.contains('full') && document.querySelectorAll('.nm-stp').length === 4), '«حجز جديد» يفتح الخطوات الأربعة بالشاشة كاملة');
  await p.click('[data-nmfnext]'); await T.wait(200);
  ck(await step(p) === 0 && await p.evaluate(() => document.querySelector('.nm-fg.bad') !== null), 'التالي من غير عميل ⇒ يفضل في الخطوة 1 والخانة حمرا');
  await p.fill('#nmf_c', 'عميل تج'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('[data-nmfpick]').length >= 1 && /مشابهة/.test(document.getElementById('nmf_sg').innerText)), 'اقتراح أسماء قريبة مسجّلة وتنبيه التكرار');
  await p.fill('#nmf_c', 'عميل جديد تجريبي'); await T.wait(150);
  await p.evaluate(() => document.querySelector('[data-nmfacc]').click()); await T.wait(100);
  await p.click('[data-nmfnext]'); await T.wait(300);
  ck(await step(p) === 1, 'الخطوة 2: الإقامة');
  await p.evaluate(() => document.querySelector('[data-nmfh="K1"]').click()); await T.wait(1200);
  ck(await p.evaluate(() => /متاح \d+ غرفة طوال الفترة/.test(document.getElementById('nmf_body').innerText)), 'المتاح طوال الفترة ظاهر بعد اختيار الفندق');
  await p.evaluate(() => document.querySelector('[data-nmfnn]').click()); await T.wait(300);
  const nn = await p.evaluate(() => ({ n: _nmfNights_(), b: +document.querySelector('[data-nmfnn]').getAttribute('data-nmfnn') }));
  ck(nn.n === nn.b, 'زرار الليالي الجاهز يحدد الخروج (' + nn.n + ' ليلة)');
  await p.click('[data-nmfnext]'); await T.wait(300);
  await p.fill('#nmf_r', '٢'); await p.fill('#nmf_p', '٣٥٠٫٥'); await T.wait(200);
  const v = await p.evaluate(() => ({ r: document.getElementById('nmf_r').value, pr: document.getElementById('nmf_p').value, tot: document.getElementById('nmf_tot').innerText }));
  ck(v.r === '2' && v.pr === '350.5' && v.tot === (2 * 350.5 * nn.n).toLocaleString('en-US'), 'الأرقام العربي اتحولت لاتيني والقيمة اتحسبت (' + v.tot + ')');
  await p.click('[data-nmfpm="p"]'); await T.wait(150);
  ck(await p.evaluate(() => /لليلة/.test(document.getElementById('nmf_ph').innerText)), '«للفترة كلها» بيبيّن سعر الليلة المقابل');
  await p.click('[data-nmfpm="n"]'); await T.wait(150);
  await p.click('[data-nmfnext]'); await T.wait(300);
  ck(await p.evaluate(() => /قبل الحفظ/.test(document.getElementById('nmf_body').innerText) && /اسم جديد/.test(document.getElementById('nmf_body').innerText)), 'المراجعة: قائمة «قبل الحفظ» وتنبيه العميل الجديد');
  await p.evaluate(() => document.querySelector('[data-nmfgo="0"]').click()); await T.wait(200);
  ck(await step(p) === 0, '«تعديل» في المراجعة يرجع للخطوة');
  await p.evaluate(() => { NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(3000);
  let call = T.calls.filter(c => c.fn === 'saveBooking').pop();
  ck(call && !call.err && call.args[0].contractId === 'K1' && call.args[0].roomCount === '2' && call.args[0].salePrice === '350.5' && call.args[0].clientName === 'عميل جديد تجريبي', 'الحفظ بنفس saveBooking وبالبيانات الصح');
  ck(await p.evaluate(n => !NMF && NM.rows.length === n + 1 && NM.rows.some(b => b.clientName === 'عميل جديد تجريبي'), n0), 'الحجز ظهر فوراً في القائمة');
  // الأوفر
  await p.evaluate(() => nmOpenForm(null, { clientName: 'عميل تجريبي 1', contractId: 'K1' })); await T.wait(1500);
  await p.evaluate(() => { NMF.F.acc = 'COL-1'; NMF.F.rooms = 99; NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(2500);
  ck(await p.evaluate(() => !!document.getElementById('nm_reason') && /السعة غير كافية/.test(document.getElementById('nm_reason').innerText)), 'أكتر من السعة ⇒ يسأل: رجوع / قائمة الانتظار / سجّل أوفر');
  await p.click('[data-nmrforce]'); await T.wait(2500);
  call = T.calls.filter(c => c.fn === 'saveBooking').pop();
  ck(call.args[0].forceOverCapacity === true && await p.evaluate(() => NM.rows.some(b => b.overCapacity && Number(b.roomCount) === 99)), '«سجّل أوفر» يحفظه أوفر');
  // قائمة الانتظار
  await p.evaluate(() => nmOpenForm(null, { clientName: 'عميل تجريبي 2', contractId: 'K1' })); await T.wait(1500);
  await p.evaluate(() => { NMF.F.acc = 'COL-1'; NMF.F.rooms = 99; NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(2500);
  await p.click('[data-nmrwait]'); await T.wait(2500);
  ck(T.calls.some(c => c.fn === 'addToWaitlist' && !c.err) && await p.evaluate(() => !NMF), '«قائمة الانتظار» يضيفه للانتظار');
  // التعديل بنفس الخطوات
  const id = await p.evaluate(() => NM.rows.filter(b => b.status !== 'ملغي' && Number(b.roomCount) > 0)[0].bookingId);
  await p.evaluate(i => nmDoAct('e', i), id); await T.wait(2000);
  const ed = await p.evaluate(() => ({ e: NMF && NMF.edit, c: NMF && NMF.F.clientName, k: NMF && NMF.F.contractId, title: document.querySelector('#nm_sheet h4').innerText }));
  ck(ed.e === id && ed.c && ed.k && /تعديل الحجز/.test(ed.title), '«تعديل» يفتح نفس الخطوات ببيانات الحجز');
  await p.evaluate(() => { NMF.F.notes = 'ملاحظة تعديل'; NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(2500);
  if (await p.evaluate(() => !!document.getElementById('nm_reason'))) { await p.click('[data-nmrforce]'); await T.wait(2500); } // الحجز الأوفر اللي فوق ممكن يزحم الفترة
  call = T.calls.filter(c => c.fn === 'saveBooking').pop();
  const dbg = await p.evaluate(i => ({ n: (NM.rows.find(b => b.bookingId === i) || {}).notes, cnt: NM.rows.filter(b => b.bookingId === i).length, open: !!NMF, r: !!document.getElementById('nm_reason') }), id);
  try { const tk = await p.evaluate(() => sessionUser.token); dbg.srv = T.E.fresh().api(tk, 'getBookingsAll', 'admin').rows.filter(b => b.bookingId === id).map(b => b.notes); } catch (e) { dbg.srv = String(e.message); }
  dbg.calls = T.calls.slice(-8).map(c => c.fn).join(',');
  ck(call.args[0].editId === id && dbg.n === 'ملاحظة تعديل', 'حفظ التعديل اتطبق على نفس الحجز' + (dbg.n === 'ملاحظة تعديل' ? '' : ' — ' + JSON.stringify(dbg) + ' ' + (call.err || '') + ' sheet=' + (T.E.sheets.Bookings_Master.find(r => r[0] === id) || [])[15] + ' calls=' + T.calls.filter(c => c.fn === 'saveBooking').length));
  // V4.02 — تقويم المعاينة في الحجز: الدخول يتغير والليالي ثابتة، والخروج بيتعلّم عليه المدى
  await p.evaluate(() => { nmCloseSheet(); NMF = null; nmOpenForm(null, { hotelName: 'فندق النور' }); }); await T.wait(1200);
  await p.evaluate(() => { NMF.F.contractId = 'K1'; NMF.F.ci = _nmAdd_(_nmToday_(), 3); NMF.F.co = _nmAdd_(_nmToday_(), 8); NMF.step = 1; _nmfRender_(); });
  ck(await p.evaluate(() => !document.querySelector('#nm_sheet input[type="date"]') && document.querySelectorAll('#nm_sheet [data-nmdp]').length === 2), 'الحجز: الدخول والخروج بالتقويم الجديد (مش تقويم الموبايل)');
  await p.click('[data-nmdp="nmf_ci"]'); await T.wait(200);
  ck(await p.evaluate(() => document.getElementById('nm_dpk').classList.contains('on') && /تاريخ الدخول/.test(document.getElementById('nm_dpk').innerText) && document.querySelectorAll('#nm_dpk .we').length >= 8), 'التقويم: عنوانه «تاريخ الدخول» والجمعة والسبت ملوّنين');
  const findDay = () => p.evaluate(() => { const b = Array.from(document.querySelectorAll('#nm_dpk [data-nmdpd]')).find(x => x.dataset.nmdpd > _nmAdd_(_nmToday_(), 3)); return b ? b.dataset.nmdpd : ''; });
  let pick = await findDay();
  if (!pick) { await p.click('#nm_dpk [data-nmdpn="1"]'); await T.wait(200); pick = await findDay(); } // آخر الشهر: اليوم المطلوب في الشهر الجاي
  if (pick) { await p.click('#nm_dpk [data-nmdpd="' + pick + '"]'); await T.wait(300);
    ck(await p.evaluate(d => NMF.F.ci === d && NMF.F.co === _nmAdd_(d, 5), pick), 'اختيار الدخول ⇒ الخروج اتحرك بنفس عدد الليالي (5)'); }
  await p.click('[data-nmdp="nmf_co"]'); await T.wait(200);
  ck(await p.evaluate(() => /الدخول/.test(document.querySelector('#nm_dpk .nm-dpt').innerText) && (document.querySelectorAll('#nm_dpk .rg').length > 0 || +NMF.F.co.slice(8) <= 5)), 'تقويم الخروج: مكتوب فيه الدخول والمدى متعلّم');
  await p.click('#nm_dpk [data-nmdpx]'); await T.wait(150);
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (المدير)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // موظف حجوزات بلا مالية: من غير سعر، والتعديل ما يغيرش السعر
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  const rid = await p.evaluate(() => NM.rows.filter(b => b.status !== 'ملغي' && Number(b.roomCount) > 0)[0].bookingId);
  const price0 = T.E.sheets.Bookings_Master.find(r => r[0] === rid)[9];
  await p.evaluate(i => nmDoAct('e', i), rid); await T.wait(2000);
  ck(await p.evaluate(() => NMF.F.priceHidden && !document.getElementById('nm_sheet').innerText.match(/سعر الليلة للغرفة/)), 'res: التعديل من غير خانة السعر');
  await p.evaluate(() => { NMF.step = 2; _nmfRender_(); });
  ck(await p.evaluate(() => /ليس ضمن صلاحياتك/.test(document.getElementById('nmf_body').innerText)), 'res: رسالة «السعر ليس ضمن صلاحياتك»');
  await p.evaluate(() => { NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(2500);
  ck(T.E.sheets.Bookings_Master.find(r => r[0] === rid)[9] === price0, 'res: السعر المسجّل ما اتغيرش بعد الحفظ (' + price0 + ')');
  await T.close();
  // مستخدم عرض بس: لا حجز جديد ولا تعديل
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  await p.evaluate(() => nmOpenForm()); await T.wait(500);
  ck(await p.evaluate(() => !NMF), 'view: النموذج ما يفتحش حتى لو اتنادى');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
