// V4.17 — شاشة الحسابات للكمبيوتر بالتصميم الجديد: التبويبات، الأرقام كفلاتر، أعمار الديون، فلتر الفترة السريع للشاشة وللكشف (منفصلين)
// بأرقام لاتيني dd/mm/yyyy + تقويم + ميلادي وهجري، كشف الحساب في اللوحة، الدفعة بمعاينة التوزيع، تذكير واتساب، الصلاحيات، والرجوع للقديم
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('dac.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dmy = s => s.split('-').reverse().join('/');
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const T = J(E.fresh().loginUser('admin', 'x', {})).token;
  const S0 = J(E.fresh().api(T, 'getAccountsSummary', 'collection', 'admin'));
  const A = await start({ browser, env: E, ui: 'dac', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Accounts_Screen')); await A.wait(2500);
  const s0 = await p.evaluate(() => ({ on: document.getElementById('Accounts_Screen').classList.contains('dac-on'), oldHidden: !document.getElementById('acc_tab_collection').offsetParent,
    tabs: [...document.querySelectorAll('[data-dact]')].map(b => b.dataset.dact), rows: [...document.querySelectorAll('#dac_tw tr.dbk-r')].map(r => r.dataset.dacid),
    kpi: [...document.querySelectorAll('#dac_kpis .dbk-kpi b')].map(b => b.innerText), age: document.getElementById('dac_age').innerText, sub: document.getElementById('dac_sub').innerText }));
  ck(s0.on && s0.oldHidden, 'الشكل الجديد هو الأساسي على الكمبيوتر، والقديم مستخبي');
  ck(s0.tabs.join() === 'collection,client,hotel', 'تبويبات: جهات التحصيل / العملاء / الفنادق (للأدمن)');
  ck(s0.rows.length === S0.length, 'صف لكل جهة تحصيل (' + s0.rows.length + ')');
  const bal = S0.reduce((t, r) => t + Math.max(0, r.balance), 0);
  ck(s0.kpi[0] === Math.round(bal).toLocaleString('en-US'), 'الرصيد المستحق = الخادم (' + s0.kpi[0] + ')');
  ck(/أعمار الديون/.test(s0.age) && /غير مستحق بعد/.test(s0.age), 'شريط أعمار الديون ظاهر');
  ck(/\d{2}\/\d{2}\/\d{4}/.test(s0.sub) && /هـ/.test(s0.sub), 'تاريخ النهارده ميلادي + هجري فوق (' + s0.sub + ')');
  // أعمار الديون: مجموع الأعمار = الرصيد
  const ag = S0.map(r => r.age ? r.age.f + r.age.a + r.age.b + r.age.c : 0).reduce((a, b) => a + b, 0);
  ck(Math.abs(ag - bal) < 1, 'مجموع أعمار الديون = الرصيد المستحق');
  // فلتر من الأعمار
  const od = S0.filter(r => r.age && r.age.a > 0).length;
  await p.click('#dac_age .dac-lg [data-dacs="a"]'); await A.wait(200);
  ck(await p.evaluate(n => document.querySelectorAll('#dac_tw tr.dbk-r').length === n && !!document.querySelector('#dac_pills .dbk-pill'), od), 'الضغط على «متأخر أقل من 30 يوم» بيفلتر وبيظهر شارة الفلتر');
  await p.click('#dac_pills [data-dacs]'); await A.wait(200);
  // فلتر الفترة السريع (الشاشة)
  await p.click('[data-dacq="dacf|today"]'); await A.wait(1500);
  const t1 = await p.evaluate(() => ({ r: _dacRange_(DAC.f), foot: document.querySelector('#dac_tw .dbk-foot').innerText, age: document.getElementById('dac_age').innerText }));
  ck(t1.r.from === '' && t1.r.to === iso(0) && /من البداية إلى/.test(t1.foot), '«حتى اليوم» = من البداية إلى اليوم');
  ck(/بدون فلتر الفترة/.test(t1.age), 'أعمار الديون بتقول إنها محتاجة كل الفترات');
  await p.click('[data-dacq="dacf|custom"]'); await A.wait(200);
  ck(await p.evaluate(() => !!document.getElementById('dacf_from_disp') && !!document.getElementById('dacf_to_disp') && document.querySelectorAll('#dac_rg .dbk-date button').length >= 2), 'فترة: حقلين من/لـ بزرار تقويم');
  const f1 = iso(3);
  await p.click('#dacf_from_disp'); await p.keyboard.type(dmy(f1).replace(/\//g, '')); await A.wait(1500);
  const c1 = await p.evaluate(() => ({ f: DAC.f.from, to: DAC.f.to, v: document.getElementById('dacf_from_disp').value, h: document.getElementById('dacf_from_h').innerText, rows: document.querySelectorAll('#dac_tw tr.dbk-r').length, due: DAC.data.collection.reduce((t, r) => t + r.totalDue, 0) }));
  const S1 = J(E.fresh().api(T, 'getAccountsSummary', 'collection', 'admin', '', f1, ''));
  ck(c1.f === f1 && c1.to === '' && c1.v === dmy(f1), 'الكتابة بالأرقام بس بتتحول dd/mm/yyyy (' + c1.v + ') وفترة مفتوحة النهاية');
  ck(/\d{2}\/\d{2}\/\d{4}/.test(c1.h) && /هـ/.test(c1.h) && !/[٠-٩]/.test(c1.h), 'تحت الحقل: اليوم + الميلادي + الهجري بأرقام لاتيني (' + c1.h + ')');
  ck(Math.abs(c1.due - S1.reduce((t, r) => t + r.totalDue, 0)) < 0.01, 'الملخص بالفترة مطابق للخادم');
  // تقويم
  await p.click('#dac_rg .dac-rgf label:nth-child(2) .dbk-date button'); await A.wait(400);
  ck(await p.evaluate(() => { const d = document.getElementById('globalDatePickerPopup'); return !!(d && (d.classList.contains('open') || getComputedStyle(d).display !== 'none')); }), 'زرار 📅 بيفتح التقويم');
  await p.evaluate(() => { try { closeDatePicker(); } catch (e) {} });
  await p.click('[data-dacq="dacf|all"]'); await A.wait(1500);
  // كشف الحساب: الضغط على الجهة بيفتح الكشف بعرض الصفحة (#dsm_modal) + اللوحة الجانبية وراه
  const k0 = S0.slice().sort((a, b) => b.balance - a.balance)[0];
  await p.click('#dac_tw tr[data-dacid="' + k0.partyKey + '"] td:first-child'); await A.wait(1500);
  const st0 = J(E.fresh().api(T, 'getAccountStatement', 'collection', k0.partyKey, 'admin'));
  const LED = '#dsm_modal.open .dsm-t tbody tr:not(.gh):not(.gs):not(.inf)';
  const pn = await p.evaluate(L => ({ po: document.getElementById('dac_wrap').classList.contains('po'), open: document.getElementById('dsm_modal').classList.contains('open'), led: document.querySelectorAll(L).length, tabs: [...document.querySelectorAll('[data-dacpt]')].map(b => b.dataset.dacpt), foot: (document.querySelector('#dsm_modal .dsm-t tfoot') || {}).innerText || '', sf: DAC.st.f.q }), LED);
  const stBal = st0.rows.reduce((t, r) => t + (Number(r.debit) || 0) - (Number(r.credit) || 0), 0);
  ck(!pn.po && pn.open && pn.led === st0.rows.length && /الإجمالي/.test(pn.foot) && pn.foot.indexOf(Math.round(stBal).toLocaleString('en-US')) > -1, 'كشف الحساب بعرض الصفحة بكل الحركة والإجمالي (' + pn.led + ' سطر)');
  ck(pn.tabs.length === 0 && await p.evaluate(() => document.getElementById('dac_panel').innerHTML === ''), 'مفيش لوحة صغيرة جنب الكشف (V4.19)');
  // فلتر الكشف منفصل عن الشاشة
  await p.click('[data-dacq="dacs|custom"]'); await A.wait(200);
  const sTo = iso(2);
  await p.click('#dacs_to_disp'); await p.keyboard.type(dmy(sTo)); await A.wait(1500);
  const st1 = J(E.fresh().api(T, 'getAccountStatement', 'collection', k0.partyKey, 'admin', '', '', sTo));
  const sp = await p.evaluate(L => ({ led: document.querySelectorAll(L).length, scr: DAC.f.q, st: DAC.st.f.to, h: (document.getElementById('dacs_to_h') || {}).innerText }), LED);
  ck(sp.led === Math.max(1, st1.rows.length) && sp.scr === 'all' && sp.st === sTo, 'فلتر الكشف (مفتوح البداية إلى ' + dmy(sTo) + ') منفصل عن فلتر الشاشة (' + sp.led + ' سطر)');
  ck(/هـ/.test(sp.h || ''), 'حقل الكشف كمان بيظهر الهجري');
  await p.click('[data-dacq="dacs|all"]'); await A.wait(1200);
  // الدفعة من زرار «＋ دفعة» في الكشف: نموذج جانبي جوه الكشف نفسه
  await p.click('#dsm_modal [data-dsmx="pay"]'); await A.wait(300);
  ck(await p.evaluate(() => document.getElementById('dsm_modal').classList.contains('open') && !!document.querySelector('#dsm_modal .dsm-side #dsmp_amt')), '«＋ دفعة» بيفتح النموذج جوه الكشف');
  const pv = await p.evaluate(() => ({ dt: document.getElementById('dsmp_date_disp').value, h: document.getElementById('dsmp_date_h').innerText, ch: document.querySelectorAll('#dsm_modal [data-dsmx^="amt|"]').length }));
  ck(pv.ch === 2, 'اختصارات المبلغ: الرصيد كاملًا / النصف');
  ck(pv.dt === dmy(iso(0)) && /هـ/.test(pv.h), 'تاريخ الدفعة اليوم dd/mm/yyyy + هجري');
  await p.fill('#dsmp_amt', '1000'); await p.click('#dsm_modal [data-dsmx="psave"]'); await A.wait(2500);
  const S2 = J(E.fresh().api(T, 'getAccountsSummary', 'collection', 'admin')).filter(r => r.partyKey === k0.partyKey)[0];
  ck(Math.abs(S2.totalPaid - k0.totalPaid - 1000) < 0.01, 'الدفعة اتسجلت على الخادم (+1,000)');
  const af = await p.evaluate(k => ({ side: !!document.querySelector('#dsm_modal .dsm-side'), open: DSM.open, row: document.querySelector('#dac_tw tr[data-dacid="' + k + '"]').innerText }), k0.partyKey);
  ck(af.open && !af.side && af.row.indexOf(Math.round(S2.balance).toLocaleString('en-US')) > -1, 'الجدول اتحدث بالرصيد الجديد والكشف لسه مفتوح');
  // الإيصالات: 📎 في سطر الدفعة
  ck(await p.evaluate(() => document.querySelectorAll('#dsm_modal [data-dsma^="att|"]').length >= 1), 'سطر الدفعة فيه زرار 📎 الإيصالات');
  // واتساب
  await p.click('#dsm_modal [data-dsmx="wa"]'); await A.wait(300);
  const wa = await p.evaluate(() => document.getElementById('dac_wa_t').innerText);
  ck(/رصيدكم المستحق/.test(wa) && wa.indexOf(Math.round(S2.balance).toLocaleString('en-US')) > -1 && /• حجز/.test(wa), 'رسالة واتساب فيها الرصيد والحجوزات المفتوحة');
  await p.click('#dsm_modal [data-dsmx="sclose"]'); await A.wait(200);
  // طباعة الكشف
  const pd = await p.evaluate(() => { let h = ''; const o = window._openReportPrintAndShare; window._openReportPrintAndShare = function(x) { h = x; }; _dsmPrint_(); window._openReportPrintAndShare = o; return h; });
  ck(/كشف حساب/.test(pd) && /الرصيد/.test(pd), 'طباعة كشف الحساب');
  await p.click('#dsm_modal [data-dsmx="close"]'); await A.wait(300);
  // الفنادق
  await p.click('[data-dact="hotel"]'); await A.wait(1500);
  await p.click('#dac_tw tr.dbk-r td:first-child'); await A.wait(2000);
  ck(await p.evaluate(() => document.getElementById('dsm_modal').classList.contains('open') && document.querySelectorAll('#dsm_modal [data-dsmct]').length >= 1), 'كشف الفندق بعرض الصفحة فيه اختيار العقود');
  ck(await p.evaluate(() => document.querySelectorAll('#dsm_modal tr.inf').length >= 1), 'أقساط الفندق ظاهرة في الكشف');
  await p.click('#dsm_modal [data-dsmx="pay"]'); await A.wait(500);
  ck(await p.evaluate(() => !!document.getElementById('dsmp_c') && document.getElementById('dsmp_c').options.length >= 1 && !!document.getElementById('dsmp_i')), 'دفعة الفندق: اختيار التعاقد والقسط');
  await p.keyboard.press('Escape'); await A.wait(200); await p.keyboard.press('Escape'); await A.wait(200);
  // الرجوع للقديم
  await p.click('[data-dacx="old"]'); await A.wait(1000);
  const ol = await p.evaluate(() => ({ on: document.getElementById('Accounts_Screen').classList.contains('dac-on'), ls: localStorage.getItem('ha_dac_ui'), back: getComputedStyle(document.getElementById('dac_back_new')).display !== 'none' }));
  ck(!ol.on && ol.ls === 'old' && ol.back, '«الشكل القديم» بيرجّع الشاشة القديمة وبيحفظ الاختيار');
  await p.click('#dac_back_new'); await A.wait(1000);
  ck(await p.evaluate(() => document.getElementById('Accounts_Screen').classList.contains('dac-on')), '«✨ الشكل الجديد» بيرجّع الجديد');
  // صلاحيات: view = حسابات عرض بس، فندق النور بس، من غير مالية
  E.sheets.Permissions_Master.push(['view', 'accounts', true, false, false, false]);
  const B2 = await start({ browser, env: E, ui: 'dac', viewport: { width: 1440, height: 900 } }), q = B2.page;
  await B2.login('view'); await B2.wait(2500); await q.evaluate(() => switchScreen('Accounts_Screen')); await B2.wait(2500);
  const pr = await q.evaluate(() => ({ on: DAC.on, tabs: [...document.querySelectorAll('[data-dact]')].map(b => b.dataset.dact), pay: !!document.querySelector('#dac_tw [data-dacp]'), n: document.querySelectorAll('#dac_tw tr.dbk-r').length }));
  const Vt = J(E.fresh().loginUser('view', 'x', {})).token, SV = J(E.fresh().api(Vt, 'getAccountsSummary', 'collection', 'view'));
  ck(pr.on && pr.tabs.join() === 'collection,client', 'من غير صلاحية المالية: مفيش تبويب الفنادق');
  ck(!pr.pay, 'من غير صلاحية الإضافة: مفيش زرار دفعة');
  await q.click('#dac_tw tr.dbk-r td:first-child'); await B2.wait(2000);
  ck(await q.evaluate(() => DSM.open && !document.querySelector('#dsm_modal [data-dsmx=pay]') && !document.querySelector('#dsm_modal [data-dsma^="edit|"]') && !document.querySelector('#dsm_modal [data-dsma^="del|"]')), 'مستخدم عرض بس: الكشف من غير دفعة ولا تعديل ولا حذف');
  await q.keyboard.press('Escape'); await B2.wait(200);
  ck(pr.n === SV.length, 'الأرقام من الخادم بفنادق المستخدم بس (' + pr.n + ')');
  // الموبايل مش متأثر
  const M = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), m = M.page;
  await M.login('admin'); await M.wait(2500); await m.evaluate(() => switchScreen('Accounts_Screen')); await M.wait(1500);
  ck(await m.evaluate(() => !document.getElementById('Accounts_Screen').classList.contains('dac-on')), 'الموبايل ما اتأثرش');
  ck(A.errors.length + B2.errors.length + M.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B2.errors, M.errors).slice(0, 2).join(' | '));
  await A.close(); await B2.close(); await M.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
