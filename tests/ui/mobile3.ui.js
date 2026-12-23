// V3.99 — الدفعة 3: الشكل الحالي على الموبايل (390 بكسل): مفيش سحب أفقي للصفحة، خط مقروء، حقول ولمس مريح، والكمبيوتر زي ما هو
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('mobile3.ui'), ck = R.ck;
const SCREENS = ['Dashboard_Screen', 'Bookings_Screen', 'Availability_Screen', 'Contracts_Screen', 'Accounts_Screen', 'FinancialReport_Screen', 'Waitlist_Screen', 'Nusuk_Screen', 'Rooming_Screen', 'AuditLog_Screen', 'Permissions_Screen', 'Settings_Screen'];
const tinyCount = () => { let n = 0; document.querySelectorAll('.active-screen *').forEach(el => { if (el.children.length === 0 && el.textContent.trim() && el.getBoundingClientRect().width > 0 && parseFloat(getComputedStyle(el).fontSize) < 10.4) n++; }); return n; };
(async () => {
  const browser = await chromium.launch();
  let T = await start({ browser, mobile: true, viewport: { width: 390, height: 844 } }), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'old'));
  await T.login('admin'); await T.wait(2500);
  for (const id of SCREENS) {
    await p.evaluate(i => switchScreen(i), id); await T.wait(1200); await p.evaluate(() => window.scrollTo(0, 0)); await T.wait(100);
    const m = await p.evaluate(tinyCount => { const tiny = eval('(' + tinyCount + ')')(); return { sw: document.scrollingElement.scrollWidth, W: document.documentElement.clientWidth, tiny, top: Math.round(document.querySelector('.active-screen').getBoundingClientRect().top), hdr: Math.round(document.getElementById('top-header').getBoundingClientRect().bottom) }; }, tinyCount.toString());
    ck(m.sw <= m.W, id + ': الصفحة على قد الشاشة (' + m.sw + '/' + m.W + ')');
    ck(m.tiny === 0, id + ': مفيش نص أصغر من 10.5 بكسل' + (m.tiny ? ' (' + m.tiny + ')' : ''));
    ck(m.top - m.hdr < 24, id + ': مفيش فراغ تحت الهيدر (' + (m.top - m.hdr) + ')');
  }
  // نافذة الحجز والتعاقد: حقول 16 بكسل (الآيفون مايعملش زوم) وارتفاع لمس 40 وزر الحفظ ظاهر
  for (const [nm, open] of [['الحجز', () => openBookingModal()], ['التعاقد', () => openContractModal()]]) {
    await p.evaluate(open); await T.wait(1200);
    const r = await p.evaluate(() => { const m = Array.from(document.querySelectorAll('.modal-overlay.open')).pop(), c = m.querySelector('.modal-box') || m.firstElementChild;
      const ins = Array.from(c.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea')).filter(e => e.getBoundingClientRect().width > 0);
      const sv = Array.from(c.querySelectorAll('button')).filter(b => b.getBoundingClientRect().width > 0 && /حفظ|تسجيل/.test(b.innerText)).some(b => b.getBoundingClientRect().bottom <= innerHeight);
      return { n: ins.length, f: ins.filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length, h: ins.filter(e => e.getBoundingClientRect().height < 39).length, sv, wide: c.getBoundingClientRect().right <= innerWidth }; });
    ck(r.n > 4 && r.f === 0 && r.h === 0, 'نافذة ' + nm + ': ' + r.n + ' حقل كلها 16 بكسل وارتفاع ≥ 40');
    ck(r.sv && r.wide, 'نافذة ' + nm + ': جوه الشاشة وزر الحفظ ظاهر');
    await p.evaluate(() => document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')));
  }
  // نموذج الدفعة في كشف الحساب: الحقول مش مضغوطة والتاريخ كامل وخيار «سدّدها هذا الطرف» مقروء
  await p.evaluate(() => switchScreen('Accounts_Screen')); await T.wait(1500);
  await p.evaluate(() => Array.from(document.querySelectorAll('#Accounts_Screen button')).find(x => /دفعة/.test(x.innerText)).click()); await T.wait(1500);
  const pf = await p.evaluate(() => { const a = document.getElementById('as_amount').getBoundingClientRect(), d = document.getElementById('as_pay_date_disp'), l = document.getElementById('as_dual_toggle_wrap');
    return { aw: a.width, dateFull: d.scrollWidth <= d.clientWidth + 1 && /^\d{2}\/\d{2}\/\d{4}$/.test(d.value), lbl: getComputedStyle(l).display, inW: document.getElementById('as_method').getBoundingClientRect().width }; });
  ck(pf.aw >= 140 && pf.inW >= 140, 'الدفعة: الحقول مش مضغوطة (المبلغ ' + Math.round(pf.aw) + ' · الطريقة ' + Math.round(pf.inW) + ')');
  ck(pf.dateFull, 'الدفعة: التاريخ ظاهر كامل بأرقام لاتينية');
  ck(pf.lbl === 'flex', 'الدفعة: خيار «سدّدها هذا الطرف» مرتب (المربع جنب النص مش فوقه)');
  // أزرار الشريط السفلي ثابتة داخل الشاشة في كل الحالات
  await p.evaluate(() => switchScreen('Permissions_Screen')); await T.wait(1200);
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('#m-tabbar button')).every(b => { const r = b.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; })), 'الشريط السفلي كله جوه الشاشة (كان بيطلع برا في الصلاحيات)');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // الكمبيوتر: نفس الشكل (التعديلات متقيدة بعرض الموبايل)
  T = await start({ browser, viewport: { width: 1366, height: 900 } }); p = T.page;
  await T.login('admin'); await T.wait(2500);
  ck(await p.evaluate(() => !document.body.classList.contains('m-view')), 'الكمبيوتر: مش في وضع الموبايل');
  await p.evaluate(() => switchScreen('Permissions_Screen')); await T.wait(1200);
  ck(await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#permsRefMatrixTable')).fontSize) < 10.5), 'الكمبيوتر: خط المصفوفة زي ما هو (مضغوط)');
  ck(T.errors.length === 0, 'الكمبيوتر: لا أخطاء JavaScript');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
