// V3.96 — التوافر ليلة بليلة للتصميم الجديد: نفس قاعدة فحص الحفظ، الفنادق المسموحة بس، والشراء يزيد المتاح
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('nightly.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const thr = fn => { try { fn(); return null; } catch (e) { return String(e.message || e); } };
const E = makeEnv(); seed(E);
const tok = u => J(E.fresh().loginUser(u, 'x', {})).token;
const iso = d => E.fmtDate(d, 'Asia/Riyadh', 'yyyy-MM-dd');
const A = tok('admin');
let r = J(E.fresh().api(A, 'getNightlyAvailability', iso(D(0)), 11, 'admin'));
ck(r.nights === 11 && r.hotels.length === 2 && r.hotels.every(h => h.avail.length === 11), 'فندقين × 11 ليلة');
let same = true;
r.hotels.forEach(h => { const k = h.hotel === 'فندق النور' ? 'K1' : 'K2';
  for (let i = 0; i < 11; i++) { const p = J(E.fresh().api(A, 'getPeriodAvailability', k, iso(D(i)), iso(D(i + 1)), '', 'admin')); if (p.min !== h.avail[i]) same = false; } });
ck(same, 'المتاح لكل ليلة = نفس رقم فحص الحفظ (getPeriodAvailability) لكل فندق وليلة');
ck(r.hotels.every(h => h.avail.every((v, i) => v === h.cap[i] + h.bought[i] - h.booked[i])), 'المتاح = التعاقد + الشراء − المحجوز');
// شراء غرف يزيد المتاح
const before = r.hotels.find(h => h.hotel === 'فندق النور').avail[2];
J(E.fresh().api(A, 'saveBooking', { contractId: 'K1', clientName: 'مورد تجريبي', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: iso(D(2)), checkOut: iso(D(3)), roomCount: '-3', salePrice: '0', notes: '', paymentDate: '' }, 'admin'));
r = J(E.fresh().api(A, 'getNightlyAvailability', iso(D(0)), 11, 'admin'));
ck(r.hotels.find(h => h.hotel === 'فندق النور').avail[2] === before + 3, 'شراء 3 غرف ⇒ المتاح زاد 3 (' + before + ' ⇒ ' + (before + 3) + ')');
// الصلاحيات
const V = tok('view');
ck(/صلاحية|غير مصرح/.test(thr(() => E.fresh().api(V, 'getNightlyAvailability', iso(D(0)), 11, 'view')) || ''), 'مستخدم بلا صلاحية التوافر ⇒ مرفوض');
E.sheets.User_Preferences.push(['res', 'allowed_hotels', JSON.stringify(['فندق الصفا'])]);
r = J(E.fresh().api(tok('res'), 'getNightlyAvailability', iso(D(0)), 7, 'res'));
ck(r.hotels.length === 1 && r.hotels[0].hotel === 'فندق الصفا', 'موظف مسموح له فندق واحد ⇒ بيوصله الفندق ده بس');
r = J(E.fresh().api(A, 'getNightlyAvailability', iso(D(0)), 500, 'admin'));
ck(r.nights === 70, 'الحد الأقصى 70 ليلة');
ck(/غير صحيح/.test(thr(() => E.fresh().api(A, 'getNightlyAvailability', 'xx', 7, 'admin')) || ''), 'تاريخ غلط ⇒ رسالة واضحة');
// V3.98 — أساس التوافر للحساب على الجهاز
let bs = J(E.fresh().api(A, 'getAvailabilityBasis', 'admin'));
ck(bs.contracts.length === 2 && bs.books.length > 0 && bs.books.every(x => x.length === 5 && typeof x[3] === 'number'), 'الأساس: التعاقدات والحجوزات (فندق/دخول/خروج/غرف/رقم بس)');
ck(!JSON.stringify(bs).includes('عميل') && !JSON.stringify(bs).includes('COL-'), 'الأساس من غير أسماء عملاء ولا حسابات ولا أسعار');
ck(bs.books.every(x => E.sheets.Bookings_Master.find(r => r[0] === x[4])[4] !== 'ملغي'), 'الملغي مش داخل الأساس');
ck(/صلاحية|غير مصرح/.test(thr(() => E.fresh().api(tok('view'), 'getAvailabilityBasis', 'view')) || ''), 'بلا صلاحية التوافر ⇒ الأساس مرفوض');
bs = J(E.fresh().api(tok('res'), 'getAvailabilityBasis', 'res'));
ck(bs.contracts.every(c => c[0] === 'فندق الصفا') && bs.books.every(b => b[0] === 'فندق الصفا'), 'مسموح له فندق واحد ⇒ أساسه بس');
R.done();
