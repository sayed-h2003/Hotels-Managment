// V3.93 — الواجهة: الدخول محفوظ على الجهاز، فتح فوري من آخر بيانات، الخروج، انتهاء المدة، وقف الخلفية، الأرقام اللاتيني
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('session.ui'), ck = R.ck;
const appShown = p => p.evaluate(() => getComputedStyle(document.getElementById('Main_Application')).display !== 'none');
(async () => {
  const browser = await chromium.launch();
  for (const mob of [false, true]) {
    const tag = mob ? 'موبايل' : 'كمبيوتر';
    const T = await start({ browser, mobile: mob, viewport: mob ? { width: 390, height: 844 } : { width: 1366, height: 860 } }); const p = T.page;
    ck(await p.evaluate(() => document.getElementById('login_remember').checked), tag + ': «تذكرني على هذا الجهاز» مختار افتراضياً');
    await T.login('admin'); await T.wait(2500);
    let ls = await p.evaluate(() => ({ ses: JSON.parse(localStorage.getItem('ha_ses_v1') || 'null'), snap: !!localStorage.getItem('ha_snap_v1_admin') }));
    ck(ls.ses && /^[0-9a-f]{64}$/.test(ls.ses.t) && ls.snap, tag + ': بعد الدخول: الرمز واللقطة محفوظين على الجهاز');
    // افتح شاشة الحجوزات لتتخزن بياناتها
    await p.evaluate(() => switchScreen('Bookings_Screen')); await T.wait(3000);
    await p.evaluate(() => _ccPersistNow_());
    ck(await p.evaluate(() => /getBookingsAll/.test(localStorage.getItem('ha_cc_v1_admin') || '')), tag + ': بيانات الحجوزات محفوظة على الجهاز');
    // إعادة فتح الصفحة (زي ما الموبايل يقفل التبويب)
    T.calls.length = 0;
    await p.reload(); await T.wait(150);
    const fast = await appShown(p);
    ck(fast, tag + ': إعادة الفتح: البرنامج ظهر فوراً من غير شاشة دخول');
    ck(!T.calls.some(c => c.fn === 'loginUser'), tag + ': من غير كلمة مرور');
    await T.wait(2500);
    ck(T.calls.some(c => c.fn === 'resumeSession' && c.via === 'resumeSession' && !c.err), tag + ': التحقق من الجلسة تم بالخلفية (resumeSession مباشرة، مش عبر البوابة)');
    await p.evaluate(() => switchScreen('Bookings_Screen'));
    await T.wait(120);
    const rows = await p.evaluate(() => document.querySelectorAll('#bookingsTableBody tr, #bk_cards .bk-card, .m-card').length);
    ck(rows > 0, tag + ': شاشة الحجوزات اتعرضت فوراً من بيانات الجهاز (' + rows + ' صف/كارت)');
    // انتهاء الجلسة على الخادم أثناء الاستخدام
    const tok = await p.evaluate(() => sessionUser.token);
    T.E.fresh().api(tok, 'logoutAllMyDevices');
    await p.evaluate(() => _pollAppState(true)); await T.wait(1500);
    ck(!(await appShown(p)) && !(await p.evaluate(() => localStorage.getItem('ha_ses_v1'))), tag + ': رمز اتلغى من الخادم ⇒ رجوع لشاشة الدخول ومسح الرمز من الجهاز');
    ck(await p.evaluate(() => !!localStorage.getItem('ha_snap_v1_admin')), tag + ': (بعد انتهاء الجلسة تبقى بيانات الجهاز للدخول التالي السريع)');
    // انتهاء مدة عدم الاستخدام
    await T.login('admin'); await T.wait(2000);
    // آخر استخدام قبل أكثر من مدة الجلسة (نوقف تحديثه عند الخروج من الصفحة لمحاكاة جهاز ساب البرنامج مفتوح)
    await p.evaluate(() => { window._sesTouch_ = function() {}; const o = JSON.parse(localStorage.getItem('ha_ses_v1')); o.la = Date.now() - o.tmo - 1000; localStorage.setItem('ha_ses_v1', JSON.stringify(o)); });
    await p.reload(); await T.wait(800);
    ck(!(await appShown(p)) && /انتهت مدة الجلسة/.test(await p.evaluate(() => document.getElementById('login_error').innerText)) && (await p.evaluate(() => document.getElementById('login_username').value)) === 'admin', tag + ': بعد مدة الجلسة بلا استخدام ⇒ شاشة الدخول برسالة واضحة واسم المستخدم مكتوب');
    // بدون «تذكرني»
    await p.evaluate(() => { document.getElementById('login_remember').checked = false; });
    await T.login('admin'); await T.wait(1500);
    ck(!(await p.evaluate(() => localStorage.getItem('ha_ses_v1'))), tag + ': من غير «تذكرني» الرمز ما يتحفظش');
    await p.reload(); await T.wait(1500);
    ck(await appShown(p), tag + ': (V4.09) ومن غير «تذكرني» تحديث الصفحة برضه ما بيخرّجش (مفتاح الرابط)');
    await p.evaluate(() => sessionStorage.removeItem('__tophash')); await p.reload(); await T.wait(800);
    ck(!(await appShown(p)), tag + ': ومن غير «تذكرني» الفتح من جديد (من غير الرابط) يطلب الدخول');
    // خروج صريح يمسح كل حاجة
    await p.evaluate(() => { document.getElementById('login_remember').checked = true; });
    await T.login('admin'); await T.wait(1500);
    await p.evaluate(() => doLogout()); await T.wait(500);
    ls = await p.evaluate(() => Object.keys(localStorage).filter(k => /^ha_(ses|snap|cc)_/.test(k) || /^hotelapp_prefs_admin/.test(k)));
    ck(ls.length === 0, tag + ': «تسجيل خروج» يمسح الرمز وكل بيانات المستخدم من الجهاز' + (ls.length ? ' — باقي: ' + ls.join(',') : ''));
    await p.reload(); await T.wait(800);
    ck(!(await appShown(p)), tag + ': بعد الخروج الصريح إعادة الفتح تطلب الدخول');
    // وقف النداءات في الخلفية
    await T.login('admin'); await T.wait(2500);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await T.wait(300); T.calls.length = 0;
    await p.evaluate(() => { _lastHeartbeatAt = 0; _lastVisiblePollAt = 0; _pollTick_(); _pollAppState(false); });
    await T.wait(600);
    ck(T.calls.filter(c => c.fn === 'pollAppState').length === 0, tag + ': التبويب في الخلفية ⇒ مفيش أي نداء فحص (ولا نبضة)');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); _lastVisiblePollAt = 0; document.dispatchEvent(new Event('visibilitychange')); });
    await T.wait(800);
    ck(T.calls.some(c => c.fn === 'pollAppState'), tag + ': الرجوع للتبويب ⇒ فحص فوري');
    // الأرقام اللاتيني
    const v = await p.evaluate(() => { const i = document.createElement('input'); document.body.appendChild(i); i.value = '١٢٣٫٥ و ۴۵'; i.dispatchEvent(new Event('input', { bubbles: true })); const r = i.value; i.remove(); return r; });
    ck(v === '123.5 و 45', tag + ': كتابة أرقام عربية في أي خانة ⇒ تتحول لاتيني فوراً («' + v + '»)');
    ck(!(await p.evaluate(() => /[٠-٩]/.test(document.body.innerText))), tag + ': مفيش أرقام عربية ظاهرة في الصفحة');
    // خروج من كل أجهزتي من القائمة
    ck(await p.evaluate(() => /تسجيل الخروج من جميع أجهزتي/.test(document.getElementById('user_dropdown').innerText)), tag + ': «تسجيل الخروج من جميع أجهزتي» في قائمة المستخدم');
    ck(T.errors.length === 0, tag + ': لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
    await T.close();
  }
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
