// V4.13 — النسخ الاحتياطي + ملخص الصبح من الإعدادات (كمبيوتر + التصميم الجديد للموبايل)
const { start, reporter } = require('../lib/ui.js');
const { makeEnv, seed } = require('../lib/gas-env.js');
const { chromium } = require('playwright');
const R = reporter('bkp.ui'), ck = R.ck;
(async () => {
  const browser = await chromium.launch();
  const E = makeEnv(); seed(E); E.props.TELEGRAM_BOT_TOKEN = 'T'; E.props.TELEGRAM_CHAT_ID = 'C';
  // ── الكمبيوتر ──
  const A = await start({ browser, env: E }), p = A.page;
  await A.login('admin'); await A.wait(2500);
  await p.evaluate(() => switchScreen('Settings_Screen')); await A.wait(1200);
  ck(await p.evaluate(() => /النسخ الاحتياطي/.test(document.getElementById('Settings_Screen').innerText)), 'الكمبيوتر: زرار «النسخ الاحتياطي» في الإعدادات');
  await p.evaluate(() => openBackupModal()); await A.wait(1500);
  ck(await p.evaluate(() => /لم تُنشأ أي نسخة بعد/.test(document.getElementById('backupBody').innerText)), 'قبل أي نسخة: «لم تُنشأ أي نسخة بعد»');
  ck(await p.evaluate(() => /حجم البيانات/.test(document.getElementById('backupBody').innerText) && /الحجوزات/.test(document.getElementById('backupBody').innerText)), 'V4.15: حجم البيانات ظاهر في نافذة النسخ');
  await p.click('#backupNowBtn'); await A.wait(2500);
  ck(E.calls.backups.length === 1 && await p.evaluate(() => /آخر نسخة/.test(document.getElementById('backupBody').innerText) && document.querySelectorAll('#backupBody a[href*="/b/"]').length === 1), 'اعمل نسخة دلوقتي ⇒ اتعملت وظهرت في القائمة');
  const f0 = E.calls.fetch.length;
  await p.evaluate(() => sendMorningDigestNow()); await A.wait(2000);
  const sent = E.calls.fetch.slice(f0).map(c => JSON.parse(c.o.payload).text);
  ck(sent.length === 1 && /الملخص الصباحي/.test(sent[0]), 'الكمبيوتر: «إرسال الملخص الصباحي الآن» من نافذة تليجرام');
  ck(await p.evaluate(() => /إرسال الملخص الصباحي الآن/.test(document.getElementById('TelegramSettings_Modal').innerText)), 'الزرار موجود في نافذة تليجرام');
  // ── الموبايل (التصميم الجديد) ──
  const B = await start({ browser, env: E, mobile: true, viewport: { width: 390, height: 844 } }), q = B.page;
  await q.evaluate(() => localStorage.setItem('ha_ui_v1', 'new')); await B.login('admin'); await B.wait(2500);
  await q.evaluate(() => nmGoScr('S')); await B.wait(2000);
  ck(await q.evaluate(() => /النسخ الاحتياطي/.test(document.getElementById('nm_main').innerText)), 'الموبايل: صف «النسخ الاحتياطي» في الإعدادات');
  await q.click('[data-nmsego="bk"]').catch(async () => { await q.evaluate(() => _nmSeOpen_('bk')); }); await B.wait(2000);
  ck(await q.evaluate(() => /آخر نسخة/.test(document.getElementById('nm_sheet').innerText) && document.querySelectorAll('#nm_sheet a[href*="/b/"]').length >= 1), 'الموبايل: الشيت فيه آخر نسخة والقائمة');
  await q.click('[data-nmsebkn]'); await B.wait(2500);
  ck(E.calls.backups.length === 2 && await q.evaluate(() => document.querySelectorAll('#nm_sheet a[href*="/b/"]').length === 2), 'الموبايل: اعمل نسخة دلوقتي');
  await q.evaluate(() => nmSeClose()); await B.wait(300);
  await q.evaluate(() => _nmSeOpen_('tg')); await B.wait(1200);
  const f1 = E.calls.fetch.length;
  await q.click('[data-nmsetgd]'); await B.wait(2000);
  ck(E.calls.fetch.length === f1 + 1 && /الملخص الصباحي/.test(JSON.parse(E.calls.fetch[f1].o.payload).text), 'الموبايل: «إرسال الملخص الصباحي الآن» من شيت تليجرام');
  // غير الأدمن مش شايف الإعدادات أصلاً
  const C = await start({ browser, env: E });
  await C.login('res'); await C.wait(2000);
  ck(await C.page.evaluate(() => { try { return !getBackupStatus; } catch (e) { return true; } }), 'غير الأدمن: مفيش دوال نسخ على الواجهة');
  ck(A.errors.length + B.errors.length + C.errors.length === 0, 'لا أخطاء JavaScript ' + A.errors.concat(B.errors, C.errors).slice(0, 2).join(' | '));
  await A.close(); await B.close(); await C.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
