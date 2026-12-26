// V3.96 — التوافر في التصميم الجديد: أربع طرق، تغيير الفترة، الخلية، الحجز من الفجوة، تحديث بعد الحفظ، الصلاحيات، ألوان الأزرار
const { start, reporter } = require('../lib/ui.js');
const { chromium } = require('playwright');
const R = reporter('nmav.ui'), ck = R.ck;
const M = { mobile: true, viewport: { width: 390, height: 844 } };
const txt = (p, s) => p.evaluate(sel => (document.querySelector(sel) || {}).innerText || '', s);
(async () => {
  const browser = await chromium.launch();
  let T = await start(Object.assign({ browser }, M)), p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('admin'); await T.wait(2500);
  await p.click('[data-nmbn="V"]'); await T.wait(1500);
  ck(await p.evaluate(() => NM.scr === 'V' && !document.body.classList.contains('nm-old-tmp')), 'زرار «التوافر» بيفتح الشاشة الجديدة مش القديمة');
  ck(await p.evaluate(() => NM.av.n === 11 && NM.av.data && NM.av.data.nights === 11 && NM.av.data.hotels.every(h => h.avail.length === 11)), 'الفترة الافتراضية 11 ليلة');
  // V4.02 — زي المعاينة: 4 طرق بس، أرقام فوق، شرايح الفنادق (فندق واحد مختار)، 7/11/14
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('[data-nmavv]')).map(b => b.innerText).join(',') === 'الشارت,الملخص,الشبكة,الفراغات'), '4 طرق بس: الشارت / الملخص / الشبكة / الفراغات');
  ck(await p.evaluate(() => !document.querySelector('.nm-sq, .nm-bar, [data-nmavh=""]')), 'مفيش «مربعات» ولا «رسم» بالأعمدة ولا «كل الفنادق»');
  ck(await p.evaluate(() => Array.from(document.querySelectorAll('[data-nmavn]')).map(b => b.dataset.nmavn).join(',') === '7,11,14'), 'اختصارات 7/11/14');
  const top = await p.evaluate(() => { const h = NM.av.data.hotels.find(x => x.hotel === NM.av.hotel); const ks = Array.from(document.querySelectorAll('.nm-kpis.k3 .nm-kp b')).map(b => b.innerText);
    let cap = 0, used = 0; h.avail.forEach((v, k) => { cap += h.cap[k] + h.bought[k]; used += h.booked[k]; });
    return { ks, mn: String(Math.max(0, Math.min(...h.avail))), occ: Math.round(used / cap * 100) + '%', ov: String(h.avail.filter(v => v < 0).length) }; });
  ck(top.ks[0] === top.mn && top.ks[1] === top.occ && top.ks[2] === top.ov, 'الأرقام فوق: يتباع للفترة كلها / إشغال الفترة / ليالي أوفر (' + top.ks.join(' · ') + ')');
  // الشارت: نتيجة الشهر، الرقم = المتاح، الفترة إطار متقطع، الألوان 5
  const ch = await p.evaluate(() => { const h = NM.av.data.hotels.find(x => x.hotel === NM.av.hotel), d0 = NM.av.from;
    const c = document.querySelector('.nm-ct[data-nmavd="' + d0 + '"]'); const inp = document.querySelectorAll('.nm-ct.inp').length;
    const bad = Array.from(document.querySelectorAll('.nm-ct[data-nmavd]')).filter(b => { const v = +b.querySelector('b').innerText; const k = v <= 0 ? 'full' : v <= 5 ? 'low' : ''; return k ? !b.classList.contains(k) : (b.classList.contains('low') || b.classList.contains('full')); }).length;
    return { v: c && c.querySelector('b').innerText, a: String(h.avail[0]), inp, bad, wk: document.querySelectorAll('.nm-ctg')[0].children[0].innerText }; });
  ck(ch.v === ch.a && ch.inp === 11 && ch.bad === 0 && ch.wk === 'أحد', 'الشارت: نتيجة من الأحد، الرقم = المتاح، 11 ليلة بإطار متقطع، الألوان أخضر >5 / برتقالي 1–5 / أحمر');
  await p.click('[data-nmavh="فندق النور"]'); await T.wait(200);
  await p.evaluate(() => document.querySelector('.nm-ct[data-nmavd="' + NM.av.from + '"]').click()); await T.wait(300);
  const nt = await p.evaluate(() => { const h = NM.av.data.hotels.find(x => x.hotel === 'فندق النور'); const rows = Array.from(document.querySelectorAll('#nm_sheet [data-nmopen]'));
    return { booked: h.booked[0], sum: rows.reduce((t, r) => t + parseInt(r.querySelector('.nm-sub').innerText), 0), add: !!document.querySelector('#nm_sheet [data-nmavbk]'), t: document.getElementById('nm_sheet').innerText, sel: !!document.querySelector('.nm-ct.sel[data-nmavd="' + NM.av.from + '"]') }; });
  ck(/ليلة/.test(nt.t) && /متاح/.test(nt.t) && nt.sel, 'دوسة على ليلة ⇒ نافذة تحت فيها المتاح، والليلة عليها إطار');
  ck(nt.sum === nt.booked && nt.booked > 0, 'نافذة الليلة: حجوزاتها ومجموع غرفها = المحجوز (' + nt.sum + ')');
  ck(nt.add && /احجز من هذه الليلة/.test(nt.t), 'نافذة الليلة: «احجز من هذه الليلة»');
  await p.evaluate(() => document.querySelector('#nm_sheet [data-nmopen]').click()); await T.wait(300);
  ck(await p.evaluate(() => /الدخول/.test(document.getElementById('nm_sheet').innerText)), 'دوسة على حجز في النافذة ⇒ تفاصيله');
  await p.evaluate(() => nmCloseSheet());
  // الملخص
  await p.click('[data-nmavv="sum"]'); await T.wait(200);
  ck(await p.evaluate(() => /متاح للبيع طوال الفترة/.test(document.getElementById('nm_avb').innerText) && document.querySelectorAll('.nm-mini i').length === 11 && document.querySelectorAll('.nm-minil span').length === 11), 'الملخص: متاح للبيع طوال الفترة + عمود صغير لكل ليلة');
  // الشبكة: كل الفنادق قصاد الليالي، ودوسة على خانة توري الحاجزين
  await p.click('[data-nmavv="grid"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('.nm-avgr tbody tr').length === 2 && document.querySelectorAll('.nm-avgr thead th').length === 12), 'الشبكة: فندقين × 11 ليلة');
  await p.evaluate(() => document.querySelector('.nm-avgr [data-nmavg^="فندق النور"]').click()); await T.wait(300);
  ck(await p.evaluate(() => document.querySelectorAll('#nm_sheet [data-nmopen]').length > 0), 'الشبكة: دوسة على خانة ⇒ مين حاجز فيها');
  await p.evaluate(() => nmCloseSheet());
  // الفراغات
  await p.click('[data-nmavv="gaps"]'); await T.wait(200);
  ck(await p.evaluate(() => document.querySelectorAll('.nm-gapv').length > 0 && /متاح|مليان/.test(document.getElementById('nm_avb').innerText)), 'الفراغات: فترات فاضية/مليانة ورا بعض');
  const col = await p.evaluate(() => getComputedStyle(document.querySelector('[data-nmavbk]')).color);
  ck(col === 'rgb(26, 36, 22)', 'زرار «احجز في الفندق للفترة دي» دهبي ونصه غامق زي المعاينة');
  const g = await p.evaluate(() => document.querySelector('[data-nmavbk]').dataset.nmavbk.split('|'));
  ck(g[1] === await p.evaluate(() => NM.av.from) && g[2] === await p.evaluate(() => _nmAdd_(NM.av.from, NM.av.n)), 'الزرار بالفترة كلها');
  await p.evaluate(() => document.querySelector('[data-nmavbk]').click()); await T.wait(1800);
  const f = await p.evaluate(() => NMF && { ci: NMF.F.ci, co: NMF.F.co, r: NMF.F.rooms, k: NMF.F.contractId });
  ck(f && f.ci === g[1] && f.co === g[2] && f.k === 'K1', '«احجز» ⇒ نموذج الحجز بالفندق والتواريخ جاهزين');
  const before = await p.evaluate(() => NM.av.data.hotels.find(h => h.hotel === 'فندق النور').avail[0]);
  await p.evaluate(() => { NMF.F.clientName = 'عميل تجريبي 1'; NMF.F.acc = 'COL-1'; NMF.F.rooms = 1; NMF.step = 3; _nmfRender_(); });
  await p.click('[data-nmfsave]'); await T.wait(3500);
  await p.click('[data-nmbn="V"]'); await T.wait(2000);
  ck(await p.evaluate(b => NM.av.data.hotels.find(h => h.hotel === 'فندق النور').avail[0] === b - 1, before), 'بعد الحفظ التوافر اتحدث (قل غرفة)');
  // الفترة: + / − والاختصارات والتقويم
  await p.click('[data-nmavpl="1"]'); await T.wait(800);
  ck(await p.evaluate(() => NM.av.n === 12 && NM.av.data.nights === 12), '«+» ⇒ 12 ليلة');
  await p.click('[data-nmavn="7"]'); await T.wait(800);
  ck(await p.evaluate(() => NM.av.n === 7 && NM.av.data.nights === 7), 'اختصار 7 ليالي');
  await p.click('[data-nmdp="nm_avfrom"]'); await T.wait(200);
  ck(await p.evaluate(() => document.getElementById('nm_dpk').classList.contains('on') && document.querySelectorAll('#nm_dpk .dw').length === 7 && document.querySelector('#nm_dpk .dw').innerText === 'أحد'), 'التقويم: بيطلع من تحت، أحد ← سبت');
  const d10 = await p.evaluate(() => document.querySelectorAll('#nm_dpk [data-nmdpd]')[9].dataset.nmdpd);
  await p.evaluate(() => document.querySelectorAll('#nm_dpk [data-nmdpd]')[9].click()); await T.wait(900);
  ck(await p.evaluate(d => NM.av.from === d && NM.av.data.fromIso === d && !document.getElementById('nm_dpk').classList.contains('on'), d10), 'اختيار يوم من التقويم يغيّر بداية الفترة');
  ck(await p.evaluate(() => /[٠-٩]/.test(document.getElementById('nm_root').innerText) === false), 'كل الأرقام لاتيني');
  ck(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), 'على قد عرض الموبايل');
  ck(T.errors.length === 0, 'لا أخطاء JavaScript' + (T.errors.length ? ': ' + T.errors.slice(0, 2).join(' | ') : ''));
  await T.close();
  // موظف مسموح له فندق واحد
  T = await start(Object.assign({ browser }, M, { seedMore: E => E.sheets.User_Preferences.push(['res', 'allowed_hotels', JSON.stringify(['فندق الصفا'])]) })); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('res'); await T.wait(2500);
  await p.click('[data-nmbn="V"]'); await T.wait(1500);
  ck(await p.evaluate(() => NM.av.data.hotels.length === 1 && NM.av.data.hotels[0].hotel === 'فندق الصفا' && !/فندق النور/.test(document.getElementById('nm_root').innerText)), 'res: فندق الصفا بس، والنور مش ظاهر خالص');
  ck(await p.evaluate(() => document.querySelectorAll('[data-nmavh]').length === 1), 'res: شريحة فندق واحد بس');
  await T.close();
  // مستخدم توافر بس (من غير عرض الحجوزات ولا الإضافة): مايشوفش الحجوزات ولا الزراير
  T = await start(Object.assign({ browser }, M, { seedMore: E => { E.sheets.Permissions_Master = E.sheets.Permissions_Master.filter(r => r[0] !== 'view'); E.sheets.Permissions_Master.push(['view', 'availability', true, false, false, false]); } })); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  await p.click('[data-nmbn="V"]'); await T.wait(1500);
  await p.evaluate(() => document.querySelector('.nm-ct[data-nmavd]').click()); await T.wait(300);
  ck(await p.evaluate(() => document.getElementById('nm_sheet').classList.contains('on') && !document.querySelector('#nm_sheet [data-nmopen]') && !document.querySelector('[data-nmavbk]') && !document.querySelector('[data-nmnew]')), 'توافر بس: النافذة من غير حجوزات، ومفيش زراير حجز');
  ck(await p.evaluate(() => NM.av.data.hotels.every(h => h.hotel === 'فندق النور')), 'توافر بس: فندقه المسموح بس');
  await T.close();
  // مستخدم بلا صلاحية التوافر
  T = await start(Object.assign({ browser }, M)); p = T.page;
  await p.evaluate(() => localStorage.setItem('ha_ui_v1', 'new'));
  await T.login('view'); await T.wait(2500);
  ck(await p.evaluate(() => !document.querySelector('[data-nmbn="V"]')), 'view: زرار التوافر مخفي');
  await T.close();
  await browser.close();
  R.done();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
