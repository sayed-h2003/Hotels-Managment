// V4.13 — النسخة الاحتياطية اليومية + ملخص الصبح على تليجرام
const { makeEnv, seed, D } = require('../lib/gas-env.js');
const { reporter } = require('../lib/ui.js');
const R = reporter('backup.test'), ck = R.ck;
const J = x => JSON.parse(JSON.stringify(x));
const E = makeEnv(); seed(E);
const tok = u => J(E.fresh().loginUser(u, 'x', {})).token;
const A = tok('admin'), RS = tok('res');
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const thr = f => { try { f(); return ''; } catch (e) { return String(e.message || e); } };
// ── النسخة الاحتياطية ──
let r = J(E.fresh().api(A, 'runBackupNow', 'admin'));
ck(r.ok && /— نسخة \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(r.name) && E.calls.backups.length === 1, 'نسخة يدوية من الأدمن: اتعملت باسم الملف والتاريخ');
ck(/غير مصرح/.test(thr(() => E.fresh().api(RS, 'runBackupNow', 'res'))) && /غير مصرح/.test(thr(() => E.fresh().api(RS, 'getBackupStatus', 'res'))), 'غير الأدمن: ممنوع');
for (let i = 0; i < 32; i++) E.fresh().trigger_dailyBackup();
const live = E.calls.backups.filter(x => !x.trashed);
ck(live.length === 30 && E.calls.backups[0].trashed && !E.calls.backups[32].trashed, 'بيحتفظ بآخر 30 نسخة والأقدم يروح سلة المهملات');
const st = J(E.fresh().api(A, 'getBackupStatus', 'admin'));
ck(st.list.length === 30 && st.last && st.last.ok && st.list[0].at >= st.list[1].at && st.keep === 30, 'حالة النسخ للأدمن: آخر نسخة + القائمة من الأحدث');
E.props.TELEGRAM_BOT_TOKEN = 'T'; E.props.TELEGRAM_CHAT_ID = 'C';
E.calls.backupFail = 'Drive quota'; const f0 = E.calls.fetch.length;
E.fresh().trigger_dailyBackup();
const last = JSON.parse(E.props.BACKUP_LAST);
ck(!last.ok && /Drive quota/.test(last.err) && E.calls.fetch.slice(f0).some(c => /فشلت النسخة الاحتياطية/.test(c.o.payload)), 'لو فشلت: تتسجل وتنبيه على تليجرام');
delete E.calls.backupFail;
// ── ملخص الصبح ──
const tokA = A;
J(E.fresh().api(tokA, 'saveBooking', { contractId: 'K1', clientName: 'وصول الملخص', collectionAccountId: 'COL-1', status: 'مؤكد', checkIn: iso(D(0)), checkOut: iso(D(3)), roomCount: '1', salePrice: '100', notes: '', paymentDate: '' }, 'admin'));
J(E.fresh().api(tokA, 'saveBooking', { contractId: 'K1', clientName: 'ملغي الملخص', collectionAccountId: 'COL-1', status: 'ملغي', checkIn: iso(D(0)), checkOut: iso(D(3)), roomCount: '2', salePrice: '100', notes: '', paymentDate: '' }, 'admin'));
const msg = E.fresh()._buildMorningDigest_();
ck(/☀️ <b>ملخص الصبح — .+ \d{2}\/\d{2}\/\d{4} — .+هـ<\/b>/.test(msg), 'العنوان: اليوم والتاريخ والهجري');
ck(/وصول النهارده/.test(msg) && /وصول الملخص \(1 غرفة\)/.test(msg) && !/ملغي الملخص/.test(msg), 'الوصول فيه الحجز الجديد، والملغي مش محسوب');
ck(/مغادرة النهارده/.test(msg) && /إشغال الليلة/.test(msg) && /أوفر خلال 7 أيام/.test(msg) && /أقساط متأخرة/.test(msg) && /مستحقة خلال أسبوع/.test(msg), 'فيه كل الأقسام');
ck(!/مكة|المدينة/.test(msg) && !/[٠-٩]/.test(msg), 'من غير مكة/مدينة وبأرقام لاتيني');
ck(msg.length <= 3900, 'في حدود طول رسالة تليجرام (' + msg.length + ')');
// إشغال الليلة بنفس حساب التوافر
const na = J(E.fresh().api(A, 'getNightlyAvailability', iso(D(0)), 1, 'admin'));
const h1 = na.hotels.find(h => h.cap[0] > 0);
ck(new RegExp(h1.hotel + ' — ' + h1.booked[0] + ' من ' + (h1.cap[0] + h1.bought[0])).test(msg), 'إشغال الليلة مطابق للتوافر (' + h1.hotel + ')');
const f1 = E.calls.fetch.length;
let s1 = J(E.fresh().api(A, 'sendMorningDigest', true));
ck(s1.sent && E.calls.fetch.length === f1 + 1 && JSON.parse(E.calls.fetch[f1].o.payload).parse_mode === 'HTML', 'إرسال يدوي من الأدمن');
E.fresh().trigger_morningDigest();
ck(E.calls.fetch.length === f1 + 1, 'المشغّل اليومي ما يبعتش تاني في نفس اليوم');
ck(/غير مصرح/.test(thr(() => E.fresh().api(RS, 'sendMorningDigest', true))), 'غير الأدمن: ممنوع يبعت');
// ── تثبيت المشغّلات لوحدها مرة واحدة ──
const t0 = E.calls.triggers.length;
J(E.fresh().api(A, 'pollAppState', 'admin', 'admin', null, true, false, false, null));
ck(E.calls.triggers.slice(t0).includes('trigger_dailyBackup') && E.calls.triggers.slice(t0).includes('trigger_morningDigest') && E.props.TRG_V413 === '1', 'أول نبضة للأدمن: المشغّلين الجداد اتثبتوا');
const t1 = E.calls.triggers.length;
J(E.fresh().api(A, 'pollAppState', 'admin', 'admin', null, true, false, false, null));
ck(E.calls.triggers.length === t1, 'ومش بيتكرر');
// V4.15 — حجم البيانات
const z0 = J(E.fresh().api(A, 'getBackupStatus', 'admin')).size;
ck(z0 && z0.bookings > 0 && z0.bookingsLimit === 4000 && z0.cellPct > 0 && !z0.warn, 'حالة النسخ فيها حجم البيانات (' + z0.bookings + ' حجز، ' + z0.cellPct + '% خلايا)');
const f9 = E.calls.fetch.length; let C9 = E.fresh(); C9.trigger_dailyBackup();
ck(!E.calls.fetch.slice(f9).some(c => /حجم البيانات/.test(c.o.payload)), 'تحت الحد: مفيش تنبيه حجم');
C9 = E.fresh(); C9._BOOKINGS_LOCAL_MAX = Math.ceil(z0.bookings / 0.85); C9.trigger_dailyBackup();
ck(E.calls.fetch.slice(f9).some(c => /تنبيه حجم البيانات/.test(c.o.payload) && /الحجوزات/.test(c.o.payload)), 'فوق 80% من حد الحجوزات: تنبيه على تليجرام');
const f10 = E.calls.fetch.length; C9 = E.fresh(); C9._BOOKINGS_LOCAL_MAX = Math.ceil(z0.bookings / 0.85); C9.trigger_dailyBackup();
ck(!E.calls.fetch.slice(f10).some(c => /حجم البيانات/.test(c.o.payload)), 'التنبيه مرة في الأسبوع بالكتير');
R.done();
