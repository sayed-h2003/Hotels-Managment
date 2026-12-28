// تشغيل Index.html في Chromium (Playwright) مع google.script.run يُنفَّذ على Code.gs في بيئة المحاكاة — بيانات تجريبية فقط
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { makeEnv, seed, ROOT } = require('./gas-env.js');

async function start(o) {
  o = o || {};
  const E = o.env || makeEnv(); if (!o.env) { seed(E, o.seed); if (o.seedMore) { o.seedMore(E); E.fresh(); } } // V4.08 — env مشترك = أكتر من مستخدم على نفس البيانات
  const html = fs.readFileSync(o.index || process.env.INDEX_HTML || path.join(ROOT, 'apps-script', 'Index.html'), 'utf8');
  const browser = o.browser || await chromium.launch();
  const context = await browser.newContext(Object.assign({ viewport: o.viewport || { width: 1366, height: 860 }, locale: 'ar' },
    o.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : {}, o.screen ? { screen: o.screen } : {}, o.storageState ? { storageState: o.storageState } : {}));
  const page = await context.newPage();
  const T = { E, browser, context, page, calls: [], errors: [], delay: o.delay || 0, failNext: null };
  page.on('pageerror', e => T.errors.push(String(e && e.message || e)));
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('https://app.test/')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    return r.abort(); // لا إنترنت في الاختبار (خطوط/CDN)
  });
  await page.exposeFunction('__gasCall', async (fn, argsJson) => {
    const args = JSON.parse(argsJson), t0 = Date.now();
    if (T.delay) await new Promise(r => setTimeout(r, T.delay));
    const rec = { fn: fn === 'api' ? args[1] : fn, via: fn, args: fn === 'api' ? args.slice(2) : args, at: t0 };
    T.calls.push(rec);
    try {
      if (T.failNext && T.failNext(rec)) { T.failNext = null; throw new Error('خطأ اتصال تجريبي'); }
      const c = E.fresh();
      if (typeof c[fn] !== 'function') throw new Error('Script function not found: ' + fn);
      const res = c[fn].apply(null, args);
      rec.ret = res === undefined ? null : JSON.parse(JSON.stringify(res));
      return JSON.stringify({ ok: true, v: res === undefined ? null : res });
    } catch (e) { rec.err = String(e && e.message || e); return JSON.stringify({ ok: false, e: rec.err }); }
  });
  await page.addInitScript(() => {
    function runner(ok, fail, uo) {
      return new Proxy({}, { get: (_, k) => {
        if (k === 'withSuccessHandler') return f => runner(f, fail, uo);
        if (k === 'withFailureHandler') return f => runner(ok, f, uo);
        if (k === 'withUserObject') return u => runner(ok, fail, u);
        if (typeof k !== 'string') return undefined;
        return (...args) => { window.__gasCall(k, JSON.stringify(args)).then(s => { const r = JSON.parse(s); setTimeout(() => { if (r.ok) ok && ok(r.v, uo); else fail && fail(new Error(r.e), uo); }, 0); }); };
      } });
    }
    window.google = window.google || {}; window.google.script = {};
    Object.defineProperty(window.google.script, 'run', { configurable: true, get: () => runner(null, null) });
    window.google.script.host = { close() {}, setHeight() {} };
    // V4.09 — رابط الصفحة العلوية (script.google.com) بيفضل بعد التحديث: نحاكيه بـ sessionStorage للتبويب
    window.google.script.history = { replace: (st, params, hash) => { sessionStorage.setItem('__tophash', hash || ''); }, push: (st, params, hash) => { sessionStorage.setItem('__tophash', hash || ''); }, setChangeHandler() {} };
    window.google.script.url = { getLocation: cb => setTimeout(() => cb({ hash: sessionStorage.getItem('__tophash') || '', parameter: {}, parameters: {} }), 0) };
  });
  // V4.12 — الجديد بقى الأساسي على الموبايل: اختبارات التصميم القديم على الموبايل (اللي ما اختارتش) تفضل على القديم. o.ui='fresh' = جهاز جديد من غير أي اختيار
  if (o.mobile && !o.noLS && o.ui !== 'fresh') await page.addInitScript(() => { try { if (!localStorage.getItem('ha_ui_m412')) { localStorage.setItem('ha_ui_m412', '1'); if (!localStorage.getItem('ha_ui_v1')) localStorage.setItem('ha_ui_v1', 'old'); } } catch (e) {} });
  // V4.15 — شاشة الحجوزات الجديدة بقت الأساسية على الكمبيوتر: اختبارات الشكل القديم تفضل عليه. o.ui='dbk' أو 'fresh' = الشكل الجديد
  if (!o.mobile && !o.noLS && o.ui !== 'fresh' && o.ui !== 'dbk') await page.addInitScript(() => { try { if (!localStorage.getItem('ha_dbk_ui')) localStorage.setItem('ha_dbk_ui', 'old'); } catch (e) {} });
  // V4.16 — نفس الفكرة لشاشة التوافر الجديدة: o.ui='dav' أو 'fresh' = الجديدة
  if (!o.mobile && !o.noLS && o.ui !== 'fresh' && o.ui !== 'dav') await page.addInitScript(() => { try { if (!localStorage.getItem('ha_dav_ui')) localStorage.setItem('ha_dav_ui', 'old'); } catch (e) {} });
  if (!o.mobile && !o.noLS && o.ui !== 'fresh' && o.ui !== 'dct') await page.addInitScript(() => { try { if (!localStorage.getItem('ha_dct_ui')) localStorage.setItem('ha_dct_ui', 'old'); } catch (e) {} });
  if (!o.mobile && !o.noLS && o.ui !== 'fresh' && o.ui !== 'dac') await page.addInitScript(() => { try { if (!localStorage.getItem('ha_dac_ui')) localStorage.setItem('ha_dac_ui', 'old'); } catch (e) {} });
  // V4.09 — محاكاة متصفح مانع التخزين جوه إطار جوجل (طرف تالت)
  if (o.noLS) await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } }); });
  T.wait = ms => new Promise(r => setTimeout(r, ms));
  T.goto = async () => { await page.goto('https://app.test/'); await T.wait(300); };
  T.login = async (user, pass) => {
    await page.fill('#login_username', user); await page.fill('#login_password', pass || 'x');
    await page.evaluate(() => doLogin());
    await page.waitForFunction(() => typeof sessionUser !== 'undefined' && sessionUser && document.getElementById('Login_Screen').style.display === 'none', null, { timeout: 15000 });
    // V4.01 — شاشة اختيار التصميم بتظهر بعد كل دخول على الموبايل: لو فيه اختيار محفوظ نكمّل بيه (إلا لو الاختبار عايز يشوفها)
    if (!T.keepChooser) await page.evaluate(() => { const c = document.getElementById('nm_chooser'); let pref = null; try { pref = localStorage.getItem('ha_ui_v1'); } catch (e) {} if (c && c.classList.contains('on') && pref) c.querySelector('[data-nmgo]').click(); });
  };
  T.close = async () => { await context.close(); if (!o.browser) await browser.close(); };
  if (o.goto !== false) await T.goto();
  return T;
}
// مساعد تقارير الاختبار
function reporter(name) {
  let f = 0, n = 0;
  const ck = (c, m) => { n++; console.log((c ? '✅' : '❌') + ' ' + m); if (!c) f++; };
  const done = () => { console.log(f ? ('\n❌ ' + name + ': فشل ' + f + ' من ' + n) : ('\n✅ ' + name + ': نجحت كلها (' + n + ')')); process.exit(f ? 1 : 0); };
  return { ck, done, get fails() { return f; } };
}
module.exports = { start, reporter };
