// V3.99 — الدفعة 5: مستخدم عرض فقط ومقيَّد بفندق: مفيش أي زرار إضافة/تعديل/حذف ولا أي أثر لفندق تاني (كمبيوتر/موبايل قديم/جديد)
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('perms5.ui'), ck = R.ck;
const scan = () => { const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const btns = Array.from(document.querySelectorAll('button, [onclick], [data-nmnew]')).filter(vis).map(b => (b.innerText || b.title || '').trim().replace(/\s+/g, ' ')).filter(t => /تعديل|حذف|إضافة|تسجيل|جديد|تسكين|➕|✏️|🗑/.test(t) && !/الشكل الجديد|الشكل القديم|التصميم الجديد|التصميم السابق/.test(t));
  return { btns: [...new Set(btns)], safa: (document.body.innerText.match(/فندق الصفا/g) || []).length }; };
(async () => {
  const browser = await chromium.launch();
  for (const [ui, vp, nm] of [['old', { width: 1366, height: 900 }, 'الكمبيوتر'], ['dbk', { width: 1366, height: 900 }, 'الكمبيوتر (الشكل الجديد)'], ['old', { width: 390, height: 844 }, 'الموبايل الحالي'], ['new', { width: 390, height: 844 }, 'الموبايل الجديد']]) {
    const T = await start({ browser, mobile: vp.width < 500, viewport: vp, ui: ui === 'dbk' ? 'dbk' : undefined }), p = T.page;
    await p.evaluate(u => localStorage.setItem('ha_ui_v1', u), ui);
    await T.login('view'); await T.wait(2500);
    if (ui === 'old' || ui === 'dbk') { await p.evaluate(() => switchScreen('Bookings_Screen')); await T.wait(1500); }
    if (ui === 'dbk') { await p.hover('#dbk_body tr.dbk-r').catch(() => {}); await p.click('#dbk_body tr.dbk-r').catch(() => {}); await T.wait(300); ck(await p.evaluate(() => DBK.on), nm + ': الشكل الجديد شغال'); }
    let r = await p.evaluate(scan);
    ck(r.btns.length === 0, nm + ': مفيش زرار إضافة/تعديل/حذف' + (r.btns.length ? ' (' + r.btns.join(' | ') + ')' : ''));
    ck(r.safa === 0, nm + ': مفيش أي أثر لفندق خارج المسموح');
    if (ui === 'new') {
      const opened = await p.evaluate(() => { const c = document.querySelector('#nm_main [data-nmopen]'); if (!c) return false; c.click(); return true; }); await T.wait(500);
      ck(opened && await p.evaluate(() => document.getElementById('nm_sheet').classList.contains('on') && /الدخول/.test(document.getElementById('nm_sheet').innerText)), nm + ': تفاصيل الحجز اتفتحت');
      r = await p.evaluate(scan);
      ck(r.btns.length === 0, nm + ': تفاصيل الحجز من غير أزرار تعديل/حذف' + (r.btns.length ? ' (' + r.btns.join(' | ') + ')' : ''));
    }
    ck(T.errors.length === 0, nm + ': لا أخطاء JavaScript');
    await T.close();
  }
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
