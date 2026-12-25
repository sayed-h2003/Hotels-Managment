// V4.14 — استهلاك التعاقدات: الحساب ليلة بليلة + الملاحق + الشراء + الأوفر + الصلاحيات + سطر ملخص الصبح
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('cu.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const E = makeEnv(); seed(E);
const tok = u => J(E.fresh().loginUser(u, 'x', {})).token;
E.sheets.Permissions_Master.push(['view', 'contracts', true, false, false, false]);
const A = tok('admin'), RS = tok('res'), VW = tok('view');
const rep = (t, u) => J(E.fresh().api(t, 'getContractUsageReport', u));
// تعاقد مستقل محسوب يدوي: K9 فندق النور 5 غرف × 10 ليالي من -6 لـ +4، سعر 100، وملحق K9S غرفتين من +2 لـ +4 بسعر 200
const row = (id, h, s, e, rooms, price, type, parent) => { const r = new Array(18).fill(''); Object.assign(r, { 0: id, 1: h, 2: 'مورد', 3: D(s), 4: D(e), 5: e - s, 6: rooms, 7: price, 8: rooms * price * (e - s), 12: false, 13: '', 14: type, 15: parent || '', 17: 0 }); return r; };
E.sheets.Contracts_Master.push(row('K9', 'فندق النور', -6, 4, 5, 100, 'رئيسي'), row('K9S', 'فندق النور', 2, 4, 2, 200, 'إضافي', 'K9'));
const bk = (id, cid, s, e, rc, st) => { const b = new Array(18).fill(''); Object.assign(b, { 0: id, 1: cid, 2: 'عميل', 3: 'COL-1', 4: st || 'مؤكد', 5: rc, 6: D(s), 7: D(e), 14: false }); return b; };
E.sheets.Bookings_Master.push(bk('X1', 'K9', -6, -3, 3), bk('X2', 'K9', -2, 3, 8), bk('X3', 'K9', 0, 1, -1), bk('X4', 'K9', -6, 4, 5, 'ملغي'));
E.fresh(); // يمسح كاش الشيتات
const r = rep(A, 'admin'), k9 = r.rows.find(x => x.id === 'K9');
// ليالي -6..+3 (10): السعة 5، و+2,+3 فيهم الملحق ⇒ 7، والليلة 0 فيها شراء غرفة ⇒ 6
// المباع: X1 (-6,-5,-4) 3، X2 (-2..+2) 8 ⇒ مقصوص للسعة: -2,-1 = 5، 0 = 6، +1 = 5، +2 = 7 (المباع 8)
ck(k9 && k9.parts === 2 && k9.nights === 10 && k9.total === 5 * 10 + 2 * 2 + 1, 'المتعاقد = الرئيسي + الملحق + الشراء (' + (k9 && k9.total) + ')');
ck(k9.sold === 9 + 5 + 5 + 6 + 5 + 7, 'المباع مقصوص على السعة ليلة بليلة (' + k9.sold + ')');
ck(k9.over === 3 + 3 + 2 + 3 + 1, 'الزيادة عن السعة = أوفر (' + k9.over + ')');
ck(k9.emptyPast === 2 * 3 + 5 && k9.emptyFuture === 7, 'الفاضي اللي عدّى والفاضي قدام (' + k9.emptyPast + ' / ' + k9.emptyFuture + ')');
ck(k9.costPast === 1100 && Math.round(k9.costFuture) === Math.round(7 * (5 * 100 + 2 * 200) / 7), 'التكلفة = الفاضي × متوسط سعر الليلة الموزون (' + k9.costPast + ' / ' + k9.costFuture + ')');
ck(k9.usage === Math.round(k9.sold * 100 / k9.total) && k9.active && k9.daysLeft === 4, 'النسبة والأيام الباقية');
ck(!r.rows.some(x => x.id === 'K9S'), 'الملحق جوه التعاقد الرئيسي مش سطر لوحده');
const thr = f => { try { f(); return ''; } catch (e) { return String(e.message || e); } };
ck(/صلاحية/.test(thr(() => rep(RS, 'res'))), 'من غير صلاحية العقود: ممنوع');
const rr = rep(VW, 'view');
ck(rr.finance === false && rr.rows.every(x => !('costPast' in x)) && rr.rows.every(x => x.hotel === 'فندق النور'), 'من غير المالية: من غير مبالغ، وبفنادقه بس');
// سطر ملخص الصبح
const msg = E.fresh()._buildMorningDigest_();
ck(/استهلاكها ضعيف/.test(msg) === r.rows.some(x => x.active && x.daysLeft > 0 && x.daysLeft < 15 && x.usage < 50 && x.emptyFuture > 0), 'ملخص الصبح: سطر التعاقدات الضعيفة لما يكون فيه');
ck(/فندق النور #K9 — \d+% · فاضل 4 يوم/.test(msg) || k9.usage >= 50, 'والتعاقد K9 ظاهر فيه (' + k9.usage + '%)');
R.done();
