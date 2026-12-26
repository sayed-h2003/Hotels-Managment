// V4.07 — نسك في التصميم الجديد: الأيام (المتبقي)، الاتفاقيات، التفاصيل، جديدة/تعديل/حذف، التنبيهات، الفلاتر، ومن بيانات الحجز، والصلاحيات
const { start, reporter } = require('../lib/ui.js');
const { D, H } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('nmn.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const seedMore = E => {
  const now = new Date();
  E.sheets.Contracts_Master.forEach((r, i) => { if (i) { r[13] = 'مكة'; if (r[0] === 'K1') r[17] = 80; } });
  E.sheets.Nusuk_Agreements = [H(13),
    ['0001', 'فندق النور', 'B1004', '2027-1001', 30, D(0), D(6), 6, '', 'admin', now, '', false],
    ['0002', 'فندق النور', 'B1002', '2027-1002', 60, D(0), D(2), 2, '', 'admin', now, '', false]];
  E.sheets.Permissions_Master.push(['nv', 'nusuk', true, false, false, false], ['nv', 'bookings', true, false, false, false]);
  const u = E.sheets.Users_Master.find(x => x[0] === 'res').slice(); u[0] = 'nv'; E.sheets.Users_Master.push(u);
};
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('[data-nmgoscr="N"]') && !/data-nmold="Nusuk_Screen"/.test(document.getElementById('nm_main').innerHTML)), '«المزيد»: نسك بالتصميم الجديد');
  await p.click('[data-nmgoscr="N"]'); await T.wait(2500);
  const L = await p.evaluate(() => ({ h: NM.n.hotel, n: document.querySelectorAll('[data-nmnday]').length, d0: document.querySelector('[data-nmnday="0"]').className + '|' + document.querySelector('[data-nmnday="0"] b').textContent, d3: document.querySelector('[data-nmnday="3"] b').textContent, hj: !!document.querySelector('[data-nmnday="0"] small') && /هـ/.test(document.querySelector('#nm_main b .nm-hj').textContent), kp: document.querySelector('.nm-kpis').innerText, fab: !!document.querySelector('[data-nmnnew]'), flt: !!document.querySelector('[data-nmnflt]') }));
  ck(L.h === 'فندق النور' && L.n === 30, 'الأيام: 30 يوم للفندق اللي عليه نسك (' + L.h + ')');
  ck(/full/.test(L.d0) && /-10$/.test(L.d0) && L.d3 === '50', 'المتبقي يوم بيوم: النهارده -10 (متجاوز) وبعد 3 أيام 50');
  ck(L.hj && L.fab && L.flt, 'الهجري في الأيام والشهر + «＋ اتفاقية» + الفلاتر');
  ck(/-10/.test(L.kp) && /2\s*اتفاقية · 90 فرد/.test(L.kp), 'فوق: أقل متبقي -10 و 2 اتفاقية · 90 فرد');
  await p.click('[data-nmnday="0"]'); await T.wait(300);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_sheet [data-nmnag]').length === 2 && /80/.test(document.querySelector('#nm_sheet .nm-kpis').innerText)), 'تفاصيل اليوم: السعة 80 والاتفاقيتين');
  await p.evaluate(() => nmCloseSheet()); await p.click('[data-nmnv="list"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_main .nm-bk[data-nmnag]').length === 2 && /هـ/.test(document.querySelector('#nm_main .nm-bk .nm-hjl').textContent)), 'الاتفاقيات: كارتين بالهجري');
  await p.click('#nm_main .nm-bk[data-nmnag="0001"]'); await T.wait(1500);
  ck(await p.evaluate(() => { const s = document.getElementById('nm_sheet'); return /2027-1001/.test(s.innerText) && /مسجّل على الحجز #B1004 إجمالًا: 30 فرد/.test(s.innerText) && !!s.querySelector('[data-nmnedit]') && !!s.querySelector('[data-nmndel]') && !!s.querySelector('[data-nmnbk]'); }), 'تفاصيل الاتفاقية: المسجّل على الحجز + تعديل/حذف/فتح الحجز');
  // تعديل
  await p.click('[data-nmnedit="0001"]'); await T.wait(1500);
  ck(await p.evaluate(() => NMN && NMN.edit === '0001' && document.getElementById('nmn_p').value === '30' && !document.getElementById('nmn_q') && /الحد النظري/.test(document.getElementById('nmn_calc').innerText)), 'التعديل: النموذج متعبّي والحجز ثابت والحسبة ظاهرة');
  await p.fill('#nmn_p', '35'); await p.click('[data-nmnfsave]'); await T.wait(300);
  ck(await p.evaluate(() => !!document.querySelector('#nm_reason [data-nmnforce]')), 'التعديل فوق الحد النظري ⇒ تنبيه');
  await p.click('[data-nmnforce]'); await T.wait(2500);
  let sv = T.calls.filter(c => c.fn === 'saveNusukAgreement').pop();
  ck(sv && !sv.err && sv.args[0].editId === '0001' && sv.args[0].personsCount === 35 && sv.args[0].checkIn === iso(D(0)), 'حفظ التعديل بنفس saveNusukAgreement (35 فرد)');
  // جديدة: اختيار الحجز ⇒ التواريخ منه، والحالة بتبقى مؤكد نسك
  await p.click('[data-nmnnew]'); await T.wait(1500);
  ck(await p.evaluate(() => NMN && document.querySelectorAll('[data-nmnpick]').length >= 5 && document.querySelector('[data-nmnfsave]').disabled), 'جديدة: قايمة حجوزات الفندق والحفظ مقفول لحد ما تختار');
  await p.fill('#nmn_q', 'B1005'); await T.wait(150);
  ck(await p.evaluate(() => document.querySelectorAll('[data-nmnpick]').length === 1), 'البحث عن الحجز');
  await p.click('[data-nmnpick="B1005"]'); await T.wait(1200);
  const f = await p.evaluate(() => ({ ci: NMN.ci, co: NMN.co, b: _nmNfBk_(), note: /مؤكد نسك» تلقائي/.test(document.getElementById('nmn_body').innerText) }));
  ck(f.ci === f.b.checkInIso && f.co === f.b.checkOutIso && f.note, 'التواريخ من الحجز + تنبيه «هتبقى مؤكد نسك»');
  await p.fill('#nmn_num', '2027-2001'); await p.fill('#nmn_p', '5'); await p.click('[data-nmnfsave]'); await T.wait(2500);
  sv = T.calls.filter(c => c.fn === 'saveNusukAgreement').pop();
  ck(sv && !sv.err && !sv.args[0].editId && sv.args[0].bookingId === 'B1005' && sv.args[0].agreementNumber === '2027-2001', 'اتسجلت الاتفاقية الجديدة');
  ck(await p.evaluate(() => (NM.rows || []).find(x => x.bookingId === 'B1005').status === 'مؤكد نسك' && NM.n.data.agreementRows.length === 3), 'حالة الحجز بقت «مؤكد نسك» والقائمة اتحدّثت');
  // تنبيه تجاوز الحد
  await p.click('[data-nmnnew]'); await T.wait(1500); await p.click('[data-nmnpick="B1005"]'); await T.wait(800);
  ck(await p.evaluate(() => document.querySelectorAll('[data-nmnpick]').length === 0 && !!document.querySelector('[data-nmnchg]')), 'بعد الاختيار القايمة بتتلم و«غيّر الحجز»');
  await p.click('[data-nmnchg]'); await T.wait(200); await p.click('[data-nmnpick="B1002"]'); await T.wait(1500);
  await p.fill('#nmn_num', '2027-2002'); await p.fill('#nmn_p', '10'); await p.click('[data-nmnfsave]'); await T.wait(400);
  ck(await p.evaluate(() => { const r = document.getElementById('nm_reason'); return !!r && /الحد النظري/.test(r.innerText); }), 'تنبيه تجاوز الحد النظري قبل الحفظ (تنبيه بس)');
  const n0 = T.calls.filter(c => c.fn === 'saveNusukAgreement').length;
  await p.click('[data-nmnforce]'); await T.wait(2500);
  ck(T.calls.filter(c => c.fn === 'saveNusukAgreement').length === n0 + 1, '«احفظ برضه» حفظ');
  // حذف
  await p.click('#nm_main .nm-bk[data-nmnag="0002"]'); await T.wait(800); await p.click('[data-nmndel="0002"]'); await T.wait(300); await p.click('#confirmDialogYes'); await T.wait(2500);
  ck(T.E.sheets.Nusuk_Agreements.find(r => r[0] === '0002')[12] === true, 'حذف الاتفاقية بتأكيد');
  // الفلاتر
  await p.click('[data-nmnflt]'); await T.wait(300); await p.click('[data-nmnfst="مؤكد"]'); await p.click('[data-nmnfok]'); await T.wait(2000);
  const g = T.calls.filter(c => c.fn === 'getNusukGridData').pop();
  ck(g && g.args[3].status === 'مؤكد' && await p.evaluate(() => /فلتر مُفعَّل/.test(document.getElementById('nm_main').innerText)), 'الفلاتر بتتبعت للخادم ويظهر «فلتر مُفعَّل»');
  await p.click('[data-nmnfclr]'); await T.wait(1500);
  // الفترة
  await p.click('[data-nmnp="14"]'); await T.wait(1500);
  ck(await p.evaluate(() => { NM.n.v = 'days'; nmRenderMain(); return document.querySelectorAll('[data-nmnday]').length === 14; }), 'شريحة 14 يوم');
  // من بيانات الحجز
  await p.click('[data-nmbn="B"]'); await T.wait(800);
  await p.evaluate(() => nmDetail('B1004')); await T.wait(1500);
  ck(await p.evaluate(() => { const el = document.getElementById('nm_bnsk'); return !!el && /اتفاقية 2027-1001/.test(el.innerText) && !!el.querySelector('[data-nmnadd="B1004"]'); }), 'بيانات الحجز: اتفاقيات نسك + «＋ اتفاقية نسك على الحجز ده»');
  await p.click('[data-nmnadd="B1004"]'); await T.wait(1500);
  ck(await p.evaluate(() => NMN && NMN.lockBk && NMN.bookingId === 'B1004' && !document.getElementById('nmn_q') && /حجز #B1004/.test(document.querySelector('#nm_sheet .nm-shh').innerText)), 'من الحجز: النموذج والحجز مختار جاهز');
  await p.click('[data-nmnfx]'); await T.wait(800);
  ck(await p.evaluate(() => !NMN && !!document.getElementById('nm_bnsk')), '✕ بيرجّعك لبيانات الحجز');
  await p.evaluate(() => nmDetail('B1003')); await T.wait(800);
  ck(await p.evaluate(() => !document.getElementById('nm_bnsk')), 'حجز في فندق من غير طاقة نسك: مفيش قسم نسك');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (أدمن)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // عرض نسك بس
  T = await start(Object.assign({ browser, seedMore }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('nv'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('N')); await T.wait(2500);
  ck(await p.evaluate(() => document.querySelectorAll('[data-nmnday]').length === 30 && !document.querySelector('[data-nmnnew]')), 'nv: بيشوف الأيام من غير «＋ اتفاقية»');
  await p.evaluate(() => { NM.n.v = 'list'; nmRenderMain(); }); await p.click('#nm_main .nm-bk[data-nmnag="0001"]'); await T.wait(800);
  ck(await p.evaluate(() => !document.querySelector('[data-nmnedit],[data-nmndel]')), 'nv: من غير تعديل ولا حذف');
  await p.evaluate(() => { nmCloseSheet(); NM.scr = 'B'; nmRender(); }); await T.wait(800); await p.evaluate(() => nmDetail('B1004')); await T.wait(1500);
  ck(await p.evaluate(() => { const el = document.getElementById('nm_bnsk'); return !!el && /2027-1001/.test(el.innerText) && !el.querySelector('[data-nmnadd]'); }), 'nv: بيانات الحجز فيها الاتفاقيات من غير زرار الإضافة');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (nv)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
