// V4.19 — كل التعامل من شاشة كشف الحساب (بدون اللوحة الصغيرة): دفعة جديدة/مزدوجة، تعديل، حذف، إيصالات، تذكير، دفعة الفندق
// + طباعة: اللوجو كامل، والصفحات بارتفاع ثابت (الترقيم في نفس المكان)، ومفيش صفحة بتفيض على اللي بعدها
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('v419.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const noBanner = p => p.evaluate(() => { const b = document.getElementById('notif_permission_banner'); if (b) b.remove(); });
const LOGO = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><rect width="300" height="100" fill="#1a3d2b"/></svg>').toString('base64');
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const T = J(E.fresh().loginUser('admin', 'x', {})).token;
  const sum = J(E.fresh().api(T, 'getAccountsSummary', 'collection', 'admin'));
  const k0 = sum.slice().sort((a, b) => b.totalDue - a.totalDue)[0];
  const A = await start({ browser, env: E, ui: 'fresh', viewport: { width: 1440, height: 900 } }), p = A.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await A.login('admin'); await A.wait(2500); await noBanner(p);
  await p.evaluate(() => switchScreen('Accounts_Screen')); await A.wait(2500);
  const rowsOf = () => p.evaluate(() => [...document.querySelectorAll('#dsm_modal .dsm-t tbody tr')].map(t => t.innerText.replace(/\s+/g, ' ')));
  const waitSt = async () => { for (let i = 0; i < 30; i++) { await A.wait(200); if (await p.evaluate(() => DSM.open && DAC.st && !!DAC.st.data && !document.querySelector('#dsm_modal .dsm-side'))) break; } await A.wait(300); };

  // ── فتح الكشف: مفيش لوحة جانبية ──
  await p.click('#dac_tw tr[data-dacid="' + k0.partyKey + '"] td:first-child'); await waitSt();
  ck(await p.evaluate(() => DSM.open && !document.getElementById('dac_wrap').classList.contains('po') && document.getElementById('dac_panel').innerHTML === ''), 'الكشف بيفتح لوحده — من غير اللوحة الصغيرة');
  ck(await p.evaluate(() => !document.querySelector('#dsm_modal [data-dsmx=full]')), 'مفيش زرار «الكشف التفصيلي» (كل حاجة هنا)');

  // ── دفعة جديدة من الكشف ──
  await p.click('#dsm_modal [data-dsmx=pay]'); await A.wait(300);
  ck(await p.evaluate(() => DSM.open && !!document.querySelector('#dsm_modal .dsm-side #dsmp_amt') && document.activeElement && document.activeElement.id === 'dsmp_amt'), '«＋ دفعة» بيفتح نموذج جوه الكشف (مش اللوحة الصغيرة)');
  await p.click('#dsm_modal [data-dsmx=psave]'); await A.wait(200);
  ck(/أدخل مبلغ الدفعة/.test(await p.evaluate(() => (document.querySelector('#dsm_modal .dsm-err') || {}).innerText || '')), 'بدون مبلغ ⇒ رسالة خطأ في النموذج');
  await p.fill('#dsmp_amt', '1234'); await p.fill('#dsmp_n', 'تحويل اختبار V419');
  await p.click('#dsm_modal [data-dsmt=notes]'); await A.wait(200); // إعادة الرسم ما بتضيّعش المكتوب
  ck(await p.evaluate(() => document.getElementById('dsmp_amt').value === '1234' && document.getElementById('dsmp_n').value === 'تحويل اختبار V419'), 'المكتوب في النموذج بيفضل مع تغيير خيارات الكشف');
  await p.click('#dsm_modal [data-dsmx=psave]'); await waitSt();
  let rows = await rowsOf();
  ck(rows.some(t => /1,234/.test(t) && /تحويل اختبار V419/.test(t)), 'الدفعة اتسجلت وظهرت في الكشف فورًا (والكشف لسه مفتوح)');
  const pid = await p.evaluate(() => { const r = DAC.st.data.rows.find(x => x.kind === 'payment' && x.amount === 1234); return r && r.refId; });

  // ── تعديل ──
  await p.click('#dsm_modal [data-dsma="edit|payment|' + pid + '"]'); await A.wait(300);
  ck(await p.evaluate(() => /تعديل الدفعة/.test(document.querySelector('#dsm_modal .dsm-side').innerText) && document.getElementById('dsmp_amt').value === '1234'), '✏️ بيفتح التعديل جوه الكشف بالقيم');
  await p.fill('#dsmp_amt', '1500'); await p.click('#dsm_modal [data-dsmx=psave]'); await waitSt();
  rows = await rowsOf();
  ck(rows.some(t => /1,500/.test(t) && /تحويل اختبار V419/.test(t)) && !rows.some(t => /1,234/.test(t)), 'التعديل اتحفظ (1,500)');

  // ── الإيصالات ──
  await p.click('#dsm_modal [data-dsma="att|payment|' + pid + '"]'); await A.wait(400);
  ck(await p.evaluate(() => { const m = document.getElementById('Attachments_Modal') || document.querySelector('.modal-overlay.open'); return !!m && m.classList.contains('open') && DSM.open; }), '📎 بيفتح إيصالات الدفعة فوق الكشف');
  await p.evaluate(() => document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')));

  // ── حذف ──
  await p.click('#dsm_modal [data-dsma="del|payment|' + pid + '"]'); await A.wait(300);
  ck(await p.evaluate(() => /1,500/.test((document.querySelector('.modal-overlay.open') || {}).innerText || '')), '🗑 بيسأل تأكيد بالمبلغ');
  await p.evaluate(() => { const b = [...document.querySelectorAll('.modal-overlay.open button')].find(x => /تأكيد|نعم|حذف/.test(x.innerText) && !/إلغاء/.test(x.innerText)); b.click(); }); await waitSt();
  rows = await rowsOf();
  ck(!rows.some(t => /تحويل اختبار V419/.test(t)) && await p.evaluate(() => DSM.open), 'الحذف اتنفذ والكشف لسه مفتوح');

  // ── دفعة مزدوجة (سددتها الجهة لفندق مباشرة) ──
  await p.click('#dsm_modal [data-dsmx=pay]'); await A.wait(200);
  await p.fill('#dsmp_amt', '800'); await p.check('#dsm_modal [data-dsmpf=dual]'); await A.wait(1200);
  const cid = await p.evaluate(() => { const s = document.querySelector('[data-dsmpf="hotels|0|contractId"]'); return s && s.options.length > 1 ? s.options[1].value : ''; });
  ck(!!cid && await p.evaluate(() => document.getElementById('dsmp_amt').value === '800'), 'المزدوجة: قائمة الفنادق/التعاقدات ظهرت والمبلغ ما اتمسحش');
  await p.selectOption('[data-dsmpf="hotels|0|contractId"]', cid); await A.wait(800);
  await p.click('#dsm_modal [data-dsmx=psave]'); await waitSt();
  rows = await rowsOf();
  ck(rows.some(t => /دفعة مزدوجة/.test(t) && /800/.test(t)), 'الدفعة المزدوجة اتسجلت من الكشف');

  // ── التذكير ──
  await p.click('#dsm_modal [data-dsmx=wa]'); await A.wait(400);
  ck(/رصيدكم المستحق/.test(await p.evaluate(() => (document.getElementById('dac_wa_t') || {}).innerText || '')), '💬 التذكير جوه الكشف');
  await p.keyboard.press('Escape'); await A.wait(200);
  ck(await p.evaluate(() => DSM.open && !document.querySelector('#dsm_modal .dsm-side')), 'Esc بيقفل النموذج الجانبي الأول والكشف يفضل');
  await p.keyboard.press('Escape'); await A.wait(300);
  ck(await p.evaluate(() => !DSM.open && !DAC.sel && !document.getElementById('dac_wrap').classList.contains('po')), 'Esc تاني بيقفل الكشف ومفيش لوحة بتفضل');

  // ── زرار ＋ في صف الجهة ──
  await p.click('#dac_tw tr[data-dacid="' + k0.partyKey + '"] [data-dacp]'); await A.wait(1500);
  ck(await p.evaluate(() => DSM.open && !!document.querySelector('#dsm_modal .dsm-side #dsmp_amt')), '＋ في صف الجهة بيفتح الكشف ونموذج الدفعة');
  await p.click('#dsm_modal [data-dsmx=close]'); await A.wait(200);

  // ── الفندق: سداد من الكشف + طرف مسدِّد ──
  await p.click('[data-dact=hotel]'); await A.wait(1500); await p.click('#dac_tw tr.dbk-r td:first-child'); await waitSt(); await A.wait(800);
  await p.click('#dsm_modal [data-dsmx=pay]'); await A.wait(500);
  ck(await p.evaluate(() => document.getElementById('dsmp_c').options.length >= 1 && !!document.getElementById('dsmp_i')), 'سداد الفندق: التعاقد والقسط');
  await p.click('#dsm_modal [data-dsmx=padd]'); await A.wait(300);
  ck(await p.evaluate(() => document.querySelectorAll('#dsm_modal [data-dsmpf^="payers|0|"]').length === 3), 'إضافة طرف مسدِّد (النوع/الجهة/المبلغ)');
  await p.click('#dsm_modal [data-dsmx="prm|0"]'); await A.wait(200);
  await p.fill('#dsmp_amt', '2222'); await p.fill('#dsmp_st', 'سداد اختبار V419'); await p.click('#dsm_modal [data-dsmx=psave]'); await waitSt();
  rows = await rowsOf();
  ck(rows.some(t => /2,222/.test(t) && /سداد اختبار V419/.test(t)), 'سداد الفندق اتسجل وظهر في كشفه');
  const rid = await p.evaluate(() => { const r = DAC.st.data.rows.find(x => x.kind === 'receipt' && x.amount === 2222); return r && r.refId; });
  await p.click('#dsm_modal [data-dsma="edit|receipt|' + rid + '"]'); await A.wait(300);
  await p.fill('#dsmp_amt', '2000'); await p.click('#dsm_modal [data-dsmx=psave]'); await waitSt();
  rows = await rowsOf();
  ck(rows.some(t => /2,000/.test(t) && /سداد اختبار V419/.test(t)), 'تعديل سداد الفندق من الكشف');

  // ── الطباعة ──
  await p.evaluate(l => { _companyBranding.logoUri = l; _companyBranding.nameAr = 'شركة اختبار'; }, LOGO);
  const doc = await p.evaluate(() => { const o = DAC.st.data.rows, many = []; for (let i = 0; i < 40; i++) o.forEach(r => many.push(Object.assign({}, r, { description: r.description + ' — بيان طويل للتجربة يلف على أكتر من سطر في الطباعة '.repeat(i % 3) }))); DAC.st.data.rows = many;
    let d; const f = window._openReportPrintAndShare; window._openReportPrintAndShare = x => { d = x; }; _dsmPrint_(); window._openReportPrintAndShare = f; DAC.st.data.rows = o; return d; });
  for (const vw of [1400, 794]) { // نافذة الطباعة عريضة أو ضيقة: نفس التقسيم
    const pg = await browser.newPage({ viewport: { width: vw, height: 1000 } }); await pg.setContent(doc); await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => { const mm = 96 / 25.4, P = [...document.querySelectorAll('.pg')], img = document.querySelector('.rh img'), cs = img && getComputedStyle(img);
      return { n: P.length, over: P.filter(x => x.offsetHeight > 277 * mm + 2).length, foot: P.map(x => Math.round(x.querySelector('.pf').getBoundingClientRect().bottom - x.getBoundingClientRect().top)), fit: cs && cs.objectFit, rad: cs && cs.borderRadius, w: img && img.getBoundingClientRect().width, t: document.body.innerText }; });
    ck(r.n > 2 && r.over === 0, 'عرض ' + vw + ': ' + r.n + ' صفحات ومفيش صفحة بتفيض (' + r.over + ')');
    ck(new Set(r.foot).size === 1, 'عرض ' + vw + ': الترقيم في نفس المكان أسفل كل صفحة (' + [...new Set(r.foot)].join(',') + ')');
    ck(r.fit === 'contain' && (r.rad === '0px' || !r.rad) && r.w > 100, 'عرض ' + vw + ': اللوجو كامل (contain, ' + Math.round(r.w) + 'px)');
    ck(new RegExp('صفحة ' + r.n + ' من ' + r.n).test(r.t), 'عرض ' + vw + ': آخر صفحة «صفحة ' + r.n + ' من ' + r.n + '»');
    await pg.close();
  }
  ck(errs.length === 0, 'مفيش أخطاء JS' + (errs.length ? ': ' + errs.join(' | ').slice(0, 200) : ''));
  await browser.close(); R.done();
})().catch(e => { console.error(e); process.exit(1); });
