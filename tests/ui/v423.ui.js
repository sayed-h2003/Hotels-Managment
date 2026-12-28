// V4.23 — التصميم الجديد بيظهر على الموبايل حتى لو المتصفح فاتح «إصدار سطح المكتب»، وزرار ظاهر «✨ التصميم الجديد» لو الشكل القديم مفتوح على الموبايل
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('v423.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const run = async (o, ls) => {
    const T = await start(Object.assign({ browser, ui: 'fresh' }, o)), p = T.page;
    await p.evaluate(x => { localStorage.clear(); for (const k in x) localStorage.setItem(k, x[k]); }, ls || {}); await p.reload(); await T.wait(1500);
    await T.login('admin'); await T.wait(2500);
    const st = () => p.evaluate(() => ({ nm: document.body.classList.contains('nm-on'), offer: getComputedStyle(document.getElementById('nm_offer')).display !== 'none' }));
    return { T, p, st };
  };
  // موبايل عادي
  let r = await run({ mobile: true, viewport: { width: 390, height: 844 } }), s = await r.st();
  ck(s.nm && !s.offer, 'موبايل عادي: التصميم الجديد على طول ومن غير الزرار');
  await r.T.close();
  // موبايل بـ«إصدار سطح المكتب»: العرض 980 بس الشاشة الحقيقية 390
  r = await run({ mobile: true, viewport: { width: 980, height: 1700 }, screen: { width: 390, height: 844 } }); s = await r.st();
  ck(s.nm, 'موبايل فاتح «إصدار سطح المكتب» (عرض 980): برضه التصميم الجديد');
  await r.T.close();
  // اختار القديم قبل كده ⇒ الزرار ظاهر ويرجّع للجديد
  r = await run({ mobile: true, viewport: { width: 390, height: 844 } }, { ha_ui_v1: 'old', ha_ui_m412: '1' }); s = await r.st();
  ck(!s.nm && s.offer, 'اختار الشكل القديم قبل كده: زرار «✨ التصميم الجديد للموبايل» ظاهر');
  await r.p.click('#nm_offer .go'); await r.T.wait(1500); s = await r.st();
  ck(s.nm && !s.offer && await r.p.evaluate(() => localStorage.getItem('ha_ui_v1') === 'new'), 'الضغط عليه ⇒ التصميم الجديد ويتحفظ');
  await r.T.close();
  // حوّل لعرض الكمبيوتر قبل كده ⇒ الزرار ظاهر ويرجّع
  r = await run({ mobile: true, viewport: { width: 390, height: 844 } }, { ha_view_mode: 'desktop' }); s = await r.st();
  ck(!s.nm && s.offer, 'محوّل لعرض الكمبيوتر على الموبايل: الزرار ظاهر');
  await r.p.click('#nm_offer .go'); await r.T.wait(1500); s = await r.st();
  ck(s.nm && await r.p.evaluate(() => document.body.classList.contains('m-view')), 'الضغط ⇒ عرض الموبايل + التصميم الجديد');
  await r.p.evaluate(() => nmSetUi('old')); await r.T.wait(500);
  await r.p.click('#nm_offer .x'); await r.T.wait(200); s = await r.st();
  ck(!s.offer, '✕ بيخفي الزرار للجلسة دي');
  ck(r.T.errors.length === 0, 'مفيش أخطاء JS ' + r.T.errors.slice(0, 2).join(' | '));
  await r.T.close();
  // الكمبيوتر: مفيش زرار
  r = await run({ viewport: { width: 1440, height: 900 } }); s = await r.st();
  ck(!s.nm && !s.offer, 'الكمبيوتر: الشكل العادي ومن غير الزرار');
  await r.p.evaluate(() => doLogout()); await r.T.wait(800);
  ck(await r.p.evaluate(() => !document.body.classList.contains('nm-offer')), 'بعد الخروج: مفيش زرار على شاشة الدخول');
  await r.T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
