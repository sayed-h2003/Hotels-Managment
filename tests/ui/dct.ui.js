// V4.17 — شاشة التعاقدات للكمبيوتر بالتصميم الجديد: الأرقام كفلاتر، التجميع بالفندق والإضافي تحت الرئيسي، الاستهلاك من الخادم،
// لوحة التعاقد وشريط الأسابيع، تنبيه «بتخلص قريب واستهلاكها ضعيف»، الخط الزمني، الطباعة، الصلاحيات، والرجوع للشكل القديم
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('dct.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const T = J(E.fresh().loginUser('admin', 'x', {})).token;
  const sv = c => J(E.fresh().api(T, 'saveContract', Object.assign({ contractingParty: 'مورد تجريبي', city: 'مكة', notes: '', nusukCapacity: 0 }, c), 'admin'));
  sv({ hotelName: 'فندق النور', startDate: iso(-10), endDate: iso(12), roomCount: 5, roomPrice: 120, contractType: 'إضافي', parentContractId: 'K1' });
  sv({ hotelName: 'فندق الصفا', startDate: iso(-30), endDate: iso(8), roomCount: 6, roomPrice: 90, contractType: 'رئيسي', parentContractId: '' }); // بيخلص قريب واستهلاكه ضعيف
  sv({ hotelName: 'فندق الصفا', startDate: iso(40), endDate: iso(70), roomCount: 4, roomPrice: 95, contractType: 'رئيسي', parentContractId: '' }); // لسه ما بدأش
  const A = await start({ browser, env: E, ui: 'dct', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Contracts_Screen')); await A.wait(3000);
  const s0 = await p.evaluate(() => ({ on: document.getElementById('Contracts_Screen').classList.contains('dct-on'), oldHidden: !document.getElementById('contractsTable').offsetParent,
    groups: [...document.querySelectorAll('#dct_tw tr.dbk-g')].map(t => t.innerText.split(' · ')[0]), rows: [...document.querySelectorAll('#dct_tw tr.dbk-r')].map(r => r.dataset.dctid),
    kpi: Object.fromEntries([...document.querySelectorAll('[data-dctk]')].filter(b => b.classList.contains('dbk-kpi')).map(b => [b.dataset.dctk, +b.querySelector('b').innerText])), alert: document.getElementById('dct_alert').innerText,
    th: [...document.querySelectorAll('#dct_tw th')].map(t => t.innerText), all: _contractsCache.length }));
  ck(s0.on && s0.oldHidden, 'الشكل الجديد هو الأساسي على الكمبيوتر، والقديم مستخبي');
  ck(s0.groups.length === 2 && s0.rows.length === s0.all - 1, 'متجمّع بالفندق والإضافي مستخبي تحت الرئيسي (' + s0.groups.join('، ') + ')');
  ck(s0.kpi.a === 4 && s0.kpi.e === 2 && s0.kpi.s === 1, 'الأرقام: سارية ' + s0.kpi.a + '، بتخلص قريب ' + s0.kpi.e + '، لسه ما بدأتش ' + s0.kpi.s);
  ck(/1 تعاقد/.test(s0.alert) && /فندق الصفا/.test(s0.alert), 'تنبيه «بتخلص خلال 15 يوم واستهلاكهم ضعيف» ظاهر');
  ck(s0.th.some(t => /القيمة/.test(t)), 'عمود القيمة ظاهر للأدمن');
  // الاستهلاك = الخادم
  const u = J(E.fresh().api(T, 'getContractUsageReport', 'admin')).rows.filter(r => r.id === 'K1')[0];
  const k1 = await p.evaluate(() => document.querySelector('#dct_tw tr[data-dctid="K1"]').innerText);
  ck(k1.indexOf(u.usage + '%') > -1 && k1.indexOf(u.emptyFuture.toLocaleString('en-US')) > -1, 'استهلاك K1 والفاضي الجاي مطابقين للخادم (' + u.usage + '%)');
  // فتح الإضافي
  await p.click('[data-dctt="K1"]'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dct_tw tr.dct-sub').length === 1), 'السهم بيفتح الإضافي تحت الرئيسي');
  // الرقم كفلتر + التنبيه
  await p.click('.dbk-kpi[data-dctk="s"]'); await A.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('#dct_tw tr.dbk-r').length === 1), 'الضغط على «لسه ما بدأتش» بيفلتر');
  await p.click('.dbk-kpi[data-dctk="s"]'); await p.click('#dct_alert [data-dctk="low"]'); await A.wait(200);
  ck(await p.evaluate(() => { const r = [...document.querySelectorAll('#dct_tw tr.dbk-r')]; return r.length === 1 && /فندق الصفا/.test(r[0].innerText); }), '«اعرضها» بيعرض التعاقدات اللي هتخلص واستهلاكها ضعيف');
  await p.click('#dct_alert [data-dctk="low"]'); await A.wait(200);
  // البحث
  await p.fill('#dct_q', 'K2'); await A.wait(200);
  ck(await p.evaluate(() => [...document.querySelectorAll('#dct_tw tr.dbk-r')].map(r => r.dataset.dctid).join() === 'K2'), 'البحث برقم العقد');
  await p.fill('#dct_q', ''); await A.wait(200);
  // اللوحة + الأسابيع
  await p.click('#dct_tw tr[data-dctid="K1"] td:nth-child(3)'); await A.wait(1500);
  const pn = await p.evaluate(() => ({ po: document.getElementById('dct_wrap').classList.contains('po'), t: document.getElementById('dct_panel').innerText, wk: document.querySelectorAll('#dct_panel .dct-wk').length, acts: [...document.querySelectorAll('#dct_panel .dbk-pa [data-dcta]')].map(b => b.dataset.dcta) }));
  ck(pn.po && /الاستهلاك/.test(pn.t) && /الإضافي/.test(pn.t) && /المدفوع للفندق/.test(pn.t), 'لوحة التعاقد بالاستهلاك والإضافي والدفعات');
  ck(pn.wk === u.weeks.length && pn.wk >= 12, 'شريط الأسابيع: مربع لكل أسبوع (' + pn.wk + ')');
  ck(['e', 'x', 'av', 'bk', 'u', 'pay'].every(a => pn.acts.indexOf(a) > -1), 'أزرار اللوحة: تعديل، إضافي، التوافر، حجوزاته، الاستهلاك، الدفعات');
  const w3 = await p.evaluate(() => document.querySelectorAll('#dct_panel .dct-wk')[3].dataset.dctw);
  await p.evaluate(() => { localStorage.setItem('ha_dav_ui', 'new'); });
  await p.click('#dct_panel .dct-wk >> nth=3'); await A.wait(2500);
  ck(await p.evaluate(w => document.getElementById('Availability_Screen').classList.contains('active-screen') && DAV.from === w && DAV.hotel === 'فندق النور', w3), 'الضغط على أسبوع بيفتح التوافر من الأسبوع ده للفندق ده');
  await p.evaluate(() => switchScreen('Contracts_Screen')); await A.wait(1500);
  await p.click('#dct_panel [data-dcta="e"]'); await A.wait(800);
  ck(await p.evaluate(() => document.getElementById('Contract_Modal').classList.contains('open')), '«تعديل» بيفتح نافذة التعاقد');
  await p.evaluate(() => closeContractModal());
  await p.keyboard.press('Escape'); await A.wait(200);
  ck(await p.evaluate(() => !DCT.sel), 'Esc بيقفل اللوحة');
  // الخط الزمني
  await p.click('[data-dctv="g"]'); await A.wait(300);
  const g = await p.evaluate(() => ({ bars: document.querySelectorAll('.dct-gb').length, today: !!document.querySelector('.dct-today'), hotels: [...document.querySelectorAll('.dct-gm > b')].map(b => b.innerText) }));
  ck(g.bars === s0.all && g.today && g.hotels.length === 2, 'الخط الزمني: شريط لكل تعاقد وخط النهارده (' + g.bars + ')');
  await p.click('.dct-gb[data-dctid="K2"]'); await A.wait(300);
  ck(await p.evaluate(() => DCT.sel === 'K2'), 'الضغط على الشريط بيفتح لوحة التعاقد');
  await p.click('[data-dctv="t"]'); await A.wait(200);
  // الطباعة
  const pd = await p.evaluate(() => { let h = ''; window._openReportPrintAndShare = function(x) { h = x; }; _dctPrint_(); return h; });
  ck(/A4 landscape/.test(pd) && /فندق النور/.test(pd) && /القيمة/.test(pd), 'الطباعة A4 بالعرض بكل التعاقدات المعروضة');
  // الرجوع للقديم
  await p.click('[data-dctx="old"]'); await A.wait(800);
  const od = await p.evaluate(() => ({ on: document.getElementById('Contracts_Screen').classList.contains('dct-on'), ls: localStorage.getItem('ha_dct_ui'), back: getComputedStyle(document.getElementById('dct_back_new')).display !== 'none', tb: !!document.getElementById('contractsTable').offsetParent }));
  ck(!od.on && od.ls === 'old' && od.back && od.tb, '«الشكل القديم» بيرجّع الشاشة القديمة وبيحفظ الاختيار');
  await p.click('#dct_back_new'); await A.wait(800);
  ck(await p.evaluate(() => document.getElementById('Contracts_Screen').classList.contains('dct-on')), '«✨ الشكل الجديد» بيرجّع الجديد');
  // صلاحيات: متابعة بفندق النور بس، عرض بس ومن غير مالية
  E.sheets.Permissions_Master.push(['view', 'contracts', true, false, false, false]);
  const B2 = await start({ browser, env: E, ui: 'dct', viewport: { width: 1440, height: 900 } }), q = B2.page;
  await B2.login('view'); await B2.wait(2500); await q.evaluate(() => switchScreen('Contracts_Screen')); await B2.wait(3000);
  const pr = await q.evaluate(() => ({ on: DCT.on, hotels: [...new Set(_dctRows_().map(r => r.c.hotelName))], th: [...document.querySelectorAll('#dct_tw th')].map(t => t.innerText), add: getComputedStyle(document.getElementById('dct_add')).display !== 'none',
    edit: !!document.querySelector('#dct_tw [data-dcta="e"]'), plus: !!document.querySelector('#dct_tw [data-dcta="x"]') }));
  ck(pr.on && pr.hotels.length === 1 && pr.hotels[0] === 'فندق النور', 'كل مستخدم بيشوف فنادقه بس (' + pr.hotels.join('، ') + ')');
  ck(!pr.th.some(t => /القيمة/.test(t)), 'من غير صلاحية المالية: مفيش عمود قيمة');
  ck(!pr.add && !pr.edit && !pr.plus, 'من غير صلاحية: مفيش «تعاقد جديد» ولا تعديل ولا إضافي');
  await q.click('#dct_tw tr[data-dctid="K1"] td:nth-child(3)'); await B2.wait(500);
  const pp = await q.evaluate(() => ({ t: document.getElementById('dct_panel').innerText, acts: [...document.querySelectorAll('#dct_panel .dbk-pa [data-dcta]')].map(b => b.dataset.dcta) }));
  ck(!/القيمة|المدفوع|سعر الليلة/.test(pp.t) && pp.acts.indexOf('pay') < 0 && pp.acts.indexOf('e') < 0, 'اللوحة من غير أرقام مالية ولا دفعات ولا تعديل');
  // الموبايل مش متأثر
  const M = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), m = M.page;
  await M.login('admin'); await M.wait(2500); await m.evaluate(() => switchScreen('Contracts_Screen')); await M.wait(1500);
  ck(await m.evaluate(() => !document.getElementById('Contracts_Screen').classList.contains('dct-on')), 'الموبايل ما اتأثرش');
  ck(A.errors.length + B2.errors.length + M.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B2.errors, M.errors).slice(0, 2).join(' | '));
  await A.close(); await B2.close(); await M.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
