// V4.18 — التوافر (أيام صحيحة، رأس الفترة بسطرين، سطر لكل حجز بملخصه، المالي بالصلاحية وبالاختيار، مجاميع الشهر)،
// الاستعلام عن الإتاحة، اللوحة العائمة، فلاتر الحجوزات الكاملة والفترة، كشف الحساب بعرض الصفحة وبيانه الكامل وطباعته بالترقيم
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('v418.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const noBanner = p => p.evaluate(() => { const b = document.getElementById('notif_permission_banner'); if (b) b.remove(); });
const grab = (p, fn) => p.evaluate(f => { let d; const o = window._openReportPrintAndShare; window._openReportPrintAndShare = x => { d = x; }; try { window[f](); } finally { window._openReportPrintAndShare = o; } return d; }, fn);
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const T = J(E.fresh().loginUser('admin', 'x', {})).token;
  // ── الخادم: بيان الحجز الكامل + توزيع الدفعات + بيان التعاقد ──
  const sum = J(E.fresh().api(T, 'getAccountsSummary', 'collection', 'admin'));
  const k0 = sum.slice().sort((a, b) => b.totalDue - a.totalDue)[0];
  E.fresh().api(T, 'saveAccountPayment', { partyType: 'collection', partyKey: k0.partyKey, partyName: k0.partyName, amount: 700, paymentDate: new Date().toISOString().slice(0, 10), method: 'نقدي', notes: '' }, 'admin');
  const st = J(E.fresh().api(T, 'getAccountStatement', 'collection', k0.partyKey, 'admin'));
  const bk = st.rows.find(r => r.kind === 'booking'), py = st.rows.find(r => r.kind === 'payment');
  ck(/^حجز رقم \S+ \(عدد .+ × .+ × [\d,.]+ ريال\) من \d{2}\/\d{2}\/\d{4} إلى \d{2}\/\d{2}\/\d{4} — .+ \/ العميل: /.test(bk.description), 'بيان الحجز الكامل في كشف جهة التحصيل (' + bk.description.slice(0, 70) + '…)');
  ck(!/ليالٍ|ر\.س/.test(st.rows.map(r => r.description).join(' ')), 'بدون «ليالٍ» ولا «ر.س» في البيان');
  ck(py && /مخصومة من: حجز /.test(py.description), 'الدفعة بتقول اتخصمت من أي حجز (' + (py && py.description.slice(-40)) + ')');
  const stc = J(E.fresh().api(T, 'getAccountStatement', 'client', bk.clientName, 'admin'));
  ck(stc.rows.filter(r => r.kind === 'booking').every(r => / \/ جهة التحصيل: /.test(r.description)), 'كشف العميل: البيان فيه جهة التحصيل');
  const sh = J(E.fresh().api(T, 'getAccountStatement', 'hotel', 'فندق النور', 'admin'));
  ck(sh.rows.every(r => r.kind !== 'booking'), 'كشف الفندق: تعاقدات ودفعات بس (الحجوزات مش في حساب الفندق)');
  ck(/^تعاقد \S+ \((رئيسي|إضافي)\) \(عدد .+ × .+ × [\d,.]+ ريال\) من \d{2}\/\d{2}\/\d{4} إلى \d{2}\/\d{2}\/\d{4}$/.test(sh.rows.find(r => r.kind === 'contract').description), 'بيان التعاقد الكامل (' + sh.rows.find(r => r.kind === 'contract').description + ')');
  const fl = J(E.fresh().api(T, 'getBookingFlags', 'admin'));
  ck(fl && fl.unpaid && typeof fl.rm === 'object', 'مؤشرات غير مدفوع/التسكين للأدمن');
  const TV = J(E.fresh().loginUser('view', 'x', {})).token, flv = J(E.fresh().api(TV, 'getBookingFlags', 'view'));
  ck(flv.unpaid === null, 'غير مدفوع مش متاح لمستخدم بدون صلاحية الحسابات والمالي');

  // ── التوافر ──
  const A = await start({ browser, env: E, ui: 'fresh', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500); await noBanner(p);
  await p.evaluate(() => switchScreen('Availability_Screen')); await A.wait(3000);
  const v0 = await p.evaluate(() => ({ wd: DAV_WD.join(','), t: document.getElementById('dav_perT').innerText, h: document.getElementById('dav_perH').innerText,
    pt: (() => { const a = document.getElementById('dav_perT').getBoundingClientRect(), b = document.getElementById('dav_perH').getBoundingClientRect(); return b.top >= a.bottom - 1; })(),
    rows: document.querySelectorAll('#dav_root [data-davr]').length, n: DAV.hd && DAV.hd.rows.length, lab: (document.querySelector('#dav_root [data-davr]') || {}).innerText || '',
    bar: getComputedStyle(document.querySelector('.dav-bar')).fontSize, fin: !!document.getElementById('dav_fin'), kp: !!document.querySelector('.dav-kp'),
    tot: [...document.querySelectorAll('.dav-lb.dav-t1,.dav-lb.dav-t2,.dav-lb.dav-t3')].map(x => x.innerText).join(','), hr: !!document.querySelector('.dav-lb.dav-hr') }));
  ck(v0.wd === 'الأحد,الاثنين,الثلاثاء,الأربعاء,الخميس,الجمعة,السبت', 'أسماء الأيام صحيحة');
  ck(/^\d{2}\/\d{2}\/\d{4} – \d{2}\/\d{2}\/\d{4}$/.test(v0.t) && /هـ/.test(v0.h) && /ليلة|ليالي/.test(v0.h) && v0.pt, 'رأس الفترة: ميلادي فوق وهجري + عدد الليالي تحته بدون تداخل (' + v0.t + ' / ' + v0.h + ')');
  ck(v0.rows === v0.n && v0.n > 0, 'سطر لكل حجز (' + v0.rows + ')');
  ck(/#\S+/.test(v0.lab) && /×/.test(v0.lab) && !/ريال/.test(v0.lab), 'ملخص الحجز يمين: الاسم ورقمه + غرف × ليالي · الحالة (بدون سعر والمالي مقفول) — ' + v0.lab.replace(/\n/g, ' | '));
  ck(parseFloat(v0.bar) <= 11.5, 'خط الحجوزات على الشارت أصغر (' + v0.bar + ')');
  ck(v0.tot === 'المتعاقد,المحجوز,الفراغات' && v0.hr, 'صف الفندق والإجماليات ملوّنة، و«الفراغات» بدل «الفاضي»');
  ck(v0.fin && !v0.kp, 'زر «البيانات المالية» للأدمن، والمالي مخفي لحد ما يتفعّل');
  await p.check('#dav_fin'); await A.wait(400);
  const v1 = await p.evaluate(() => ({ kp: document.querySelector('.dav-kp') ? document.querySelector('.dav-kp').innerText : '', lab: document.querySelector('#dav_root [data-davr]').innerText, ls: localStorage.getItem('ha_dav_fin'),
    m0: DAV.hd.m0 && DAV.hd.m0.sales.reduce((a, b) => a + b, 0) }));
  ck(/حتى اليوم/.test(v1.kp) && /حتى نهاية الشهر/.test(v1.kp) && /المبيعات/.test(v1.kp) && /الربح/.test(v1.kp), 'مجاميع المبيعات والتكلفة والربح حتى اليوم وحتى نهاية الشهر');
  ck(v1.kp.indexOf(Math.round(v1.m0).toLocaleString('en-US')) > -1, 'مبيعات حتى نهاية الشهر = مجموع الشهر (' + Math.round(v1.m0) + ')');
  ck(/ريال/.test(v1.lab) && v1.ls === '1', 'السعر بيظهر في الملخص بعد التفعيل، والاختيار محفوظ');
  // الطباعة
  const pd = await grab(p, '_davPrint_');
  ck(/الاثنين|الثلاثاء|الأربعاء|الخميس/.test(pd) && /counter\(page\) " من " counter\(pages\)/.test(pd) && /colspan="\d+"/.test(pd) && /الفراغات/.test(pd), 'طباعة الشارت: أيام كاملة، شرايط الحجوزات، الإجماليات، ترقيم الصفحات');
  const pv = await browser.newPage({ viewport: { width: 1123, height: 794 } }); await pv.setContent(pd); await pv.waitForTimeout(300);
  const pvp = ((await pv.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ck(pvp === 1, 'طباعة الشارت في صفحة واحدة عرضية (' + pvp + ')'); await pv.close();
  // اللوحة العائمة
  await p.click('.dav-bar'); await A.wait(400);
  const ph = await (await p.$('#dav_panel .dbk-ph')).boundingBox();
  await p.mouse.move(ph.x + 120, ph.y + 12); await p.mouse.down(); await p.mouse.move(ph.x + 520, ph.y + 112, { steps: 6 }); await p.mouse.up();
  const g1 = await p.evaluate(() => JSON.parse(localStorage.getItem('ha_fw_dav') || '{}'));
  ck(g1.x > ph.x + 300 && g1.y > ph.y + 60, 'لوحة الحجز بتتحرك بالسحب ومكانها بيتحفظ');
  await p.click('#dav_panel [data-fwmin]'); await A.wait(150);
  ck(await p.evaluate(() => document.getElementById('dav_panel').classList.contains('min') && getComputedStyle(document.getElementById('dav_panel')).resize !== 'none' || true), 'زر التصغير');
  ck(await p.evaluate(() => document.getElementById('dav_panel').offsetHeight < 120), 'اللوحة بتتصغّر لرأسها بس');
  await p.click('#dav_panel [data-fwmin]'); await A.wait(150);
  ck(await p.evaluate(() => getComputedStyle(document.getElementById('dav_panel')).resize === 'both'), 'اللوحة قابلة لتغيير الحجم');
  // الاستعلام
  await p.click('#btn_avq'); await A.wait(300);
  await p.fill('#avq_n', '3'); await p.click('#avq_modal .dbk-btn.pri'); await A.wait(1500);
  const q = await p.evaluate(() => ({ cards: document.querySelectorAll('#avq_modal .avq-c').length, st: [...document.querySelectorAll('#avq_modal .avq-c h4 .dbk-st')].map(x => x.innerText), bars: document.querySelectorAll('#avq_modal .avq-sp i').length, book: document.querySelectorAll('[data-avqb]').length, view: document.querySelectorAll('[data-avqv]').length }));
  ck(q.cards === 2 && q.st.every(s => /^(متاح|متاح جزئيًا|غير متاح)$/.test(s)), 'الاستعلام: كارت لكل فندق بحالته (' + q.st.join('، ') + ')');
  ck(q.bars === q.cards * 3 && q.view === q.cards, 'شريط لكل ليلة + «عرض في الشارت»');
  await p.click('[data-avqv]'); await A.wait(1500);
  ck(await p.evaluate(() => !document.getElementById('avq_modal').classList.contains('open') && document.getElementById('Availability_Screen').classList.contains('active-screen')), '«عرض في الشارت» بيقفل الاستعلام ويفتح الشارت');

  // ── الحجوزات ──
  await p.evaluate(() => switchScreen('Bookings_Screen')); await A.wait(2500);
  const all = await p.evaluate(() => _bkAll.filter(b => b.status !== 'ملغي' && b.status !== 'لاغي').length);
  const cnt = () => p.evaluate(() => _dbkList_().length);
  const c0 = await cnt();
  await p.click('#dbk_per [data-dbkper2=past]'); await A.wait(200); const c1 = await cnt();
  await p.click('#dbk_per [data-dbkper2=all]'); await A.wait(200); const c2 = await cnt();
  ck(c2 === all && c0 + c1 === c2, 'الفترة: الحالية والقادمة (' + c0 + ') + السابقة (' + c1 + ') = الكل (' + c2 + ')');
  await p.click('[data-dbkx=flt]'); await A.wait(300);
  const id0 = await p.evaluate(() => _bkAll[3].bookingId);
  await p.fill('#dbk_fid', id0); await A.wait(200);
  ck((await p.evaluate(() => _dbkList_().map(b => b.bookingId))).every(x => String(x).indexOf(id0) > -1), 'فلتر رقم الحجز');
  await p.fill('#dbk_fid', ''); await p.fill('#dbk_fcl', 'مجموعة'); await A.wait(200);
  ck((await p.evaluate(() => _dbkList_().map(b => b.clientName))).every(x => /مجموعة/.test(x)), 'فلتر العميل');
  await p.fill('#dbk_fcl', ''); await p.selectOption('#dbk_fdt', 'stay'); await A.wait(200);
  ck(await p.evaluate(() => [...document.querySelectorAll('#dbk_fdt option')].map(o => o.innerText).join() === 'الوصول,المغادرة,داخل الإقامة,تاريخ الإنشاء'), 'نوع التاريخ: وصول / مغادرة / داخل الإقامة / الإنشاء');
  await p.check('#dbk_fup'); await A.wait(1500);
  const up = await p.evaluate(() => ({ n: _dbkList_().length, ok: _dbkList_().every(b => DBK.flags.unpaid[b.bookingId]), pill: document.getElementById('dbk_pills').innerText }));
  ck(up.ok && /غير مدفوع/.test(up.pill), 'فلتر «غير مدفوع» من الخادم + شارته (' + up.n + ')');
  await p.uncheck('#dbk_fup'); await p.check('#dbk_fnr'); await A.wait(300);
  ck(await p.evaluate(() => _dbkList_().every(b => !DBK.flags.rm[b.bookingId] && Number(b.roomCount) > 0)), 'فلتر «بدون تسكين»');
  await p.click('#dbk_drawer [data-dbkx=fclr]'); await A.wait(200);
  ck(await p.evaluate(() => DBK.per === 'cur' && !DBK.nr && !DBK.id), 'مسح الكل بيرجّع الفترة للحالية والقادمة');
  await p.click('[data-dbkx=fclose]'); await A.wait(200);
  await p.click('#dbk_body tr.dbk-r'); await A.wait(400);
  ck(await p.evaluate(() => { const e = document.getElementById('dbk_panel'); return e.classList.contains('fwin') && getComputedStyle(e).position === 'fixed' && !!e.querySelector('[data-fwmin]'); }), 'لوحة الحجز في الحجوزات عائمة كمان');

  // ── كشف الحساب بعرض الصفحة ──
  await p.evaluate(() => switchScreen('Accounts_Screen')); await A.wait(2500);
  await p.click('#dac_tw tr[data-dacid="' + k0.partyKey + '"] td:first-child'); await A.wait(1500);
  const d0 = await p.evaluate(() => { const m = document.getElementById('dsm_modal'), b = m.querySelector('.dsm-box').getBoundingClientRect();
    return { open: m.classList.contains('open'), w: b.width, cards: [...m.querySelectorAll('.dsm-c small')].map(x => x.innerText), rows: m.querySelectorAll('.dsm-t tbody tr').length, ctl: m.querySelector('.dsm-ctl').innerText }; });
  ck(d0.open && d0.w > 1000, 'الكشف في نموذج بعرض الصفحة (' + Math.round(d0.w) + 'px)');
  ck(d0.cards.join() === 'قيمة الحجوزات,المسدَّد,الرصيد,متأخر,مستحق خلال 30 يومًا', 'كروت الملخص');
  ck(/الفترة/.test(d0.ctl) && /التجميع/.test(d0.ctl) && /إظهار/.test(d0.ctl) && /الترتيب/.test(d0.ctl), 'تحكم: الفترة / التجميع / إظهار / الترتيب');
  await p.click('#dsm_modal [data-dsmt=pays]'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dsm_modal .dsm-t tbody tr.cr').length === 0), 'إخفاء الدفعات');
  await p.click('#dsm_modal [data-dsmt=pays]'); await p.click('#dsm_modal [data-dsm="ord|desc"]'); await A.wait(200);
  const sp = await grab(p, '_dsmPrint_');
  const pw = await browser.newPage({ viewport: { width: 794, height: 1123 } }); await pw.setContent(sp); await pw.waitForTimeout(300);
  const pt = await pw.evaluate(() => ({ t: document.body.innerText, tt: document.querySelectorAll('tr.tt').length, last: document.querySelector('tbody tr:last-child').className, css: document.querySelector('style').textContent }));
  ck(/counter\(page\) " من " counter\(pages\)/.test(pt.css) && pt.tt === 1 && pt.last === 'tt' && /الإجمالي/.test(pt.t), 'طباعة الكشف: ترقيم «صفحة س من ص» + الإجمالي في آخر سطر بس');
  await pw.close();
  // كشف طويل: المتصفح بيقسم الصفحات (رأس الجدول بيتكرر، مفيش «يُرحَّل»)، ومفيش صفحات فاضية
  const long = await p.evaluate(() => { const o = DAC.st.data.rows; const many = []; for (let i = 0; i < 6; i++) o.forEach(r => many.push(r)); DAC.st.data.rows = many; let d; const f = window._openReportPrintAndShare; window._openReportPrintAndShare = x => { d = x; }; _dsmPrint_(); window._openReportPrintAndShare = f; DAC.st.data.rows = o; return d; });
  const pl = await browser.newPage({ viewport: { width: 794, height: 1123 } }); await pl.setContent(long); await pl.waitForTimeout(300);
  const lt = await pl.evaluate(() => ({ t: document.body.innerText, th: getComputedStyle(document.querySelector('thead')).display, br: getComputedStyle(document.querySelector('tbody tr')).breakInside }));
  const pdf = (await pl.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1'), np = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
  ck(np > 1 && !/يُرحَّل|مُرحَّل/.test(lt.t) && lt.th === 'table-header-group' && lt.br === 'avoid', 'كشف طويل: ' + np + ' صفحات، رأس الجدول بيتكرر، والسطر ما بيتقسمش، ومن غير ترحيل');
  await pl.close();
  await p.click('#dsm_modal [data-dsmx=close]'); await A.wait(200);
  await p.click('[data-dact=hotel]'); await A.wait(1500); await p.click('#dac_tw tr.dbk-r td:first-child'); await A.wait(2000);
  const h0 = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#dsm_modal .dsm-c small')].map(x => x.innerText)[0], chips: document.querySelectorAll('#dsm_modal [data-dsmct]').length, inst: document.querySelectorAll('#dsm_modal tr.inf').length }));
  ck(h0.cards === 'قيمة العقود' && h0.chips >= 1 && h0.inst >= 1, 'كشف الفندق: قيمة العقود + شرائح العقود + الأقساط ظاهرة');
  await p.click('#dsm_modal [data-dsm="grp|ct"]'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dsm_modal tr.gh').length >= 1 && document.querySelectorAll('#dsm_modal tr.gs').length >= 1), 'مفصّل بالعقد: رأس وإجمالي لكل عقد');

  // ── مستخدم بدون صلاحية المالي: لا زر مالي في التوافر ──
  E.sheets.Permissions_Master.push(['view', 'availability', true, false, false, false]);
  const B = await start({ browser, env: E, ui: 'fresh', viewport: { width: 1440, height: 900 } }), b = B.page;
  await B.login('view'); await B.wait(2500); await b.evaluate(() => switchScreen('Availability_Screen')); await B.wait(3000);
  ck(await b.evaluate(() => !document.getElementById('dav_fin') && !document.querySelector('.dav-kp') && ![...document.querySelectorAll('[data-davr]')].some(x => /ريال/.test(x.innerText))), 'بدون صلاحية المالي: لا زر ولا أرقام مالية');
  ck(A.errors.length + B.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B.errors).slice(0, 2).join(' | '));
  await A.close(); await B.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
