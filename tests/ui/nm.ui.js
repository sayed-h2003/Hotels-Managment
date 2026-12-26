// V3.94 — التصميم الجديد للموبايل (تجريبي): الاختيار، الحجوزات، الفلاتر، الإجراءات بالصلاحيات، التبديل، الكمبيوتر ما يتأثرش
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nm.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const on = p => p.evaluate(() => document.body.classList.contains('nm-on'));
const cards = p => p.evaluate(() => Array.from(document.querySelectorAll('#nm_root .nm-bk')).map(c => c.getAttribute('data-nmopen')));
(async () => {
  const browser = await chromium.launch();
  // ── المدير على الموبايل ──
  let T = await start(Object.assign({ browser, ui: 'fresh' }, M)), p = T.page;
  await T.login('admin'); await T.wait(2500);
  ck(await on(p) && !(await p.evaluate(() => document.getElementById('nm_chooser').classList.contains('on'))), '(V4.12) أول فتح على الموبايل: التصميم الجديد على طول من غير سؤال');
  ck(await p.evaluate(() => !document.querySelector('#nm_root .nm-beta')), 'من غير علامة «تجريبي»');
  const all = await p.evaluate(() => NM.rows.length), n0 = (await cards(p)).length;
  ck(all > 0 && n0 > 0, 'كروت الحجوزات ظاهرة (' + n0 + ' كارت من ' + all + ' حجز)');
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('#nm_root .nm-gh span:first-child')).map(x => x.innerText).every(t => ['وصول اليوم', 'المقيمون حاليًا', 'وصول غدًا', 'خلال الأسبوع', 'لاحقًا', 'غادروا', 'ملغاة'].indexOf(t) > -1)), 'الكروت متجمّعة باليوم (وصول اليوم / المقيمون حاليًا / غدًا …)');
  // المؤشرات = عدد الكروت بعد الضغط
  const kp = await p.evaluate(() => +document.querySelector('[data-nmkp="arrT"] b').innerText);
  await p.click('[data-nmkp="arrT"]'); await T.wait(200);
  ck((await cards(p)).length === kp && await p.evaluate(() => document.querySelector('[data-nmkp="arrT"]').getAttribute('aria-pressed')) === 'true', 'مؤشر «وصول اليوم» يفلتر بلمسة (' + kp + ')');
  await p.click('[data-nmkp="arrT"]'); await T.wait(200);
  // الشرائح
  await p.click('[data-nmqf="tent"]'); await T.wait(200);
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('#nm_root .nm-bk .nm-st')).every(s => /مبدئي/.test(s.innerText) || /وصول اليوم|نزلاء/.test(s.innerText))), 'شريحة «مبدئي»: كلها مبدئي');
  await p.click('[data-nmqf="all"]');
  // البحث
  await p.fill('#nm_q', 'B1003'); await T.wait(200);
  ck(JSON.stringify(await cards(p)) === '["B1003"]', 'البحث برقم الحجز');
  await p.fill('#nm_q', 'تجريبي 3'); await T.wait(200);
  ck((await p.evaluate(() => Array.from(document.querySelectorAll('#nm_root .nm-bk .c')).every(c => /تجريبي 3/.test(c.innerText)))), 'البحث باسم العميل');
  await p.fill('#nm_q', ''); await T.wait(200);
  // الفلاتر من تحت
  await p.click('[data-nmflt]'); await T.wait(400);
  ck(await p.evaluate(() => document.getElementById('nm_sheet').classList.contains('on')), 'الفلاتر في نافذة من تحت');
  await p.click('[data-nmahot="فندق الصفا"]'); await T.wait(200);
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('#nm_root .nm-bk .h')).every(h => /فندق الصفا/.test(h.innerText))) && /<i>1<\/i>/.test(await p.evaluate(() => document.querySelector('[data-nmflt]').innerHTML)), 'فلتر الفندق + عدّاد على زرار الفلاتر');
  await p.click('[data-nmareset]'); await p.click('#nm_sheet [data-nmclose]'); await T.wait(300);
  // الإجراءات للمدير
  const id = (await cards(p))[0];
  await p.evaluate(i => nmMenu(i), id); await T.wait(300);
  let acts = await p.evaluate(() => Array.from(document.querySelectorAll('#nm_sheet [data-nmsa]')).map(b => b.getAttribute('data-nmsa')).join(''));
  ck(/e/.test(acts) && /d/.test(acts) && /s/.test(acts) && /h/.test(acts), 'قائمة ⋯ للمدير: تعديل، حذف، واتساب، السجل (' + acts + ')');
  await p.click('#nm_sheet [data-nmsa="e"]'); await T.wait(1500);
  ck(await p.evaluate(i => NMF && NMF.edit === i && document.getElementById('nm_sheet').classList.contains('full'), id), '«تعديل» يفتح الحجز بالخطوات (التصميم الجديد)');
  await p.evaluate(() => nmCloseForm());
  // تأكيد الحجز لسه نافذة البرنامج الحالي: لازم تظهر فوق التصميم الجديد
  await p.evaluate(i => nmDoAct('c', i), id); await T.wait(1500);
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('.modal-overlay.open')).some(m => { const r = m.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return getComputedStyle(m).display !== 'none' && r.width > 0 && m.contains(el); })), '«تأكيد الحجز» (نافذة البرنامج الحالي) يظهر فوق التصميم الجديد');
  await p.evaluate(() => document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')));
  // التفاصيل
  await p.evaluate(i => document.querySelector('#nm_root .nm-bk[data-nmopen="' + i + '"]').click(), id); await T.wait(400);
  ck(await p.evaluate(i => /#/.test(document.getElementById('nm_sheet').innerText) && document.getElementById('nm_sheet').innerText.indexOf(i) > -1, id), 'لمس الكارت يفتح تفاصيل الحجز');
  await p.evaluate(() => nmCloseSheet());
  // السحب
  ck(await p.evaluate(() => document.querySelectorAll('#nm_root .nm-swa button').length > 0), 'إجراءات السحب موجودة على الكروت');
  // شاشة لسه بالشكل الحالي + الرجوع
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  await p.click('[data-nmold="Availability_Screen"]'); await T.wait(1500);
  ck(!(await on(p)) && await p.evaluate(() => document.getElementById('Availability_Screen').classList.contains('active-screen') && getComputedStyle(document.querySelector('.nm-back')).display !== 'none'), 'شاشة التوافر الكاملة من «المزيد» تفتح بالشكل الحالي ومعاها «↩ التصميم الجديد»');
  await p.click('.nm-back'); await T.wait(800);
  ck(await on(p), '«↩ التصميم الجديد» يرجّع');
  // المزيد: التبديل للحالي
  await p.click('[data-nmbn="M"]'); await T.wait(300);
  ck(await p.evaluate(() => /طريقة العرض/.test(document.getElementById('nm_main').innerText) && /خروج من جميع أجهزتي/.test(document.getElementById('nm_main').innerText)), '«المزيد»: طريقة العرض والخروج');
  await p.click('[data-nmui="old"]'); await T.wait(500);
  ck(!(await on(p)) && await p.evaluate(() => localStorage.getItem('ha_ui_v1')) === 'old', 'التبديل للتصميم الحالي يتحفظ');
  await p.reload(); await T.wait(2000);
  ck(!(await on(p)) && !(await p.evaluate(() => document.getElementById('nm_chooser').classList.contains('on'))), 'بعد إعادة الفتح: الحالي من غير سؤال تاني');
  await p.evaluate(() => nmSetUi('new')); await T.wait(300);
  await p.reload(); await T.wait(2000);
  ck(await on(p), 'بعد إعادة الفتح: الجديد على طول');
  // V4.12 — بعد الدخول: مفيش سؤال، والاختيار المحفوظ بيتحترم
  await p.evaluate(() => nmSetUi('old')); await T.wait(300);
  await p.evaluate(() => doLogout({ keepDevice: true, noServer: true })); await T.wait(800);
  await T.login('admin'); await T.wait(1500);
  ck(!(await on(p)) && !(await p.evaluate(() => document.getElementById('nm_chooser').classList.contains('on'))), 'اختار القديم ⇒ بعد الدخول القديم من غير سؤال');
  ck(await p.evaluate(() => /التصميم الجديد للموبايل/.test(document.body.innerHTML)), 'القديم فيه طريق للرجوع للجديد (قايمة الاسم)');
  await p.evaluate(() => nmSetUi('new')); await T.wait(1500);
  ck(await on(p) && await p.evaluate(() => /الحجوزات/.test(document.getElementById('nm_root').innerText)), 'الرجوع للجديد يعرضه على طول');
  // جهاز كان مختار «الحالي» أيام السؤال ⇒ يتحوّل للجديد مرة واحدة
  await p.evaluate(() => { localStorage.removeItem('ha_ui_m412'); localStorage.setItem('ha_ui_v1', 'old'); doLogout({ keepDevice: true, noServer: true }); }); await T.wait(800);
  await T.login('admin'); await T.wait(1500);
  ck(await on(p), 'الاختيار القديم «الحالي» اتحوّل للجديد مرة واحدة');
  await p.evaluate(() => nmSetUi('old')); await p.evaluate(() => doLogout({ keepDevice: true, noServer: true })); await T.wait(800);
  await T.login('admin'); await T.wait(1500);
  ck(!(await on(p)), 'وبعدها لو رجع للقديم بنفسه يتحترم');
  await p.evaluate(() => nmSetUi('new')); await T.wait(1500);
  ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), 'بلا تمرير أفقي');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (المدير)' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // ── مستخدم متابعة فندق واحد (عرض بس) ──
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  ck(await on(p), 'view: يفتح على الجديد مباشرة (اختيار محفوظ)');
  ck(await p.evaluate(() => NM.rows.every(b => b.hotelName === 'فندق النور')), 'view: الحجوزات من فندقه بس (الخادم بيبعت المسموح بس)');
  ck(!(await p.evaluate(() => !!document.querySelector('[data-nmnew]'))), 'view: مفيش «حجز جديد» (مالوش صلاحية إضافة)');
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('[data-nmbn]')).map(b => b.getAttribute('data-nmbn')).join('')) === 'BM', 'view: الشريط تحت فيه الحجوزات والمزيد بس');
  const vid = (await cards(p))[0];
  await p.evaluate(i => nmMenu(i), vid); await T.wait(300);
  acts = await p.evaluate(() => Array.from(document.querySelectorAll('#nm_sheet [data-nmsa]')).map(b => b.getAttribute('data-nmsa')).join(''));
  ck(acts === 's', 'view: من الإجراءات واتساب بس (لا تعديل ولا حذف ولا تأكيد) — ' + acts);
  ck(await p.evaluate(() => !/قيمة الحجز|سعر الليلة/.test(document.getElementById('nm_root').innerText)), 'view: مفيش أسعار ولا قيم (مالوش صلاحية المالية)');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript (view)');
  await T.close();
  // ── موظف الحجوزات: تعديل بدون حذف ──
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  await p.evaluate(() => nmMenu(NM.rows.filter(b => b.status !== 'ملغي')[0].bookingId)); await T.wait(300);
  acts = await p.evaluate(() => Array.from(document.querySelectorAll('#nm_sheet [data-nmsa]')).map(b => b.getAttribute('data-nmsa')).join(''));
  ck(/e/.test(acts) && !/d/.test(acts) && !!(await p.evaluate(() => !!document.querySelector('[data-nmnew]'))), 'res: تعديل وحجز جديد، من غير حذف — ' + acts);
  // الخادم يرفض الحذف حتى لو اتنادى
  const tok = await p.evaluate(() => sessionUser.token);
  let err = null; try { T.E.fresh().api(tok, 'deleteBooking', 'B1000', 'res'); } catch (e) { err = String(e.message); }
  ck(!!err, 'res: الخادم يرفض الحذف لو اتطلب بطريقة تانية (' + (err || '').slice(0, 40) + ')');
  await T.close();
  // ── الكمبيوتر ما يتأثرش ──
  T = await start({ browser }); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2000);
  ck(!(await on(p)) && !(await p.evaluate(() => document.getElementById('nm_chooser').classList.contains('on'))), 'الكمبيوتر: زي ما هو (لا اختيار ولا تصميم جديد)');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
