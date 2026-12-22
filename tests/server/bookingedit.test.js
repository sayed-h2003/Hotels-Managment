// V3.95 — بيانات تعديل الحجز بصلاحيات صارمة + السعر محفوظ لمن لا يرى المالية + المتاح للفترة
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('bookingedit.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const thr = fn => { try { fn(); return null; } catch (e) { return String(e.message || e); } };
const E = makeEnv(); seed(E);
const tok = u => J(E.fresh().loginUser(u, 'x', {})).token;
const A = tok('admin'), V = tok('view'), RS = tok('res');
const k1 = E.sheets.Bookings_Master.find(r => r[1] === 'K1'), k2 = E.sheets.Bookings_Master.find(r => r[1] === 'K2' && r[0]);
let r = J(E.fresh().api(A, 'getBookingModalBootstrap', 'admin', k1[0]));
ck(r.booking && r.booking.salePrice === k1[9], 'المدير: بيانات التعديل ومعاها السعر');
ck(/صلاحية/.test(thr(() => E.fresh().api(V, 'getBookingModalBootstrap', 'view', k1[0])) || ''), 'مستخدم بلا صلاحية تعديل ⇒ بيانات التعديل مرفوضة (كانت بتتبعت لأي حد)');
r = J(E.fresh().api(RS, 'getBookingModalBootstrap', 'res', k1[0]));
ck(r.booking && r.booking.salePrice === undefined && r.booking.priceHidden, 'موظف الحجوزات بلا صلاحية المالية ⇒ من غير سعر البيع');
// الفندق خارج المسموح
E.sheets.User_Preferences.push(['res', 'allowed_hotels', JSON.stringify(['فندق الصفا'])]);
const RS2 = tok('res');
ck(/صلاحية|غير مصرح/.test(thr(() => E.fresh().api(RS2, 'getBookingModalBootstrap', 'res', k1[0])) || ''), 'حجز من فندق خارج المسموح ⇒ مرفوض');
// حفظ تعديل بلا سعر ⇒ السعر المسجَّل يفضل
const before = k2[9];
const pay = { editId: k2[0], contractId: 'K2', clientName: k2[2], collectionAccountId: k2[3], status: k2[4] === 'انتظار' ? 'انتظار' : 'مؤكد', checkIn: E.fmtDate(k2[6], 'Asia/Riyadh', 'yyyy-MM-dd'), checkOut: E.fmtDate(k2[7], 'Asia/Riyadh', 'yyyy-MM-dd'), roomCount: String(k2[5]), salePrice: '', notes: 'تعديل من موظف', paymentDate: '', forceOverCapacity: true };
r = J(E.fresh().api(RS2, 'saveBooking', pay, 'res'));
const after = E.sheets.Bookings_Master.find(x => x[0] === k2[0]);
ck(r.success && after[9] === before && after[15] === 'تعديل من موظف', 'تعديل من غير صلاحية المالية: السعر المسجَّل (' + before + ') ما اتغيرش والملاحظة اتحفظت');
// المتاح للفترة
const iso = d => E.fmtDate(d, 'Asia/Riyadh', 'yyyy-MM-dd');
r = J(E.fresh().api(A, 'getPeriodAvailability', 'K1', iso(D(1)), iso(D(4)), '', 'admin'));
ck(r.hotel === 'فندق النور' && r.nights.length === 3 && typeof r.min === 'number', 'المتاح لكل ليلة في الفترة + الأقل (' + r.min + ')');
ck(/صلاحية|غير مصرح/.test(thr(() => E.fresh().api(RS2, 'getPeriodAvailability', 'K1', iso(D(1)), iso(D(4)), '', 'res')) || ''), 'المتاح لفندق خارج المسموح ⇒ مرفوض');
r = J(E.fresh().api(A, 'getPeriodAvailability', 'K1', iso(D(4)), iso(D(1)), '', 'admin'));
ck(r.nights.length === 0 && r.min === null, 'فترة غلط ⇒ فاضية من غير خطأ');
R.done();
