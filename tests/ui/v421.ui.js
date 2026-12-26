// V4.21 — طباعة الحجوزات بالقالب الموحّد: رأس الشركة، ترقيم حقيقي أسفل كل صفحة، رأس الجدول بيتكرر، الإجمالي في آخر سطر بس (مش في كل صفحة)
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('v421.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E);
  const A = await start({ browser, env: E, ui: 'fresh', viewport: { width: 1440, height: 900 } }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Bookings_Screen')); await A.wait(2500);
  const grab = (mult) => p.evaluate(m => { const L = _dbkList_(), many = []; for (let i = 0; i < m; i++) L.forEach(b => many.push(b)); let d; const f = window._openReportPrintAndShare; window._openReportPrintAndShare = x => { d = x; };
    try { _dbkWithList_(many, printFilteredBookings); } finally { window._openReportPrintAndShare = f; } return d; }, mult);
  const doc = await grab(1);
  ck(!!doc, 'زرار الطباعة بيبني التقرير');
  const pg = await browser.newPage({ viewport: { width: 1100, height: 800 } }); await pg.setContent(doc); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => ({ css: document.querySelector('style').textContent, tt: document.querySelectorAll('tr.tt').length, last: document.querySelector('tbody tr:last-child').className, tfoot: document.querySelectorAll('tfoot').length,
    t: document.body.innerText, th: getComputedStyle(document.querySelector('thead')).display, n: document.querySelectorAll('tbody tr:not(.tt)').length, badge: document.querySelectorAll('.page-num-badge,.print-fixed-footer').length }));
  const n0 = await p.evaluate(() => _dbkList_().length);
  ck(/counter\(page\) " من " counter\(pages\)/.test(r.css) && /size:A4 landscape/.test(r.css) && r.badge === 0, 'ترقيم حقيقي «صفحة س من ص» أسفل كل صفحة (A4 عرضي) بدل التقدير');
  ck(r.tt === 1 && r.last === 'tt' && r.tfoot === 0 && /الإجمالي · \d+ حجز/.test(r.t), 'الإجمالي في آخر سطر بس (مش تذييل بيتكرر في كل صفحة)');
  ck(r.n === n0 && r.th === 'table-header-group', 'كل الحجوزات المفلترة (' + r.n + ') ورأس الجدول بيتكرر');
  ck(/تقرير الحجوزات/.test(r.t) && /طُبع في/.test(r.t), 'رأس الشركة والعنوان وتاريخ الطباعة');
  await pg.close();
  const long = await grab(8), pl = await browser.newPage({ viewport: { width: 1100, height: 800 } }); await pl.setContent(long); await pl.waitForTimeout(300);
  const np = ((await pl.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const h = await pl.evaluate(() => { document.body.style.width = '279mm'; return document.body.scrollHeight; }), per = (210 - 22) * 96 / 25.4;
  ck(np > 1 && np <= Math.ceil(h / per) + 1, 'تقرير طويل: ' + np + ' صفحات من غير صفحات فاضية (≈ ' + (h / per).toFixed(1) + ')');
  await pl.close();
  ck(A.errors.length === 0, 'مفيش أخطاء JS ' + A.errors.slice(0, 2).join(' | '));
  await A.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
