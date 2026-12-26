// V4.14 — استهلاك التعاقدات: الموبايل (U) والكمبيوتر (نافذة من شاشة العقود) + «فاضي قدام» ← التوافر
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('cu.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E); E.sheets.Permissions_Master.push(['view', 'contracts', true, false, false, false]);
  // ── الموبايل ──
  const B = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), q = B.page;
  await q.evaluate(() => localStorage.setItem('ha_ui_v1', 'new')); await B.login('admin'); await B.wait(2500);
  await q.click('[data-nmbn="M"]'); await B.wait(400);
  ck(await q.evaluate(() => !!document.querySelector('[data-nmgoscr="U"]')), 'الموبايل: «استهلاك التعاقدات» في المزيد');
  await q.click('[data-nmgoscr="U"]'); await B.wait(2500);
  const st = await q.evaluate(() => ({ cards: document.querySelectorAll('.nmcu-c').length, txt: document.getElementById('nm_main').innerText, rows: NM.cu.data.rows.length }));
  ck(st.cards === st.rows && st.rows > 0 && /استهلاك/.test(st.txt) && /تكلفة الفراغ السابق/.test(st.txt) && /إذا لم يُبع المتبقي/.test(st.txt), 'كروت لكل تعاقد + الإجماليات والمبالغ للأدمن (' + st.cards + ')');
  await q.click('[data-nmcuf="فندق الصفا"]'); await B.wait(300);
  ck(await q.evaluate(() => Array.from(document.querySelectorAll('.nmcu-c h4')).every(h => h.innerText === 'فندق الصفا')), 'فلتر الفندق');
  await q.click('[data-nmcus="done"]'); await B.wait(300);
  ck(await q.evaluate(() => /لا توجد تعاقدات مطابقة للفلتر/.test(document.getElementById('nm_main').innerText)), 'فلتر «المنتهية»');
  await q.click('[data-nmcus="all"]'); await B.wait(300);
  const k = await q.evaluate(() => document.querySelector('[data-nmcuav]').dataset.nmcuav);
  await q.click('[data-nmcuav="' + k + '"]'); await B.wait(3000);
  ck(await q.evaluate(() => NM.scr === 'V' && NM.av.hotel === 'فندق الصفا' && NM.av.from === _nmToday_()), '«فاضي قدام» ← التوافر على نفس الفندق من النهارده');
  // ── الكمبيوتر ──
  const A = await start({ browser, env: E }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Contracts_Screen')); await A.wait(1500);
  ck(await p.evaluate(() => /استهلاك التعاقدات/.test(document.getElementById('Contracts_Screen').innerText)), 'الكمبيوتر: زرار في شاشة العقود');
  await p.evaluate(() => openContractUsageModal()); await A.wait(2500);
  const dt = await p.evaluate(() => ({ rows: document.querySelectorAll('#cuBody tbody tr').length, th: Array.from(document.querySelectorAll('#cuBody th')).map(x => x.innerText) }));
  ck(dt.rows === 2 && dt.th.includes('تكلفة الفراغ السابق') && dt.th.includes('الاستهلاك'), 'جدول بكل التعاقدات وأعمدة المبالغ للأدمن');
  await p.selectOption('#cuHotel', 'فندق النور'); await A.wait(300);
  ck(await p.evaluate(() => document.querySelectorAll('#cuBody tbody tr').length === 1 && /فندق النور/.test(document.querySelector('#cuBody tbody').innerText)), 'فلتر الفندق على الكمبيوتر');
  const f0 = E.calls.fetch.length;
  await p.evaluate(() => { window.__xl = null; window.exportReportToDriveExcelClient = (h, r, n) => { window.__xl = { h, r, n }; }; cuDeskExcel(); });
  ck(await p.evaluate(() => window.__xl && window.__xl.r.length === 1 && window.__xl.h.includes('الاستهلاك %')), 'Excel بنفس الصفوف المفلترة');
  // مستخدم من غير المالية
  const C = await start({ browser, env: E }), c = C.page;
  await C.login('view'); await C.wait(2500);
  await c.evaluate(() => { switchScreen('Contracts_Screen'); openContractUsageModal(); }); await C.wait(2500);
  ck(await c.evaluate(() => !Array.from(document.querySelectorAll('#cuBody th')).some(x => /تكلفة/.test(x.innerText)) && Array.from(document.querySelectorAll('#cuBody tbody tr')).every(tr => /فندق النور/.test(tr.innerText))), 'من غير المالية: من غير أعمدة مبالغ، وبفندقه بس');
  ck(A.errors.length + B.errors.length + C.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B.errors, C.errors).slice(0, 2).join(' | '));
  await A.close(); await B.close(); await C.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
