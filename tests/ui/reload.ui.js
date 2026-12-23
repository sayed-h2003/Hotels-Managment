// V4.09 — تحديث الصفحة من غير خروج (كمبيوتر وموبايل)، حتى لو المتصفح مانع التخزين جوه إطار جوجل
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('reload.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const inApp = p => p.evaluate(() => typeof sessionUser !== 'undefined' && !!sessionUser && document.getElementById('Login_Screen').style.display === 'none');
(async () => {
  const browser = await chromium.launch();
  for (const [tag, opt] of [['كمبيوتر مانع التخزين', { noLS: true }], ['موبايل مانع التخزين', Object.assign({ noLS: true }, M)], ['كمبيوتر عادي', {}], ['موبايل عادي (تصميم جديد)', Object.assign({ nm: true }, M)]]) {
    const T = await start(Object.assign({ browser }, opt)), p = T.page;
    if (opt.nm) await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
    await T.login('admin'); await T.wait(2000);
    const h1 = await p.evaluate(() => sessionStorage.getItem('__tophash'));
    ck(/^k=[0-9a-f]{64}(&ui=(new|old))?$/.test(h1 || ''), tag + ': مفتاح التحديث اتحط في رابط الصفحة');
    if (opt.noLS && opt.mobile) { await p.evaluate(() => { const c = document.getElementById('nm_chooser'); if (c && c.classList.contains('on')) c.querySelector('[data-nmgo]').click(); }); await T.wait(800); }
    await p.reload(); await T.wait(2500);
    ck(await inApp(p), tag + ': بعد التحديث لسه جوه البرنامج');
    const h2 = await p.evaluate(() => sessionStorage.getItem('__tophash'));
    if (opt.noLS && opt.mobile) ck(await p.evaluate(() => document.body.classList.contains('nm-on') && !document.getElementById('nm_chooser').classList.contains('on')), tag + ': بعد التحديث رجع على التصميم الجديد من غير ما يسأل تاني');
    ck(/^k=[0-9a-f]{64}(&ui=(new|old))?$/.test(h2 || '') && (opt.noLS ? h2.slice(0, 66) !== h1.slice(0, 66) : true), tag + ': المفتاح اتغيّر بعد الاستخدام');
    if (opt.nm) ck(await p.evaluate(() => document.body.classList.contains('nm-on')), tag + ': رجع على التصميم الجديد');
    if (opt.noLS) {
      // المفتاح القديم ما ينفعش تاني
      const old = h1.slice(2, 66);
      const r = await p.evaluate(k => new Promise(res => google.script.run.withSuccessHandler(res).withFailureHandler(e => res({ err: String(e) })).resumeByReloadKey(k, navigator.userAgent, {})), old);
      ck(r && r.success === false, tag + ': المفتاح القديم بطل');
      const r2 = await p.evaluate(k => new Promise(res => google.script.run.withSuccessHandler(res).withFailureHandler(e => res({ err: String(e) })).resumeByReloadKey(k, 'متصفح تاني', {})), h2.slice(2, 66));
      ck(r2 && r2.success === false, tag + ': نفس المفتاح من متصفح تاني مرفوض');
      await p.reload(); await T.wait(2500);
      ck(await inApp(p), tag + ': محاولة متصفح تاني ما بتبوّظش جلسة صاحبها (تحديث تاني لسه جوه)');
      await p.evaluate(() => doLogout()); await T.wait(500);
      ck(await p.evaluate(() => (sessionStorage.getItem('__tophash') || '') === ''), tag + ': الخروج بيمسح المفتاح من الرابط');
      await p.reload(); await T.wait(2000);
      ck(!(await inApp(p)), tag + ': بعد الخروج والتحديث ⇒ شاشة الدخول');
    }
    ck(T.errors.length === 0, tag + ': لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
    await T.close();
  }
  // مدة الجلسة: مفتاح عدّى عليه أكتر من مدة الجلسة من غير استخدام ⇒ دخول من جديد
  const T = await start({ browser, noLS: true }), p = T.page;
  await T.login('admin'); await T.wait(1500);
  const k = (await p.evaluate(() => sessionStorage.getItem('__tophash'))).slice(2, 66);
  const c = T.E.fresh(); const rec = JSON.parse(c.CacheService.getScriptCache().get('RK_' + k)); rec.c = Date.now() - 6 * 3600 * 1000; c.CacheService.getScriptCache().put('RK_' + k, JSON.stringify(rec), 600); c.CacheService.getScriptCache().remove('SLA_' + rec.t);
  await p.reload(); await T.wait(2500);
  ck(!(await inApp(p)) && /انتهت مدة الجلسة/.test(await p.evaluate(() => document.getElementById('login_error').innerText)), 'خامل أكتر من مدة الجلسة ⇒ شاشة الدخول برسالة واضحة');
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
