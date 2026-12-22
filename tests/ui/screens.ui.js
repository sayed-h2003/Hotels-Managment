// فحص عام: كل شاشة تفتح بلا أخطاء JavaScript ولا نداءات فاشلة — للمدير ولمستخدم مقيّد، كمبيوتر وموبايل
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('screens.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  for (const [user, mob] of [['admin', false], ['admin', true], ['view', true], ['res', false]]) {
    const tag = user + (mob ? ' موبايل' : ' كمبيوتر');
    const T = await start({ browser, mobile: mob, viewport: mob ? { width: 390, height: 844 } : { width: 1366, height: 860 } }); const p = T.page;
    await T.login(user); await T.wait(3000);
    const screens = await p.evaluate(() => Object.keys(SCREEN_TITLES).filter(id => _screenAllowed_(id) && document.getElementById(id)));
    const bad = [];
    for (const id of screens) {
      const e0 = T.errors.length, c0 = T.calls.length;
      await p.evaluate(sid => switchScreen(sid), id); await T.wait(1800);
      const active = await p.evaluate(sid => document.getElementById(sid).classList.contains('active-screen'), id);
      const errs = T.errors.slice(e0), fails = T.calls.slice(c0).filter(c => c.err && !/غير مصرح|صلاحية/.test(c.err));
      if (!active || errs.length || fails.length) bad.push(id + (active ? '' : ' (لم تفتح)') + (errs.length ? ' JS: ' + errs[0].slice(0, 80) : '') + (fails.length ? ' خادم: ' + fails[0].fn + ' ' + fails[0].err.slice(0, 80) : ''));
    }
    ck(screens.length >= (user === 'admin' ? 10 : 1) && !bad.length, tag + ': ' + screens.length + ' شاشة فتحت بلا أخطاء' + (bad.length ? ' — مشاكل: ' + bad.join(' | ') : ''));
    if (user === 'view') {
      const hotels = await p.evaluate(() => JSON.stringify((_cc && Object.keys(_cc.data).filter(k => /^getBookingsAll/.test(k)).map(k => _cc.data[k].value.rows.map(r => r.hotelName))) || []));
      ck(!/فندق الصفا/.test(hotels), tag + ': المستخدم المقيّد بفندق واحد ما بيوصلوش حجوزات فندق تاني');
    }
    if (mob) ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), tag + ': بلا تمرير أفقي للصفحة');
    await T.close();
  }
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
