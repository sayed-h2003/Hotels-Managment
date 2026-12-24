// V4.05 — الهجري (حسب تصحيحات الإعدادات) في التصميم الجديد: زرار التاريخ، التقويم، الحجوزات، والتوافر — ومطابق للخادم
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nmhj.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
(async () => {
  const browser = await chromium.launch();
  // تصحيح +1 يوم لشهر النهارده الهجري (زي ما الأدمن بيعمل من الإعدادات)
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const parts = {}; fmt.formatToParts(new Date()).forEach(p => { parts[p.type] = +p.value; });
  const seedMore = E => { E.props['HIJRI_CORRECTIONS_' + parts.year] = JSON.stringify({ [parts.month]: 1 }); };
  const T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  const tk = await p.evaluate(() => sessionUser.token);
  const corr = await p.evaluate(() => JSON.stringify(_hijriCorr));
  ck(corr.indexOf('"' + parts.year + '"') > -1, 'تصحيحات الهجري وصلت للمتصفح مع الإقلاع');
  const today = await p.evaluate(() => _nmToday_());
  const E = T.E.fresh(), days = [0, 3, 10, 25, 40].map(n => { const d = new Date(); d.setDate(d.getDate() + n); return d; });
  const srv = days.map(d => { const h = E._gregorianToHijri_(d); return h.day + ' ' + h.monthName + ' ' + h.year + 'هـ'; });
  const cli = await p.evaluate(ds => ds.map(t => { const d = new Date(t); const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return _nmHf_(iso); }), days.map(d => d.getTime()));
  ck(JSON.stringify(srv) === JSON.stringify(cli), 'الهجري في الموبايل = الخادم بالظبط بعد التصحيح (' + cli[0] + ')');
  const raw = await p.evaluate(() => { const r = _gregorianToHijriRawJS_(new Date()); return r.day + ' ' + r.monthName; });
  ck(raw !== cli[0].replace(/ \d+هـ$/, ''), 'التصحيح اتطبّق فعلاً (من غيره كان ' + raw + ')');
  // الحجوزات
  ck(await p.evaluate(() => { const x = document.querySelector('.nm-bk .nm-hjl'); return !!x && /هـ$/.test(x.textContent); }), 'كارت الحجز: سطر الهجري تحت التواريخ');
  const bid = await p.evaluate(() => document.querySelector('.nm-bk').dataset.nmopen);
  await p.click('.nm-bk[data-nmopen="' + bid + '"] .c'); await T.wait(600);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_sheet .nm-hj').length >= 2), 'بيانات الحجز: الهجري للدخول والخروج');
  await p.evaluate(() => nmCloseSheet()); await T.wait(200);
  // زرار التاريخ والتقويم (فورم الحجز)
  await p.evaluate(() => { nmOpenForm(null, { hotelName: 'فندق النور' }); }); await T.wait(1200);
  await p.evaluate(() => { NMF.F.contractId = 'K1'; NMF.F.ci = _nmAdd_(_nmToday_(), 3); NMF.F.co = _nmAdd_(_nmToday_(), 8); NMF.step = 1; _nmfRender_(); }); await T.wait(200);
  ck(await p.evaluate(() => { const b = document.querySelector('[data-nmdp="nmf_ci"] .nm-hj'); return !!b && b.textContent === _nmHf_(document.getElementById('nmf_ci').value); }), 'زرار التاريخ: الهجري تحت الميلادي');
  await p.click('[data-nmdp="nmf_co"]'); await T.wait(300);
  ck(await p.evaluate(() => { const o = document.getElementById('nm_dpk'); return /هـ/.test(o.querySelector('.nm-dphj').textContent) && o.querySelectorAll('[data-nmdpd] small').length >= 28; }), 'التقويم: الشهر الهجري فوق ورقم اليوم الهجري في كل خانة');
  ck(await p.evaluate(() => { const v = document.getElementById('nmf_co').value, b = document.querySelector('#nm_dpk [data-nmdpd="' + v + '"] small'); return !!b && +b.textContent === _nmHj_(v).day; }), 'اليوم الهجري في التقويم مطابق'); // يوم الخروج نفسه (ظاهر دايماً في شهره، مهما كان تاريخ النهارده)
  await p.evaluate(() => { nmDpClose(); });
  await p.evaluate(() => { nmCloseSheet(); NMF = null; }); await T.wait(300);
  // التوافر
  await p.click('[data-nmbn="V"]'); await T.wait(2500);
  ck(await p.evaluate(() => /هـ/.test(document.querySelector('#nm_main .nm-sub').innerHTML) && document.querySelectorAll('.nm-ct span small').length > 5 && !!document.querySelector('#nm_main b .nm-hj')), 'التوافر: الفترة بالهجري + اليوم الهجري في الخانات + الشهر الهجري');
  const av = await p.evaluate(() => document.querySelector('[data-nmavg="grid"], [data-nmavv="grid"]') ? 1 : 0);
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
