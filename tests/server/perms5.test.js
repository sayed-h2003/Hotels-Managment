// V3.99 — الدفعة 5: صلاحيات صارمة على كل العمليات بالمعرّف (فندق خارج المسموح ⇒ مرفوض) + سجل التعديلات بلا أسعار لمن لا يرى المالية
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('perms5.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const thr = fn => { try { fn(); return null; } catch (e) { return String(e.message || e); } };
const denied = m => /غير مصرح|صلاحية/.test(m || '');
const E = makeEnv(); seed(E);
const S = E.sheets, iso = d => E.fmtDate(d, 'Asia/Riyadh', 'yyyy-MM-dd');
// «fin»: كل الصلاحيات + المالية لكن مقيَّد بفندق الصفا (K2) فقط
S.Users_Master.push(['fin', 'x', 'محاسب فندق الصفا', 'User', true, '']);
['bookings', 'contracts', 'waitlist', 'nusuk', 'accounts', 'availability', 'availability_finance', 'booking_confirmation', 'audit_log', 'audit_log_bookings', 'audit_log_contracts']
  .forEach(sc => S.Permissions_Master.push(['fin', sc, true, true, true, true]));
S.User_Preferences.push(['fin', 'allowed_hotels', JSON.stringify(['فندق الصفا'])]);
E.fresh();
const tok = u => J(E.fresh().loginUser(u, 'x', {})).token;
const A = tok('admin'), F = tok('fin');
const call = (t, u, fn, ...a) => J(E.fresh().api(t, fn, ...a.concat([u])));
const callAt = (t, fn, ...a) => J(E.fresh().api(t, fn, ...a)); // u في المكان الصحيح من الجدول
const bK1 = S.Bookings_Master.find(r => r[1] === 'K1')[0], bK2 = S.Bookings_Master.find(r => r[1] === 'K2' && r[0])[0];

// ── التعاقدات ──
ck(denied(thr(() => callAt(F, 'getContractModalBootstrap', 'fin', 'K1'))), 'بيانات تعديل تعاقد فندق تاني ⇒ مرفوض (كانت بترجع أسعار الشراء لأي حد)');
ck(callAt(F, 'getContractModalBootstrap', 'fin', 'K2').contract, 'بيانات تعديل تعاقد فندقه ⇒ مسموح');
ck(denied(thr(() => callAt(tok('view'), 'getContractModalBootstrap', 'view', 'K1'))), 'من غير صلاحية تعديل التعاقدات ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'getMainContractsForHotel', 'فندق النور'))), 'التعاقدات الرئيسية لفندق تاني ⇒ مرفوض (كانت من غير مستخدم أصلاً)');
ck(Array.isArray(callAt(F, 'getMainContractsForHotel', 'فندق الصفا')), 'التعاقدات الرئيسية لفندقه ⇒ مسموح');
ck(denied(thr(() => callAt(tok('res'), 'getMainContractsForHotel', 'فندق الصفا'))), 'من غير صلاحية التعاقدات ⇒ مرفوض');

// ── أقساط وسداد الفندق ──
const p1 = callAt(A, 'saveContractPayment', { contractId: 'K1', amount: 5000, dueDate: iso(D(5)), notes: '' }, 'admin');
const pid1 = (S.Contract_Payments || []).slice(1).find(r => r[1] === 'K1')[0];
ck(p1 && pid1, 'المدير: قسط على K1 اتسجل');
ck(denied(thr(() => callAt(F, 'getContractPayments', 'K1', 'fin'))), 'أقساط تعاقد فندق تاني ⇒ مرفوض');
ck(!denied(thr(() => callAt(F, 'getContractPayments', 'K2', 'fin'))), 'أقساط تعاقد فندقه ⇒ مسموح');
ck(denied(thr(() => callAt(F, 'saveContractPayment', { contractId: 'K1', amount: 10, dueDate: iso(D(5)) }, 'fin'))), 'إضافة قسط لفندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'deleteContractPayment', pid1, 'fin'))), 'حذف قسط فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'getContractPaymentReceipts', pid1, 'fin'))), 'دفعات قسط فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'recordContractPaymentReceipt', { paymentId: pid1, contractId: 'K1', amount: 10, payDate: iso(D(0)) }, 'fin'))), 'تسجيل سداد على قسط فندق تاني ⇒ مرفوض');
ck(S.Contract_Payments.find(r => r[0] === pid1)[9] !== true, 'القسط لسه موجود (ماتحذفش)');

// ── قائمة الانتظار ──
ck(denied(thr(() => callAt(F, 'addToWaitlist', { contractId: 'K1', clientName: 'س', checkIn: iso(D(3)), checkOut: iso(D(5)), roomCount: 1 }, 'fin'))), 'طلب انتظار على فندق تاني ⇒ مرفوض');
callAt(A, 'addToWaitlist', { contractId: 'K1', clientName: 'عميل انتظار', collectionAccountId: 'COL-1', checkIn: iso(D(3)), checkOut: iso(D(5)), roomCount: 1, salePrice: 50 }, 'admin');
const wid = S.Waitlist_Master.slice(1).find(r => r[1] === 'K1')[0];
ck(denied(thr(() => callAt(F, 'getWaitlistEntryDetails', wid, 'fin'))), 'تفاصيل طلب انتظار فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'editWaitlistEntry', { waitlistId: wid, notes: 'x' }, 'fin'))), 'تعديل طلب انتظار فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'cancelWaitlistEntry', wid, 'fin'))), 'إلغاء طلب انتظار فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'convertWaitlistToBooking', wid, 'fin'))), 'تحويل طلب انتظار فندق تاني لحجز ⇒ مرفوض');
ck(S.Waitlist_Master.find(r => r[0] === wid)[9] !== 'ملغى', 'طلب الانتظار ما اتلغاش');

// ── الحجوزات بالمعرّف ──
ck(denied(thr(() => callAt(F, 'saveBookingConfirmation', bK1, 'نهائي', '', '', 'fin'))), 'إصدار تأكيد لحجز فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'clearOverCapacityFlag', bK1, 'fin'))), 'مسح علامة الأوفر لحجز فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'manuallyClearOverCapacityFlag', bK1, 'fin'))), 'تأكيد يدوي بدون أوفر لحجز فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'getNusukAgreementsForBooking', bK1, 'fin'))), 'اتفاقيات نسك لحجز فندق تاني ⇒ مرفوض');
ck(!denied(thr(() => callAt(F, 'getNusukAgreementsForBooking', bK2, 'fin'))), 'اتفاقيات نسك لحجز فندقه ⇒ مسموح');
S.Nusuk_Agreements = [Array.from({ length: 13 }, (_, i) => 'c' + i), ['NA-1', 'فندق النور', bK1, '123', 2, D(1), D(3), 2, '', 'admin', new Date(), '', false]]; E.fresh();
ck(denied(thr(() => callAt(F, 'getNusukAgreementDetails', 'NA-1', 'fin'))), 'تفاصيل اتفاقية نسك فندق تاني ⇒ مرفوض');
ck(denied(thr(() => callAt(F, 'deleteNusukAgreement', 'NA-1', 'fin'))), 'حذف اتفاقية نسك فندق تاني ⇒ مرفوض');
ck(S.Nusuk_Agreements[1][12] === false, 'الاتفاقية ما اتحذفتش');

// ── دفعات الحسابات المخصَّصة لفندق ──
S.Account_Payments = [Array.from({ length: 14 }, (_, i) => 'c' + i), ['AP-1', 'collection', 'COL-1', 'جهة أ', 300, D(0), 'نقدي', '', 'admin', new Date(), false, 'فندق النور', '', '']]; E.fresh();
ck(denied(thr(() => callAt(F, 'deleteAccountPayment', 'AP-1', 'fin'))), 'حذف دفعة مخصَّصة لفندق تاني ⇒ مرفوض');
ck(S.Account_Payments[1][10] === false, 'الدفعة ما اتحذفتش');

// ── سجل التعديلات ──
const k = S.Bookings_Master.find(r => r[0] === bK2);
callAt(A, 'saveBooking', { editId: k[0], contractId: 'K2', clientName: k[2], collectionAccountId: k[3], status: 'مؤكد', checkIn: iso(k[6]), checkOut: iso(k[7]), roomCount: String(k[5]), salePrice: '777', notes: 'ملاحظة مراجعة', paymentDate: '', forceOverCapacity: true }, 'admin');
ck(denied(thr(() => callAt(F, 'getRecordAuditHistory', bK1, 'fin', 'bookings'))), 'سجل تعديلات حجز فندق تاني ⇒ مرفوض');
ck(JSON.stringify(callAt(F, 'getRecordAuditHistory', bK2, 'fin', 'bookings')).includes('777'), 'صاحب صلاحية المالية بيشوف السعر في السجل');
// «aud»: يشوف السجل من غير المالية
S.Users_Master.push(['aud', 'x', 'مراجع', 'User', true, '']);
S.Permissions_Master.push(['aud', 'bookings', true, false, false, false], ['aud', 'audit_log', true, false, false, false], ['aud', 'audit_log_bookings', true, false, false, false]); E.fresh();
const AU = tok('aud');
const h = callAt(AU, 'getRecordAuditHistory', bK2, 'aud', 'bookings');
ck(h.length && !JSON.stringify(h).includes('777') && h.some(e => e.oldValue === '•••'), 'من غير المالية: سعر البيع في سجل الحجز مخفي «•••»');
ck(h.some(e => /ملاحظ/.test(e.fieldChanged) && /ملاحظة مراجعة/.test(e.newValue)), 'من غير المالية: باقي التعديلات (الملاحظات) ظاهرة عادي');
const g = callAt(AU, 'getGlobalAuditLogPage', {}, 1, 50, 'aud');
ck(g.rows.length && !JSON.stringify(g).includes('777'), 'من غير المالية: السجل العام من غير السعر');
ck(denied(thr(() => callAt(tok('res'), 'getRecordAuditHistory', bK2, 'res', ''))), 'نوع سجل فاضي ما بقاش بيتخطّى الفحص');
ck(JSON.stringify(callAt(A, 'getGlobalAuditLogPage', {}, 1, 50, 'admin')).includes('777'), 'المدير بيشوف كل حاجة');
R.done();
