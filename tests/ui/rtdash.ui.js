// V4.11 — لوحة المعلومات لحظية: حجز جديد من مستخدم تاني يظهر في «الحجوزات القريبة» عند اللي فاتح اللوحة (كمبيوتر وموبايل)
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('rtdash.ui'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E); E.fresh()._bumpAvailabilityVersion_();
  const A = await start({ browser, env: E });
  await A.login('admin'); await A.wait(2500);
  await A.page.evaluate(() => switchScreen('Dashboard_Screen')); await A.wait(3000);
  const B = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } });
  await B.page.evaluate(() => localStorage.setItem('ha_ui_v1', 'new')); await B.login('admin'); await B.wait(3000);
  await B.page.evaluate(() => nmGoScr('D')); await B.wait(3000);
  ck(await A.page.evaluate(() => !!window._lastDashData) && await B.page.evaluate(() => !!NM.dsh.data), 'اللوحة مفتوحة عند الاتنين');
  const tok = J(E.fresh().loginUser('admin', 'x', {})).token;
  const t0 = Date.now();
  J(E.fresh().api(tok, 'saveBooking', { contractId: 'K1', clientName: 'عميل اللوحة اللحظي', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: iso(D(1)), checkOut: iso(D(4)), roomCount: '2', salePrice: '100', notes: '', paymentDate: '' }, 'admin'));
  const waitFor = async (T, fn) => { for (let i = 0; i < 40; i++) { if (await T.page.evaluate(fn)) return Date.now() - t0; await T.wait(500); } return -1; };
  const ta = await waitFor(A, () => document.getElementById('dashUpcoming').innerText.includes('عميل اللوحة اللحظي'));
  ck(ta > 0 && ta < 16000, 'الكمبيوتر: اللوحة اتحدّثت لوحدها (' + ta + ' م.ث)');
  ck(await A.page.evaluate(() => !/جاري التحميل/.test(document.getElementById('Dashboard_Screen').innerText)), 'الكمبيوتر: التحديث صامت من غير «جاري التحميل»');
  const tb = await waitFor(B, () => document.getElementById('nm_main').innerText.includes('عميل اللوحة اللحظي'));
  ck(tb > 0 && tb < 16000, 'الموبايل: اللوحة اتحدّثت لوحدها (' + tb + ' م.ث)');
  // شاشة تانية مفتوحة ⇒ مفيش نداء للوحة
  await A.page.evaluate(() => switchScreen('Bookings_Screen')); await A.wait(1500);
  const mk = A.calls.length;
  J(E.fresh().api(tok, 'saveBooking', { contractId: 'K1', clientName: 'عميل تاني', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: iso(D(2)), checkOut: iso(D(5)), roomCount: '1', salePrice: '100', notes: '', paymentDate: '' }, 'admin'));
  await A.wait(12000);
  ck(!A.calls.slice(mk).some(c => c.fn === 'getDashboardData'), 'اللوحة مقفولة ⇒ مفيش نداءات زيادة');
  ck(A.errors.length + B.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B.errors).slice(0, 2).join(' | '));
  await A.close(); await B.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
