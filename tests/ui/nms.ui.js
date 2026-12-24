// V4.10 — الإعدادات بالتصميم الجديد: للمدير بس، نفس دوال الخادم، «النهارده بعد التصحيح» حيّة، التوكن عمره ما يظهر
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nms.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const SHOT = process.env.SHOT_DIR || '';
const SECRET = '123456:SECRET_TEST_TOKEN_xyz';
(async () => {
  const browser = await chromium.launch();
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const parts = {}; fmt.formatToParts(new Date()).forEach(p => { parts[p.type] = +p.value; });
  const seedMore = E => { E.props.TELEGRAM_BOT_TOKEN = SECRET; E.props.TELEGRAM_CHAT_ID = '-1001'; };
  // ── غير المدير: مفيش مدخل ولا يقدر يفتح ──
  {
    const T = await start(Object.assign({ browser }, M)), p = T.page;
    await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
    await T.login('res'); await T.wait(2000);
    ck(await p.evaluate(() => !_nmCan_('S')), 'موظف الحجوزات: ما يقدرش يفتح الإعدادات');
    await p.evaluate(() => nmGoScr('M')); await T.wait(300);
    ck(await p.evaluate(() => !document.querySelector('[data-nmgo="S"], [data-nmold="Settings_Screen"]') && !/⚙️ الإعدادات/.test(document.getElementById('nm_main').textContent)), 'موظف الحجوزات: مفيش «الإعدادات» في المزيد');
    ck(T.errors.length === 0, 'غير المدير: لا أخطاء JS' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
    await T.close();
  }
  const T = await start(Object.assign({ browser, seedMore }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.evaluate(() => nmGoScr('M')); await T.wait(300);
  const entry = await p.evaluate(() => { const b = Array.prototype.find.call(document.querySelectorAll('#nm_main button'), x => /الإعدادات/.test(x.textContent)); if (!b) return ''; return Object.keys(b.dataset).join(','); });
  ck(!!entry && !/nmold/.test(entry), 'المدير: «الإعدادات» في المزيد وبتفتح الشاشة الجديدة (' + entry + ')');
  await p.evaluate(() => { const b = Array.prototype.find.call(document.querySelectorAll('#nm_main button'), x => /الإعدادات/.test(x.textContent)); b.click(); }); await T.wait(1500);
  ck(await p.evaluate(() => NM.scr === 'S' && document.querySelectorAll('#nm_main .nmse-set').length === 4), 'شاشة الإعدادات: 4 مجموعات زي المعاينة');
  ck(await p.evaluate(() => /شغّال/.test(document.querySelector('[data-nmsego="tg"]').textContent) && /\d+ من \d+/.test(document.querySelector('[data-nmsego="nt"]').textContent)), 'قيم تليجرام والتنبيهات اتحمّلت');
  ck(await p.evaluate(s => document.documentElement.innerHTML.indexOf(s) < 0 && document.documentElement.innerHTML.indexOf('SECRET_TEST') < 0, SECRET), 'التوكن مش موجود في الصفحة');
  if (SHOT) await p.screenshot({ path: SHOT + '/s_main.png' });
  // ── الهجري ──
  T.calls.length = 0;
  await p.click('[data-nmsego="hj"]'); await T.wait(1200);
  ck(T.calls.some(c => c.fn === 'getHijriMonthStarts' && c.args[0] === parts.year), 'الهجري: نفس دالة الكمبيوتر getHijriMonthStarts للسنة الحالية');
  const live0 = await p.evaluate(() => document.getElementById('nmse_live').textContent);
  ck(/النهارده بعد التصحيح/.test(live0) && /زي ما هو/.test(live0), 'الهجري: «النهارده بعد التصحيح» ظاهرة (' + live0.trim() + ')');
  const before = await p.evaluate(() => _nmHf_(_nmToday_()));
  await p.click('[data-nmsehm="' + parts.month + '"][data-d="1"]'); await T.wait(150);
  const live1 = await p.evaluate(() => document.getElementById('nmse_live').textContent);
  ck(/بدل/.test(live1) && live1 !== live0, 'الهجري: المعاينة اتغيرت فوراً مع ＋ (' + live1.trim() + ')');
  ck(await p.evaluate(m => { const r = document.querySelector('.nmse-hm[data-m="' + m + '"]'); return r.classList.contains('ch') && r.querySelector('input').value === '+1' && /الأصلي/.test(r.textContent); }, parts.month), 'الهجري: الشهر المتصحّح متعلّم والتاريخ الأصلي ظاهر');
  ck(await p.evaluate(b => _nmHf_(_nmToday_()) === b, before), 'الهجري: من غير حفظ التواريخ ما اتغيرتش');
  // كتابة مباشرة في الخانة
  await p.fill('[data-nmsehi="' + parts.month + '"]', '-1'); await T.wait(150);
  ck(await p.evaluate(() => /بدل/.test(document.getElementById('nmse_live').textContent)), 'الهجري: الكتابة في الخانة بتحدّث المعاينة');
  await p.fill('[data-nmsehi="' + parts.month + '"]', '+1'); await T.wait(150);
  if (SHOT) await p.screenshot({ path: SHOT + '/s_hijri.png' });
  ck(await p.evaluate(() => { document.getElementById('nm_scrim').click(); return document.getElementById('nm_sheet').classList.contains('on'); }), 'الهجري: لمسة برّه ما بتقفلش وتضيّع التعديل');
  T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsesave]'); await T.wait(900);
  const sv = T.calls.find(c => c.fn === 'saveHijriMonthCorrections');
  ck(!!sv && sv.args[0] === parts.year && JSON.stringify(sv.args[1]) === JSON.stringify({ [parts.month]: 1 }) && !sv.err, 'الهجري: اتحفظ بنفس دالة الكمبيوتر saveHijriMonthCorrections');
  ck(T.E.props['HIJRI_CORRECTIONS_' + parts.year] === JSON.stringify({ [parts.month]: 1 }), 'الهجري: التصحيح متسجّل في الخادم');
  const after = await p.evaluate(() => _nmHf_(_nmToday_()));
  const srv = (() => { const h = T.E.fresh()._gregorianToHijri_(new Date()); return h.day + ' ' + h.monthName + ' ' + h.year + 'هـ'; })();
  ck(after !== before && after === srv, 'الهجري: تواريخ الموبايل اتحدّثت فوراً ومطابقة للخادم (' + before + ' ← ' + after + ')');
  ck(live1.indexOf(after.replace(/هـ$/, '')) > -1, 'الهجري: المعاينة كانت مطابقة للنتيجة بعد الحفظ');
  ck(await p.evaluate(() => !document.getElementById('nm_sheet').classList.contains('on')), 'الهجري: النافذة اتقفلت بعد الحفظ');
  // ── مدة الجلسة ──
  await p.click('[data-nmsego="ss"]'); await T.wait(600);
  await p.fill('#nmse_min', '2'); T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsesave]'); await T.wait(300);
  ck(!T.calls.some(c => c.fn === 'saveSessionTimeoutMinutes') && /3 دقايق/.test(await p.evaluate(() => document.getElementById('nmse_err').textContent)) && await p.evaluate(() => document.getElementById('nmse_minfg').classList.contains('bad')), 'مدة الجلسة: أقل من 3 مرفوضة قبل الخادم');
  await p.click('#nm_sheet [data-nmsesc="30"]'); await T.wait(100);
  ck(await p.evaluate(() => document.getElementById('nmse_min').value === '30' && document.querySelector('[data-nmsesc="30"]').getAttribute('aria-pressed') === 'true'), 'مدة الجلسة: الاختيار السريع 30');
  await p.click('#nm_sheet [data-nmsesm="1"]'); await T.wait(100);
  if (SHOT) await p.screenshot({ path: SHOT + '/s_sess.png' });
  await p.click('#nm_sheet [data-nmsesave]'); await T.wait(900);
  const ss = T.calls.find(c => c.fn === 'saveSessionTimeoutMinutes');
  ck(!!ss && +ss.args[0] === 31 && !ss.err, 'مدة الجلسة: اتحفظت 31 بنفس دالة الكمبيوتر');
  ck(+T.E.props.SESSION_TIMEOUT_MINUTES === 31 && await p.evaluate(() => _SESSION_TIMEOUT_MS === 31 * 60000 && /31 دقيقة/.test(document.querySelector('[data-nmsego="ss"]').textContent)), 'مدة الجلسة: الخادم والمتصفح والشاشة = 31');
  // ── تليجرام ──
  await p.click('[data-nmsego="tg"]'); await T.wait(800);
  ck(await p.evaluate(s => { const t = document.getElementById('nmse_tok'); return t.type === 'password' && t.value === '' && document.documentElement.innerHTML.indexOf(s) < 0 && document.documentElement.innerHTML.indexOf(s.slice(-4)) < 0; }, SECRET), 'تليجرام: التوكن (ولا آخر حروفه) مش ظاهر والخانة فاضية');
  ck(await p.evaluate(() => document.getElementById('nmse_cid').value === '-1001' && /متسجّل/.test(document.getElementById('nm_sheet').textContent)), 'تليجرام: الـ Chat ID وحالة التسجيل');
  T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsetgt]'); await T.wait(700);
  await p.click('#nm_sheet [data-nmsetgn]'); await T.wait(700);
  ck(T.calls.some(c => c.fn === 'testTelegramConnection') && T.calls.some(c => c.fn === 'sendTelegramCheckinReminders' && c.args[0] === true), 'تليجرام: اختبار وابعت دلوقتي بنفس دوال الكمبيوتر');
  ck(T.calls.every(c => JSON.stringify(c.ret || '').indexOf('SECRET_TEST') < 0 || ['testTelegramConnection', 'sendTelegramCheckinReminders'].indexOf(c.fn) < 0), 'تليجرام: ردود الخادم مافيهاش التوكن');
  await p.fill('#nmse_cid', '-1002'); T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsesave]'); await T.wait(900);
  const tg = T.calls.find(c => c.fn === 'saveTelegramSettings');
  ck(!!tg && tg.args[0] === '' && tg.args[1] === '-1002' && !tg.err, 'تليجرام: حفظ الـ Chat ID والتوكن فاضي (يفضل الحالي)');
  ck(T.E.props.TELEGRAM_BOT_TOKEN === SECRET, 'تليجرام: التوكن المحفوظ ما اتمسحش');
  // ── أنواع التنبيهات ──
  await p.click('[data-nmsego="nt"]'); await T.wait(700);
  const tid = await p.evaluate(() => { const b = document.querySelector('#nm_sheet [data-nmsent]'); return b && b.getAttribute('aria-pressed') === 'true' ? b.dataset.nmsent : ''; });
  ck(!!tid, 'التنبيهات: الأنواع ظاهرة بمفاتيح');
  if (SHOT) await p.screenshot({ path: SHOT + '/s_notif.png' });
  T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsent="' + tid + '"]'); await T.wait(700);
  const nt = T.calls.find(c => c.fn === 'setNotifTypeEnabled');
  ck(!!nt && nt.args[0] === tid && nt.args[1] === false && !nt.err, 'التنبيهات: القفل اتحفظ فوراً بنفس دالة الكمبيوتر');
  ck(JSON.parse(T.E.props.DISABLED_NOTIF_TYPES || '[]').indexOf(tid) > -1, 'التنبيهات: متسجّل في الخادم');
  await p.click('#nm_sheet [data-nmsentg="' + tid + '"]'); await T.wait(700);
  ck(T.calls.some(c => c.fn === 'setTelegramNotifTypeEnabled' && c.args[0] === tid && c.args[1] === true), 'التنبيهات: مفتاح تليجرام بنفس دالة الكمبيوتر');
  T.failNext = c => c.fn === 'setNotifTypeEnabled';
  await p.click('#nm_sheet [data-nmsent="' + tid + '"]'); await T.wait(700);
  ck(await p.evaluate(id => document.querySelector('#nm_sheet [data-nmsent="' + id + '"]').getAttribute('aria-pressed') === 'false', tid), 'التنبيهات: لو الحفظ فشل المفتاح يرجع زي ما كان');
  await p.click('#nm_sheet [data-nmsex]'); await T.wait(300);
  // ── هوية الشركة ──
  await p.click('[data-nmsego="br"]'); await T.wait(300);
  await p.fill('#nmse_ar', 'شركة تجربة'); await p.fill('#nmse_en', 'Test Co'); T.calls.length = 0;
  await p.click('#nm_sheet [data-nmsesave]'); await T.wait(1000);
  const br = T.calls.find(c => c.fn === 'saveCompanyBranding');
  ck(!!br && br.args[0] === 'شركة تجربة' && br.args[1] === 'Test Co' && br.args[2] === null && !br.err, 'هوية الشركة: اتحفظت بنفس دالة الكمبيوتر (الشعار زي ما هو)');
  // ── أدوات الكمبيوتر ──
  ck(await p.evaluate(() => document.querySelectorAll('.nmse-pc .nmse-r.dis').length === 4 && /حذف فندق/.test(document.querySelector('.nmse-pc').textContent)), 'صندوق «من الكمبيوتر بس» فيه الأدوات التقيلة');
  await p.click('[data-nmseold]'); await T.wait(800);
  ck(await p.evaluate(() => !document.body.classList.contains('nm-on') && document.getElementById('Settings_Screen').classList.contains('active-screen')), '«افتح الإعدادات الكاملة» بتفتح شاشة الإعدادات القديمة');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close(); await browser.close(); R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
