# أماكن الاسم القديم "ميموريا / Memoria"

تاريخ التوليد: 2026-12-23 · للتحديث: `node scripts/brand-locations.mjs`

الخطة: [RENAME_PLAN_HALESSE.md](RENAME_PLAN_HALESSE.md)

| القسم | ملفات | أسطر |
|---|---|---|
| 1. بيتغيّر: نصوص بيشوفها الناس | 82 | 214 |
| 2. بيتغيّر مع النصوص بنفس اللحظة: الترجمة | 2 | 300 |
| 3. بيتغيّر مع الدومين والحسابات: روابط وعناوين | 45 | 74 |
| 4. ما بيتغيّر: أسماء تقنية | 42 | 107 |
| 5. اختياري: تعليقات بالكود وأدوات وفحوصات | 21 | 46 |
| 6. أرشيف: ما بينلمس | 64 | 308 |

> السطر اللي فيه نوعين (مثلاً نص ورابط) بينعد بالقسمين.

# 1. بيتغيّر: نصوص بيشوفها الناس

## public/brand/logo-dark.svg

```
40: <text x="552" y="760" text-anchor="end" fill="#FFF8F3" font-family="Cormorant Garamond Light" font-weight="600" font-size="112">Memoria</text><text x="580" y="7
```

## public/brand/logo-light.svg

```
40: <text x="552" y="760" text-anchor="end" fill="#1A1513" font-family="Cormorant Garamond Light" font-weight="600" font-size="112">Memoria</text><text x="580" y="7
```

## public/brand/og.svg

```
41: <text x="1080" y="250" text-anchor="end" fill="#FFF8F3" font-family="Cormorant Garamond Light" font-weight="600" font-size="104">Memoria</text>
42: <text x="1080" y="360" text-anchor="end" fill="#D8B49E" font-family="Amiri" font-weight="700" font-size="88">ميموريا</text>
```

## public/game/game.js

```
732: const SITE_NAME='Memoria · ميموريا';
```

## public/manifest.webmanifest

```
2: "name": "Memoria",
3: "short_name": "Memoria",
```

## public/offline.html

```
7: <title>بلا اتصال — Memoria</title>
24: <div class="brand">Memoria</div>
```

## public/sw.js

```
175: self.registration.showNotification(title || "Memoria", {
```

## src/components/BookingExtras.tsx

```
253: <input value={subLink} onChange={(e) => setSubLink(e.target.value)} maxLength={500} dir="ltr" placeholder={tr("رابط أعمالها (ميموريا أو إنستغرام)")}
332: <span>{tr("لم تؤكّد المصوّرة جاهزيتها بعد. تواصلي معها الآن من الرقم أسفل الصفحة، وإن لم تردّ راسلي فريق ميموريا.")}</span>
361: {late && <div className="mt-1 text-xs">{tr("راسلي المصوّرة من أسفل الصفحة، وإن لم تردّ راسلي فريق ميموريا.")}</div>}
527: {!r.is_published && <p className="mt-1 text-xs text-muted-foreground">{tr("بانتظار مراجعة فريق ميموريا قبل النشر.")}</p>}
556: <div className="font-medium">{tr("سجل هذا الرقم على ميموريا (آخر سنة)")}</div>
```

## src/components/ChatReport.tsx

```
30: <p className="mt-2 text-sm text-muted-foreground">{tr("فريق ميموريا يراجعه ويتواصل معكِ. الطرف الآخر لا يعرف بالبلاغ.")}</p>
```

## src/components/PhotographerTour.tsx

```
46: title: G("أهلاً بكِ في ميموريا 👋", "أهلاً بك في ميموريا 👋"),
```

## src/components/ReportProfile.tsx

```
48: <p className="mt-2 text-sm text-muted-foreground">{tr("فريق ميموريا يراجعه الآن، وإن ثبت نخفي الصفحة فوراً ونتواصل معكِ.")}</p>
53: <p className="text-xs text-muted-foreground">{tr("يصل البلاغ لفريق ميموريا مباشرة، ولا تعرف صاحبة الصفحة من أرسله.")}</p>
```

## src/components/VerifiedBadge.tsx

```
11: "تمت مراجعة الملف يدوياً من فريق ميموريا",
16: "تمت مراجعة الملف يدوياً من فريق ميموريا",
25: <span className={`inline-flex shrink-0 ${className}`} title={m ? t("مصوّر موثّق من ميموريا") : t("مصوّرة موثّقة من ميموريا")} role="img" aria-label={m ? t("مصوّ
35: aria-label={m ? t("مصوّر موثّق من ميموريا، اضغطي لمعرفة المعنى") : t("مصوّرة موثّقة من ميموريا، اضغطي لمعرفة المعنى")}
39: {m ? t("مصوّر موثّق من ميموريا") : t("مصوّرة موثّقة من ميموريا")}
```

## src/components/VerifyBookingPanel.tsx

```
42: ? `https://wa.me/${verify.whatsapp_number}?text=${encodeURIComponent(t("رمز تأكيد حجزي في ميموريا: {0}", [verify.whatsapp_code]))}`
```

## src/components/dashboard/GoogleConnectCard.tsx

```
91: t("نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمكِ، وتظهر حجوزاتكِ فوراً في تقويم «Memoria» على هاتفكِ. لا نرى عناوين مواعيدكِ — ف
92: t("نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمك، وتظهر حجوزاتك فوراً في تقويم «Memoria» على هاتفك. لا نرى عناوين مواعيدك — فقط إ
```

## src/components/dashboard/NotifyChannelsCard.tsx

```
118: <div>{t("بتفتح محادثة «Memoria ميموريا» — اضغطي زر")}{" "}<b>START</b>{" "}{t("(أو «ابدأ») أسفل الشاشة")}</div>
```

## src/components/search/CompareMode.tsx

```
53: { label: "حجوزات مكتملة عبر ميموريا", score: (d) => d.completed_count || null, better: "high", cell: (d) => d.completed_count || "—" },
61: { label: "على ميموريا منذ",
176: {t("«الأفضل» يُحسب من بيانات المصوّرات على ميموريا فقط. التقييمات والحجوزات المكتملة تأتي من حجوزات حقيقية عبر المنصّة.")}
```

## src/components/site/FirstVisitIntro.tsx

```
62: const LETTERS = "MEMORIA".split("");
223: {tr("ميموريا")}
```

## src/components/site/Footer.tsx

```
49: <div className="font-serif text-xl mb-2">Memoria <span className="text-muted-foreground text-base">{t("· ميموريا")}</span></div>
56: <li><Link to="/for-clients" className="inline-block py-1.5 hover:text-gold">{t("لماذا ميموريا")}</Link></li>
97: <span>{t("© {0} Memoria · ميموريا. صُمِّم بعناية في إربد.", [new Date().getFullYear()])}</span>
```

## src/components/site/Header.tsx

```
169: <div className="font-serif text-lg tracking-wide">Memoria <span className="text-muted-foreground text-sm">{t("ميموريا")}</span></div>
```

## src/components/site/PhotographerBrand.tsx

```
20: <Link to="/" className="px-2 text-xs text-muted-foreground hover:text-gold">{t("عبر Memoria")}</Link>
35: <p className="mx-auto max-w-xl leading-relaxed">{t("الاتفاق والدفع والتسليم بينكِ وبين {0} مباشرة. Memoria أداة حجز فقط، وليست طرفاً في الاتفاق.", [name])}</p>
37: <Link to="/" className={link}>{t("صفحة الحجز عبر Memoria")}</Link>
```

## src/components/site/PwaInstallPrompt.tsx

```
107: {t("أضيفي ميموريا لهاتفك")}
```

## src/components/site/SeoLanding.tsx

```
46: provider: { "@type": "Organization", name: "Memoria", url: crumbs[0]?.url },
81: <h2 className="font-serif text-xl sm:text-2xl mt-8 sm:mt-10 mb-2 sm:mb-3">{t("كيف يتم الحجز على Memoria")}</h2>
```

## src/content/blog.ts

```
51: "حين تجدين مصوّرة تعجبك، ابحثي عن ما يؤكد أنها جادة وملتزمة. على Memoria تحمل بعض الملفات شارة «موثّقة» بعد مراجعتنا للهوية والأعمال، والتقييمات لا تُكتب إلا من
59: "ويفضّل أن تتفقا على كل شيء كتابةً، من التاريخ والساعات إلى طريقة التسليم. على Memoria يُوثّق هذا في الحجز نفسه، وتتابعين مراحله من صفحة خاصة بك.",
120: "حين تتحدثين عن المال، اطلبي الوضوح من البداية. اسألي عن مبلغ العربون ومتى يُدفع، وماذا يحدث إن غيّرتِ التاريخ أو أُلغي الحجز. اقرئي سياسة الإلغاء المكتوبة، فهي
134: "بعد أن تتفقا، تأكدي أن النقاط الأساسية مكتوبة: التاريخ، الساعات، الموقع، عدد الصور، موعد التسليم، العربون وبقية المبلغ. إن كنتِ تحجزين عبر Memoria فإن صفحة الت
213: "ضعي الباقات التي تعجبك بجانب بعضها واكتبي لكل واحدة: الساعات، الفريق، الصور، التسليم، الرسوم الإضافية. حين تتساوى هذه البنود يصبح الفرق في السعر مفهوماً. على M
```

## src/content/seo.ts

```
31: "الحجز عبر Memoria يمرّ بخطوات واضحة: تتصفّحين ملفات المصوّرات، وتقارنين الباقات وأعمال كل مصوّرة، ثم ترسلين طلب الحجز بتاريخك. بعد موافقة المصوّرة تحوّلين العر
35: q: t("كيف أحجز مصوّرة أعراس في {0} عبر Memoria؟", [cityName]),
56: title: "مصورة أعراس في عمّان: كيف تختارين وتحجزين | Memoria",
62: "في المدن الكبيرة يزداد الطلب على بعض التواريخ، خصوصاً أيام نهاية الأسبوع في مواسم الأعراس. تقويم كل مصوّرة على Memoria يُظهر الأيام المحجوزة، فتعرفين من البداي
69: title: "مصورة أعراس في إربد: كيف تختارين وتحجزين | Memoria",
82: title: "مصورة أعراس في الزرقاء: كيف تختارين وتحجزين | Memoria",
95: title: "مصورة أعراس في العقبة: كيف تختارين وتحجزين | Memoria",
108: title: "مصورة أعراس في السلط: كيف تختارين وتحجزين | Memoria",
121: title: "مصورة أعراس في مادبا: كيف تختارين وتحجزين | Memoria",
134: title: "مصورة أعراس في جرش: كيف تختارين وتحجزين | Memoria",
170: title: "مصورة حفل زفاف في الأردن: كيف تختارين وتحجزين | Memoria",
184: title: "مصورة خطوبة في الأردن: كيف تختارين وتحجزين | Memoria",
198: title: "مصورة ليلة الحنّاء في الأردن: كيف تختارين وتحجزين | Memoria",
212: title: "مصورة تخرّج في الأردن: كيف تختارين وتحجزين | Memoria",
226: title: "مصورة مولود جديد في الأردن: كيف تختارين وتحجزين | Memoria",
```

## src/lib/admin.functions.ts

```
575: title: "أُلغي الحجز من إدارة ميموريا",
```

## src/lib/booking.functions.ts

```
539: throw new Error(tr("التقييم متاح للحجوزات التي تمّت عبر ميموريا فقط."));
```

## src/lib/contracts.functions.ts

```
45: subject: "تم توقيع عقد حجزكِ — ميموريا",
49: "إن لم تكوني أنتِ من وقّع، راسلي فريق ميموريا فوراً من صفحة الحجز.",
```

## src/lib/email.functions.ts

```
58: <div style="font-family:Georgia,serif;font-size:22px;color:#a07a32;">Memoria</div>
69: رسالة آلية من Memoria — لا داعي للرد مباشرة.
```

## src/lib/email.server.ts

```
119: <div style="font-family:Georgia,serif;font-size:22px;color:#a07a32;letter-spacing:0.5px;">Memoria</div>
130: هذه رسالة آلية من Memoria — لا داعي للرد عليها مباشرة.
247: subject: args.day === 1 ? "صفحتك على ميموريا تنتظرك" : "خطوة واحدة وتظهر صفحتك للعرائس",
250: <p>سجّلتِ في ميموريا ولم تُنشر صفحتك بعد، لذلك لا تراها العرائس في البحث.</p>
276: <p>ينتهي اشتراكك في Memoria خلال <strong>${args.days_left}</strong> أيام.</p>
326: <p>شكراً لاستخدامك Memoria.</p>`);
```

## src/lib/extras.functions.ts

```
164: throw new Error(tr("مجموع الملاحق على هذا الحجز لا يتجاوز {0} د.أ (نصف سعر الباقة). للمبالغ الأكبر تواصلي مع فريق ميموريا.", [Math.round(cap)]));
```

## src/lib/google-calendar.server.ts

```
127: body: JSON.stringify({ summary: "Memoria — الحجوزات", timeZone: TZ, description: "حجوزات ميموريا (تُحدَّث تلقائياً)" }),
207: description: `حجز ميموريا\n${appUrl()}/dashboard/bookings/${b.id}`,
```

## src/lib/payments.functions.ts

```
164: description: t("اشتراك Memoria — {0} {1}", [data.months, data.months === 1 ? "شهر" : "أشهر"]),
```

## src/lib/payments.server.ts

```
347: descriptor: "Memoria Subscription",
468: "line_items[0][price_data][product_data][name]": `اشتراك Memoria — ${args.months} ${args.months === 1 ? "شهر" : "أشهر"}`,
```

## src/lib/paytabs.functions.ts

```
68: description: `Memoria ${plan.name} — ${plan.months === 12 ? t("اشتراك سنوي") : t("اشتراك شهري")}`,
71: customer: { name: (prof as any)?.display_name || (prof as any)?.username || "Memoria", email },
```

## src/lib/push.functions.ts

```
29: await sendPushToUser(context.userId, { title: "ميموريا", body: "✅ الإشعارات شغّالة. هيك رح يوصلك كل طلب جديد.", link: "/dashboard" });
```

## src/lib/recover.functions.ts

```
65: const emailHtml = t("<div dir=\"rtl\" style=\"font-family: sans-serif;\"> <h2>مرحباً {0}،</h2> <p>طلبتم استرداد روابط التتبع لحجوزاتكم النشطة على منصة Memoria.<
75: subject: t("روابط تتبع حجوزاتك — Memoria"),
96: photographer_name: "Memoria Support",
```

## src/lib/stepup.server.ts

```
47: if (!isEmailConfigured()) throw new Error("الإرسال بالإيميل غير متاح حالياً. راسلي فريق ميموريا.");
56: subject: `رمز تأكيد ${PURPOSE_TEXT[purpose]} — ميموريا`,
65: if (!r.ok) throw new Error("تعذّر إرسال الرمز إلى بريدكِ. راسلي فريق ميموريا ونكمل لكِ العملية.");
```

## src/lib/telegram.functions.ts

```
58: const ok = await sendTelegramToPhotographer(context.userId, "✅ رسالة تجربة من ميموريا. هيك رح توصلك إشعارات الحجوزات.");
```

## src/lib/verification.server.ts

```
169: <p>لتأكيد طلب الحجز على ميموريا، أدخلي هذا الرمز في صفحة الحجز:</p>
```

## src/lib/whatsapp.server.ts

```
193: `لأي استفسار، يُرجى التواصل معنا عبر Memoria.`,
209: return `مرحباً ${client_name}، تحديث من Memoria بخصوص حجزك مع ${photographer_name}.`;
```

## src/routes/__root.tsx

```
141: { name: "apple-mobile-web-app-title", content: "Memoria" },
142: { title: tr("Memoria (ميموريا) — ذاكرة يومكِ، محفوظة بأمان") },
143: { name: "description", content: tr("ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب.") },
144: { property: "og:title", content: tr("Memoria (ميموريا) — ذاكرة يومكِ، محفوظة بأمان") },
145: { property: "og:description", content: tr("ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب
152: { name: "twitter:title", content: tr("Memoria (ميموريا) — ذاكرة يومكِ، محفوظة بأمان") },
153: { name: "twitter:description", content: tr("ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس.") },
201: name: "Memoria",
```

## src/routes/_authenticated/admin.contact-messages.tsx

```
147: href={selectedMsg.email ? t("mailto:{0}?subject=ردّ على رسالتك — Memoria", [selectedMsg.email]) : `https://wa.me/${waNumber(selectedMsg.phone)}`}
```

## src/routes/_authenticated/dashboard.bookings.$id.tsx

```
476: `أي اتفاق إضافي (خدمة أو مبلغ أو تغيير) لا يُعتدّ به إلا إذا أُضيف كملحق على ميموريا ووافقت عليه العميلة.`,
```

## src/routes/_authenticated/dashboard.calendar.tsx

```
180: const outlookSubscribeUrl = exportUrl ? `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(exportUrl)}&name=${encodeURIComponent("Memoria"
298: {g(t("نقرة واحدة واختاري تطبيقكِ. الحجوزات والأيام المحجوبة تظهر كتقويم «Memoria» منفصل للقراءة فقط."), t("نقرة واحدة واختر تطبيقك. الحجوزات والأيام المحجوبة تظ
```

## src/routes/_authenticated/dashboard.profile.tsx

```
479: {g(tr("التوثيق يعني أن فريق ميموريا راجع ملفكِ وتأكّد أن الأعمال والهوية حقيقية. الموثّقات يحصلن على شارة"), tr("التوثيق يعني أن فريق ميموريا راجع ملفك وتأكّد أ
548: { key: "marketing", label: tr("عروض وأخبار ميموريا") },
```

## src/routes/_authenticated/dashboard.recap.tsx

```
65: await navigator.share({ files: [file], title: t("سنتي {0} مع Memoria", [r.year]) });
213: ctx.fillText(t("Memoria · ميموريا"), W / 2, H - 170);
```

## src/routes/_authenticated/dashboard.referrals.tsx

```
49: const shareText = g(tr("مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّلي من هنا واستخدميه مجاناً حتى أول ع
```

## src/routes/_authenticated/dashboard.subscription.tsx

```
133: if (result === "success") toast.success(t("اشتراكك فعّال ✓ شكراً لثقتك بميموريا"));
425: <li>{g(t("ادفعي"), t("ادفع"))} <span className="text-foreground font-semibold">{t("{0} د.أ", [amount])}</span>{" "}{t("بنفس بريدك المسجّل في Memoria.")}</li>
```

## src/routes/_authenticated/onboarding.tsx

```
25: { title: tr("إعداد حسابك — Memoria") },
58: { icon: Sparkles, title: g(tr("مرحباً بكِ في Memoria"), tr("مرحباً بك في Memoria")), desc: tr("٤ خطوات قصيرة تستغرق أقل من ٥ دقائق — بعدها ملفك جاهز لاستقبال أو
```

## src/routes/about.tsx

```
11: { title: t("من نحن — Memoria · ميموريا") },
12: { name: "description", content: t("ميموريا منصّة أردنية متخصّصة في تنظيم حجوزات مصوّرات الأعراس. تعرّفي على قصّتنا، رؤيتنا، والكيان الذي يقف خلف المنصّة.") },
13: { property: "og:title", content: t("من نحن — Memoria · ميموريا") },
14: { property: "og:description", content: t("قصّة ميموريا: لماذا بدأنا، وما الذي نؤمن به.") },
30: {t("ميموريا منصّة أردنية متخصّصة، أُسّست لتنظيم رحلة حجز مصوّرات الأعراس من البحث حتى التسليم — بعيداً عن فوضى الرسائل، الأسعار الغامضة، والمواعيد المتداخلة.")}
```

## src/routes/api/public/hooks/booking-deadlines.ts

```
367: `تغيّرت بيانات استلام العربون في حسابك على ميموريا (${new Date(ev.created_at).toLocaleString("ar-JO", { timeZone: "Asia/Amman" })}).`,
```

## src/routes/api/public/hooks/email-reminders.ts

```
410: subject: "انتهى اشتراكك في Memoria — جدّد الآن",
417: <div style="font-family:Georgia,serif;font-size:22px;color:#a07a32;">Memoria</div>
423: <p>للأسف انتهى اشتراكك في Memoria اليوم. تم إخفاء ملفك الشخصي مؤقتاً من نتائج البحث.</p>
431: هذه رسالة آلية من Memoria — لا داعي للرد عليها مباشرة.
```

## src/routes/api/public/hooks/telegram.ts

```
33: "أهلاً 👋 هذا بوت إشعارات ميموريا.",
36: "1. افتحي ميموريا ← لوحة التحكم ← الملف الشخصي ← «الإشعارات».",
58: : "الرمز غير صحيح أو مستخدم. ارجعي لميموريا واضغطي «فتح تيليغرام والربط» من جديد لتحصلي على رمز جديد.");
```

## src/routes/api/public/ical.$token.ts

```
57: "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Memoria//AR//", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
58: `X-WR-CALNAME:${esc(`Memoria - ${profile.display_name ?? ""}`)}`,
```

## src/routes/app.tsx

```
16: { title: t("حمّل تطبيق Memoria على هاتفك | Memoria") },
19: content: t("ثبّتي Memoria كتطبيق على هاتفك (iPhone أو Android) أو على سطح المكتب — يعمل دون متجر، بسرعة، ومع أيقونة على الشاشة الرئيسية."),
51: other: "ثبّت تطبيق Memoria",
57: { icon: Home, label: "اضغطي «إضافة» وانتهى", desc: "ستظهر أيقونة Memoria على شاشتك الرئيسية" },
121: {t("يمكنك الآن فتح Memoria مباشرة من شاشتك الرئيسية")}
```

## src/routes/ask.$token.tsx

```
13: head: () => ({ meta: [{ title: "سؤالكِ للمصوّرة — ميموريا" }, { name: "robots", content: "noindex" }] }),
```

## src/routes/blog.$slug.tsx

```
22: { title: `${p.title} | Memoria` },
44: author: { "@type": "Organization", name: "Memoria" },
45: publisher: { "@type": "Organization", name: "Memoria", url: SITE_URL },
54: { "@type": "ListItem", position: 1, name: "Memoria", item: SITE_URL },
```

## src/routes/blog.index.tsx

```
9: const TITLE = "مدوّنة Memoria — نصائح لتصوير الأعراس والمناسبات";
31: { "@type": "ListItem", position: 1, name: "Memoria", item: SITE_URL },
```

## src/routes/contact.tsx

```
15: { title: t("تواصلي معنا — Memoria · ميموريا") },
16: { name: "description", content: t("فريق ميموريا هنا للمساعدة في الحجوزات، الاشتراكات، والاستفسارات. أرسلي رسالتك وسنردّ خلال يومي عمل.") },
17: { property: "og:title", content: t("تواصلي معنا — Memoria · ميموريا") },
56: const subject = encodeURIComponent(t("[ميموريا] رسالة من {0}", [name]));
```

## src/routes/contracts.$token.tsx

```
19: { title: t("توقيع عقد التصوير — ميموريا") },
21: { property: "og:title", content: t("توقيع عقد التصوير — ميموريا") },
```

## src/routes/faq.tsx

```
12: { title: t("الأسئلة الشائعة — Memoria · ميموريا") },
13: { name: "description", content: t("إجابات لأكثر الأسئلة شيوعاً حول الحجز، الدفع، الإلغاء، التقييمات، والاشتراكات على منصّة ميموريا.") },
14: { property: "og:title", content: t("الأسئلة الشائعة — Memoria") },
```

## src/routes/for-clients.tsx

```
12: { title: t("للعملاء — لماذا Memoria؟ | حجز مصوّرات الأعراس بثقة") },
14: { property: "og:title", content: t("للعملاء — لماذا Memoria؟") },
50: {t("Memoria منصّة متخصّصة في مصوّرات الأعراس في الأردن. ترين السعر وسياسة الإلغاء قبل التحويل، ويبقى إيصال العربون وتفاصيل الاتفاق محفوظة في صفحة حجزكِ.")}
63: <h2 className="font-serif text-3xl sm:text-4xl">{t("ثلاثة أسباب لاختيار Memoria")}</h2>
```

## src/routes/for-photographers.tsx

```
13: { title: t("للمصوّرات — انضمي إلى Memoria | إدارة كاملة لأعمال التصوير") },
15: { property: "og:title", content: t("للمصوّرات — انضمي إلى Memoria") },
58: {t("Memoria ليست فقط منصّة عرض — بل نظام إدارة متكامل صُمّم خصيصاً لمصوّرات الأعراس في الأردن. حجوزات، عقود، عرابين، تسليم صور، تقارير، وقوالب واتساب — كل ذلك ب
```

## src/routes/forgot-password.tsx

```
15: { title: t("استعادة كلمة المرور | Memoria") },
```

## src/routes/game.tsx

```
10: { title: t("اهربي يا عروس — Memoria · ميموريا") },
11: { name: "description", content: t("لعبة ميموريا: اهربي من العريس واكسري رقمك القياسي، ثم شاركي نتيجتك.") },
12: { property: "og:title", content: t("اهربي يا عروس — Memoria") },
```

## src/routes/guide.tsx

```
20: { title: t("كيف يعمل الموقع — رحلة العروس والمصوّرة | Memoria") },
22: { property: "og:title", content: t("كيف يعمل Memoria — رحلتك خطوة بخطوة") },
174: Memoria
248: {t("لماذا Memoria أفضل؟")}
274: <div className="border-e px-4 py-3 text-center sm:py-4">Memoria</div>
```

## src/routes/index.tsx

```
23: { title: tr("Memoria · ميموريا | حجز مصوّرات المناسبات في الأردن") },
25: { property: "og:title", content: tr("Memoria · ميموريا | تصوير المناسبات") },
30: { name: "twitter:title", content: tr("Memoria · ميموريا") },
62: <div className="font-serif text-xl tracking-wide">Memoria <span className="text-muted-foreground text-base">{tr("ميموريا")}</span></div>
302: <span className="eyebrow">Memoria</span>
634: <div className="eyebrow mb-3">{tr("مختارات ميموريا")}</div>
```

## src/routes/login.tsx

```
18: { title: t("تسجيل الدخول — Memoria · ميموريا") },
19: { name: "description", content: t("سجّلي الدخول إلى حساب Memoria لإدارة حجوزاتك، ملفك الشخصي، وباقاتك.") },
```

## src/routes/occasion.$type.tsx

```
23: { name: "Memoria", url: SITE_URL },
```

## src/routes/offer.$token.tsx

```
16: { title: t("عرض السعر — ميموريا") },
18: { property: "og:title", content: t("عرض السعر — ميموريا") },
```

## src/routes/photographers/$username.tsx

```
98: ? tr("{0}، {1}{2}. باقات تبدأ من {3} د.أ. شاهدي الأعمال والأسعار واطلبي موعدكِ عبر Memoria.", [name, role, city, minPrice])
99: : tr("استعرضي أعمال وأسعار {0}{1} واحجزي موعدكِ مباشرة عبر Memoria.", [name, city]);
105: { title: tr("{0} — {1}{2} | Memoria", [name, role, city]) },
719: <p className="text-sm text-muted-foreground leading-loose mb-5">{pg(profile?.gender, tr("هذه المصوّرة لا تستقبل طلبات حجز جديدة عبر ميموريا في الوقت الحالي."), 
1234: <a href={`https://wa.me/?text=${encodeURIComponent(tr("رابط تتبّع حجزي في ميموريا:") + fullUrl)}`} target="_blank" rel="noopener noreferrer"
1574: <Link to="/terms" className="text-gold underline">{" "}{tr("الشروط والأحكام")}</Link>{tr("، وأقرّ بأن الاتفاق بيني وبين مقدّم الخدمة مباشرة وMemoria ليست طرفاً 
```

## src/routes/photographers/join.tsx

```
20: { title: tr("انضمي كمصوّرة — Memoria · ميموريا") },
21: { name: "description", content: tr("انضمي إلى Memoria وابدئي استقبال حجوزات مباشرة من العميلات، بأدوات إدارة كاملة وبدون عمولة.") },
22: { property: "og:title", content: tr("انضمي كمصوّرة — Memoria") },
212: <h1 className="font-serif text-3xl sm:text-4xl">{tr("انضمي إلى ميموريا")}</h1>
217: {tr("بإنشاء الحساب توافقين على")}{" "}<Link to="/terms" className="text-gold underline">{tr("الشروط والأحكام")}</Link>{" "}{tr("و")}<Link to="/privacy" classNam
```

## src/routes/pricing.tsx

```
18: { title: t("الباقات والأسعار — Memoria · ميموريا") },
19: { name: "description", content: t("باقات اشتراك مرنة للمصوّرات على منصّة ميموريا — بدون عمولة على الحجوزات، وأدوات كاملة لإدارة الأعمال.") },
20: { property: "og:title", content: t("الباقات والأسعار — Memoria") },
110: <h3 className="font-serif text-2xl mb-1">{t("اشتراك ميموريا")}</h3>
```

## src/routes/privacy.tsx

```
9: { title: tr("سياسة الخصوصية — Memoria") },
10: { name: "description", content: tr("كيف نجمع بياناتك ونستخدمها ونحميها على منصة Memoria لحجوزات مصوّرات الأعراس في الأردن.") },
```

## src/routes/recover.tsx

```
14: { title: t("استرداد رابط الحجز — Memoria") },
15: { name: "description", content: t("استعيدي روابط تتبع حجوزاتك على منصة ميموريا.") },
```

## src/routes/refund-policy.tsx

```
9: { title: tr("سياسة الإلغاء — Memoria · ميموريا") },
10: { name: "description", content: tr("كيف يعمل الإلغاء على منصّة ميموريا: العربون حسب سياسة كل مصوّرة، والاشتراك غير قابل للاسترداد.") },
11: { property: "og:title", content: tr("سياسة الإلغاء والاسترداد — Memoria") },
31: {tr("ميموريا منصّة تنظيمية لإدارة الحجوزات.")}{" "}<strong>{tr("المنصّة لا تستلم أموال الحجز ولا تحتفظ بها")}</strong>{tr("؛ العربون يُحوَّل مباشرة من العميلة إ
```

## src/routes/reset-password.tsx

```
14: { title: t("إعادة تعيين كلمة المرور | Memoria") },
```

## src/routes/review.$token.tsx

```
19: { title: tr("قيّمي تجربتك — ميموريا") },
21: { property: "og:title", content: tr("قيّمي تجربتك — ميموريا") },
```

## src/routes/search.tsx

```
59: { title: tr("مصوّرات أعراس في الأردن — ابحثي واحجزي | Memoria") },
```

## src/routes/terms.tsx

```
9: { title: tr("الشروط والأحكام — Memoria") },
10: { name: "description", content: tr("شروط استخدام منصة Memoria لحجوزات مصوّرات الأعراس في الأردن: الحجز، العربون، الإلغاء، والتسليم.") },
28: {tr("Memoria أداة إلكترونية لعرض أعمال المصوّرات وتنظيم الحجز. هي وسيط تقني فقط: ليست طرفاً في اتفاق التصوير، ولا وكيلة عن أي طرف، ولا جهة توظيف للمصوّرة، ولا ض
46: {tr("كل ما ينشأ بين العميلة والمصوّرة مسؤوليتهما وحدهما، ومنه: جودة التصوير، الحضور والمواعيد، التأخير، الإلغاء، العربون وباقي المبلغ وإرجاعهما، فقدان الصور أو 
52: {tr("يُحلّ الخلاف بين الطرفين مباشرة وودّياً. إذا لم يتفقا فلكل منهما اللجوء إلى الجهة المختصة ضد الطرف الآخر وحده. يوافق الطرفان على عدم إدخال Memoria في خلافه
55: {tr("أي ملاحظة على خدمة Memoria نفسها تُرسل إلينا كتابةً عبر صفحة التواصل، ونسعى لحلّها ودّياً خلال 30 يوماً قبل أي إجراء آخر. وفي كل الأحوال لا تتجاوز مسؤولية 
```

## src/routes/track.$token.tsx

```
45: { title: t("متابعة حجزك — ميموريا") },
47: { property: "og:title", content: t("متابعة حجزك — ميموريا") },
```

## src/routes/wedding-photographer.$city.tsx

```
25: { name: "Memoria", url: SITE_URL },
```

# 2. بيتغيّر مع النصوص بنفس اللحظة: الترجمة

## scripts/i18n/keys.json

```
50: "Memoria (ميموريا) — ذاكرة يومكِ، محفوظة بأمان": [
53: "ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب.": [
56: "ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس.": [
142: "ميموريا": [
150: "· ميموريا": [
168: "لماذا ميموريا": [
263: "© {0} Memoria · ميموريا. صُمِّم بعناية في عمّان.": [
431: "أضيفي ميموريا لهاتفك": [
457: "كيف يتم الحجز على Memoria": [
485: "Memoria · ميموريا — منصّة تصوير المناسبات في الأردن": [
491: "Memoria · ميموريا — تصوير المناسبات": [
497: "Memoria · ميموريا": [
707: "ميزة التوفر الفوري خلتني أقدر أرتب أموري خلال ساعات، بدل ما أنتظر أيام عشان أسمع رد المصورات. الصور وصلتني أسرع من المتوقع، شكراً ميموريا.": [
722: "من نحن — Memoria · ميموريا": [
725: "ميموريا منصّة أردنية متخصّصة في تنظيم حجوزات مصوّرات الأعراس. تعرّفي على قصّتنا، رؤيتنا، والكيان الذي يقف خلف المنصّة.": [
728: "قصّة ميموريا: لماذا بدأنا، وما الذي نؤمن به.": [
734: "ميموريا منصّة أردنية متخصّصة، أُسّست لتنظيم رحلة حجز مصوّرات الأعراس من البحث حتى التسليم — بعيداً عن فوضى الرسائل، الأسعار الغامضة، والمواعيد المتداخلة.": [
768: "الباقات والأسعار — Memoria · ميموريا": [
771: "باقات اشتراك مرنة للمصوّرات على منصّة ميموريا — بدون عمولة على الحجوزات، وأدوات كاملة لإدارة الأعمال.": [
774: "الباقات والأسعار — Memoria": [
879: "الأسئلة الشائعة — Memoria · ميموريا": [
882: "إجابات لأكثر الأسئلة شيوعاً حول الحجز، الدفع، الإلغاء، التقييمات، والاشتراكات على منصّة ميموريا.": [
885: "الأسئلة الشائعة — Memoria": [
966: "للعملاء — لماذا Memoria؟ | حجز مصوّرات الأعراس بثقة": [
972: "للعملاء — لماذا Memoria؟": [
1062: "Memoria منصّة متخصّصة في مصوّرات الأعراس في الأردن. اخترنا لكِ أفضل المصوّرات، تحقّقنا منهنّ، ووفّرنا أدوات حماية وتتبّع لكل خطوة من خطوات حجزكِ.": [
1074: "١٢ سبباً لاختيار Memoria": [
1083: "للمصوّرات — انضمي إلى Memoria | إدارة كاملة لأعمال التصوير": [
1089: "للمصوّرات — انضمي إلى Memoria": [
1197: "Memoria ليست فقط منصّة عرض — بل نظام إدارة متكامل صُمّم خصيصاً لمصوّرات الأعراس في الأردن. حجوزات، عقود، عرابين، تسليم صور، تقارير، وقوالب واتساب — كل ذلك بالع
1227: "تواصلي معنا — Memoria · ميموريا": [
1230: "فريق ميموريا هنا للمساعدة في الحجوزات، الاشتراكات، والاستفسارات. أرسلي رسالتك وسنردّ خلال 24 ساعة.": [
1242: "[ميموريا] رسالة من {0}": [
1314: "سياسة الخصوصية — Memoria": [
1317: "كيف نجمع بياناتك ونستخدمها ونحميها على منصة Memoria لحجوزات مصوّرات الأعراس في الأردن.": [
1382: "الشروط والأحكام — Memoria": [
1385: "شروط استخدام منصة Memoria لحجوزات مصوّرات الأعراس في الأردن: الحجز، العربون، الإلغاء، والتسليم.": [
1391: "Memoria منصة تنظيمية تربط العميلات بمصوّرات الأعراس في الأردن. المنصة ليست طرفاً في عقد التصوير نفسه؛ العقد يُبرم مباشرة بين العميلة والمصوّرة.": [
1442: "سياسة الإلغاء — Memoria · ميموريا": [
1445: "العربون والاشتراك غير قابلين للاسترداد. كيف يعمل الإلغاء على منصّة ميموريا ومن المسؤول عن ماذا.": [
1448: "سياسة الإلغاء والاسترداد — Memoria": [
1457: "ميموريا منصّة تنظيمية لإدارة الحجوزات.": [
1514: "كيف يعمل الموقع — رحلة العميل والمصور | Memoria": [
1520: "كيف يعمل Memoria — رحلتك خطوة بخطوة": [
1664: "لماذا Memoria أفضل؟": [
1792: "مصوّرات أعراس في الأردن — ابحثي واحجزي | Memoria": [
2052: "تسجيل الدخول — Memoria · ميموريا": [
2055: "سجّلي الدخول إلى حساب Memoria لإدارة حجوزاتك، ملفك الشخصي، وباقاتك.": [
2167: "استعادة كلمة المرور | Memoria": [
2218: "إعادة تعيين كلمة المرور | Memoria": [
2263: "استرداد رابط الحجز — Memoria": [
2266: "استعيدي روابط تتبع حجوزاتك على منصة ميموريا.": [
2305: "حمّل تطبيق Memoria على هاتفك | Memoria": [
2308: "ثبّتي Memoria كتطبيق على هاتفك (iPhone أو Android) أو على سطح المكتب — يعمل دون متجر، بسرعة، ومع أيقونة على الشاشة الرئيسية.": [
2320: "ثبّت تطبيق Memoria": [
2338: "ستظهر أيقونة Memoria على شاشتك الرئيسية": [
2362: "يمكنك الآن فتح Memoria مباشرة من شاشتك الرئيسية": [
2416: "انضمي كمصوّرة — Memoria · ميموريا": [
2419: "انضمي إلى Memoria وابدئي استقبال حجوزات مباشرة من العميلات، بأدوات إدارة كاملة وبدون عمولة.": [
2422: "انضمي كمصوّرة — Memoria": [
2479: "انضمي إلى ميموريا": [
2603: "حجوزات مكتملة عبر ميموريا": [
2614: "على ميموريا منذ": [
2653: "«الأفضل» يُحسب من بيانات المصوّرات على ميموريا فقط. التقييمات والحجوزات المكتملة تأتي من حجوزات حقيقية عبر المنصّة.": [
2692: "تمت مراجعة الملف يدوياً من فريق ميموريا": [
2695: "مصوّرة موثّقة من ميموريا": [
2701: "مصوّرة موثّقة من ميموريا، اضغطي لمعرفة المعنى": [
2773: "استعرض أعمال وأسعار المصوّرة {0}{1} واحجز موعدك مباشرة عبر Memoria.": [
2776: "{0} — مصوّرة أعراس{1} | Memoria": [
2803: "Memoria · العدد ٠١": [
2916: "مرحباً! شاهدت أعمالك الرائعة على منصة Memoria، وأود الاستفسار عن باقات التصوير لحفل زفافي..": [
3032: "رابط تتبّع حجزي في ميموريا:": [
3310: "مرحباً! شاهدت أعمالك على ميموريا وأود الاستفسار عن باقات التصوير لحفل زفافي.": [
3316: "عرض السعر — ميموريا": [
3386: "توقيع عقد التصوير — ميموريا": [
3466: "متابعة حجزك — ميموريا": [
3958: "قيّمي تجربتك — ميموريا": [
4134: "رمز تأكيد حجزي في ميموريا: {0}": [
4593: "نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمكِ، وتظهر حجوزاتكِ فوراً في تقويم «Memoria» على هاتفكِ. لا نرى عناوين مواعيدكِ — فقط
4596: "نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمك، وتظهر حجوزاتك فوراً في تقويم «Memoria» على هاتفك. لا نرى عناوين مواعيدك — فقط إن 
4872: "أهلاً بكِ في Memoria 👋": [
4875: "أهلاً بك في Memoria 👋": [
5118: "حين تجدين مصوّرة تعجبك، ابحثي عن ما يؤكد أنها جادة وملتزمة. على Memoria تحمل بعض الملفات شارة «موثّقة» بعد مراجعة فريقنا للهوية والأعمال، والتقييمات لا تُكتب إ
5130: "ويفضّل أن تتفقا على كل شيء كتابةً، من التاريخ والساعات إلى طريقة التسليم. على Memoria يُوثّق هذا في الحجز نفسه، وتتابعين مراحله من صفحة خاصة بك.": [
5211: "حين تتحدثين عن المال، اطلبي الوضوح من البداية. اسألي عن مبلغ العربون ومتى يُدفع، وماذا يحدث إن غيّرتِ التاريخ أو أُلغي الحجز. اقرئي سياسة الإلغاء المكتوبة، فهي
5229: "بعد أن تتفقا، تأكدي أن النقاط الأساسية مكتوبة: التاريخ، الساعات، الموقع، عدد الصور، موعد التسليم، العربون وبقية المبلغ. إن كنتِ تحجزين عبر Memoria فإن صفحة الت
5323: "ضعي الباقات التي تعجبك بجانب بعضها واكتبي لكل واحدة: الساعات، الفريق، الصور، التسليم، الرسوم الإضافية. حين تتساوى هذه البنود يصبح الفرق في السعر مفهوماً. على M
5578: "الحجز عبر Memoria يمرّ بخطوات واضحة: تتصفّحين ملفات مصوّرات منشورة بعد مراجعة بياناتها، وتقارنين الباقات وأعمال كل مصوّرة، ثم ترسلين طلب الحجز بتاريخك. بعد موا
5581: "كيف أحجز مصوّرة أعراس في {0} عبر Memoria؟": [
5605: "مصورة أعراس في عمّان — احجزي مصوّرة موثّقة | Memoria": [
5620: "في المدن الكبيرة يزداد الطلب على بعض التواريخ، خصوصاً أيام نهاية الأسبوع في مواسم الأعراس. تقويم كل مصوّرة على Memoria يُظهر الأيام المحجوزة، فتعرفين من البداي
5623: "مصورة أعراس في إربد — احجزي مصوّرة موثّقة | Memoria": [
5641: "مصورة أعراس في الزرقاء — احجزي مصوّرة موثّقة | Memoria": [
5659: "مصورة أعراس في العقبة — احجزي مصوّرة موثّقة | Memoria": [
5677: "مصورة أعراس في السلط — احجزي مصوّرة موثّقة | Memoria": [
5695: "مصورة أعراس في مادبا — احجزي مصوّرة موثّقة | Memoria": [
5713: "مصورة أعراس في جرش — احجزي مصوّرة موثّقة | Memoria": [
5761: "مصورة حفل زفاف في الأردن — احجزي مصوّرة موثّقة | Memoria": [
5785: "مصورة خطوبة في الأردن — احجزي مصوّرة موثّقة | Memoria": [
5810: "مصورة ليلة الحنّاء في الأردن — احجزي مصوّرة موثّقة | Memoria": [
5834: "مصورة تخرّج في الأردن — احجزي مصوّرة موثّقة | Memoria": [
5858: "مصورة مولود جديد في الأردن — احجزي مصوّرة موثّقة | Memoria": [
6320: "اشتراك Memoria — {0} {1}": [
6430: "<div dir=\"rtl\" style=\"font-family: sans-serif;\"> <h2>مرحباً {0}،</h2> <p>طلبتم استرداد روابط التتبع لحجوزاتكم النشطة على منصة Memoria.</p> <p>إليكم روابط ا
6433: "روابط تتبع حجوزاتك — Memoria": [
6673: "مدوّنة Memoria — نصائح لتصوير الأعراس والمناسبات": [
6679: "اهربي يا عروس — Memoria · ميموريا": [
6682: "لعبة ميموريا: اهربي من العريس واكسري رقمك القياسي، ثم شاركي نتيجتك.": [
6685: "اهربي يا عروس — Memoria": [
6850: "mailto:{0}?subject=ردّ على رسالتك — Memoria": [
8459: "نقرة واحدة واختاري تطبيقكِ. الحجوزات والأيام المحجوبة تظهر كتقويم «Memoria» منفصل للقراءة فقط.": [
8462: "نقرة واحدة واختر تطبيقك. الحجوزات والأيام المحجوبة تظهر كتقويم «Memoria» منفصل للقراءة فقط.": [
9807: "العربون غير قابل للاسترداد على كل حجوزات ميموريا. يصلكِ مباشرة ويثبّت الموعد، وتظهر هذه السياسة للعميلة قبل التحويل.": [
9810: "العربون غير قابل للاسترداد على كل حجوزات ميموريا. يصلك مباشرة ويثبّت الموعد، وتظهر هذه السياسة للعميلة قبل التحويل.": [
9813: "التوثيق يعني أن فريق ميموريا راجع ملفكِ وتأكّد أن الأعمال والهوية حقيقية. الموثّقات يحصلن على شارة": [
9816: "التوثيق يعني أن فريق ميموريا راجع ملفك وتأكّد أن الأعمال والهوية حقيقية. الموثّقات يحصلن على شارة": [
9894: "عروض وأخبار ميموريا": [
10011: "سنتي {0} مع Memoria": [
10044: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّلي من هنا وجرّبيه مجاناً ١٤ يوماً: {0}": [
10047: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّل من هنا وجرّبه مجاناً ١٤ يوماً: {0}": [
10233: "اشتراكك فعّال ✓ شكراً لثقتك بميموريا": [
10389: "بنفس بريدك المسجّل في Memoria.": [
10464: "إعداد حسابك — Memoria": [
10476: "مرحباً بكِ في Memoria": [
10479: "مرحباً بك في Memoria": [
11324: "Memoria · ميموريا | حجز مصوّرات المناسبات في الأردن": [
11330: "Memoria · ميموريا | تصوير المناسبات": [
11591: "{0}، {1}{2}. باقات تبدأ من {3} د.أ. شاهدي الأعمال والأسعار واطلبي موعدكِ عبر Memoria.": [
11594: "استعرضي أعمال وأسعار {0}{1} واحجزي موعدكِ مباشرة عبر Memoria.": [
11618: "هذه المصوّرة لا تستقبل طلبات حجز جديدة عبر ميموريا في الوقت الحالي.": [
```

## src/i18n/en.json

```
12: "Memoria (ميموريا) — ذاكرة يومكِ، محفوظة بأمان": "Memoria — Safeguarding Your Day's Memories",
13: "ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب.": "Memoria: Jordanian platform for booki
14: "ميموريا: منصة أردنية متخصّصة في حجز مصوّرات الأعراس.": "Memoria: Jordanian platform for booking wedding photographers.",
35: "ميموريا": "",
37: "· ميموريا": "· Memoria",
41: "لماذا ميموريا": "Why Memoria?",
66: "© {0} Memoria · ميموريا. صُمِّم بعناية في عمّان.": "© {0} Memoria · Designed with care in Amman.",
106: "أضيفي ميموريا لهاتفك": "Add Memoria to Phone",
114: "كيف يتم الحجز على Memoria": "How Booking Works on Memoria",
184: "ميزة التوفر الفوري خلتني أقدر أرتب أموري خلال ساعات، بدل ما أنتظر أيام عشان أسمع رد المصورات. الصور وصلتني أسرع من المتوقع، شكراً ميموريا.": "The instant avail
189: "من نحن — Memoria · ميموريا": "About Us — Memoria",
190: "ميموريا منصّة أردنية متخصّصة في تنظيم حجوزات مصوّرات الأعراس. تعرّفي على قصّتنا، رؤيتنا، والكيان الذي يقف خلف المنصّة.": "Memoria is a Jordanian platform speci
192: "ميموريا منصّة أردنية متخصّصة، أُسّست لتنظيم رحلة حجز مصوّرات الأعراس من البحث حتى التسليم — بعيداً عن فوضى الرسائل، الأسعار الغامضة، والمواعيد المتداخلة.": "Me
203: "الباقات والأسعار — Memoria · ميموريا": "Packages & Pricing — Memoria",
204: "باقات اشتراك مرنة للمصوّرات على منصّة ميموريا — بدون عمولة على الحجوزات، وأدوات كاملة لإدارة الأعمال.": "Flexible subscription packages for photographers on th
205: "الباقات والأسعار — Memoria": "Packages & Pricing — Memoria",
238: "إجابات لأكثر الأسئلة شيوعاً حول الحجز، الدفع، الإلغاء، التقييمات، والاشتراكات على منصّة ميموريا.": "Answers to the most common questions about booking, payment
239: "الأسئلة الشائعة — Memoria": "FAQ — Memoria",
267: "للعملاء — لماذا Memoria؟": "Why Memoria?",
296: "Memoria منصّة متخصّصة في مصوّرات الأعراس في الأردن. ترين السعر وسياسة الإلغاء قبل التحويل، ويبقى إيصال العربون وتفاصيل الاتفاق محفوظة في صفحة حجزكِ.": "Memoria
300: "١٢ سبباً لاختيار Memoria": "12 Reasons to Choose Memoria",
339: "Memoria ليست فقط منصّة عرض — بل نظام إدارة متكامل صُمّم خصيصاً لمصوّرات الأعراس في الأردن. حجوزات، عقود، عرابين، تسليم صور، تقارير، وقوالب واتساب — كل ذلك بالع
348: "تواصلي معنا — Memoria · ميموريا": "Contact Us — Memoria · MIMORIA",
349: "فريق ميموريا هنا للمساعدة في الحجوزات، الاشتراكات، والاستفسارات. أرسلي رسالتك وسنردّ خلال يومي عمل.": "The Memoria team is here to assist with bookings, subscr
353: "[ميموريا] رسالة من {0}": "[Memoria] Message from {0}",
374: "سياسة الخصوصية — Memoria": "Privacy Policy — Memoria",
375: "كيف نجمع بياناتك ونستخدمها ونحميها على منصة Memoria لحجوزات مصوّرات الأعراس في الأردن.": "How we collect, use, and protect your data on the Memoria platform fo
396: "الشروط والأحكام — Memoria": "Terms of Service — Memoria",
398: "Memoria منصة تنظيمية تربط العميلات بمصوّرات الأعراس في الأردن. المنصة ليست طرفاً في عقد التصوير نفسه؛ العقد يُبرم مباشرة بين العميلة والمصوّرة.": "Memoria conn
404: "تلتزم المصوّرة بمدة التسليم المذكورة في الباقة أو المتفق عليها في الحجز. في حال التأخير غير المبرَّر يمكن تقديم شكوى، وللمنصة حق تعليق ملف المصوّرة.": "Photogr
412: "يحق للمنصة تحديث هذه الشروط في أي وقت، وسيتم إخطار المستخدمين بالتغييرات الجوهرية.": "Memoria reserves the right to update these terms at any time and will not
415: "سياسة الإلغاء — Memoria · ميموريا": "Cancellation Policy — Memoria · Cancellation policy details on how it works and who’s responsible for what.",
416: "العربون والاشتراك غير قابلين للاسترداد. كيف يعمل الإلغاء على منصّة ميموريا ومن المسؤول عن ماذا.": "Deposit & Subscription Non-Refundable. How cancellation work
419: "ميموريا منصّة تنظيمية لإدارة الحجوزات.": "Memoria is a booking management platform.",
427: "إذا ألغت المصوّرة حجزاً مؤكَّداً، فإعادة العربون مسؤوليتها المباشرة تجاهكِ لأن المبلغ في حسابها. دور المنصّة: توثيق الحجز وإثبات التحويل وسجلّ الرسائل، والتواص
482: "لماذا Memoria أفضل؟": "Why Memoria is Better?",
599: "سجّلي الدخول إلى حساب Memoria لإدارة حجوزاتك، ملفك الشخصي، وباقاتك.": "Log into your Memoria account to manage bookings, profile, and packages.",
632: "استعادة كلمة المرور | Memoria": "Reset Password | Memoria",
647: "إعادة تعيين كلمة المرور | Memoria": "Reset Password | Memoria",
662: "استرداد رابط الحجز — Memoria": "Booking Recovery — Memoria",
663: "استعيدي روابط تتبع حجوزاتك على منصة ميموريا.": "Retrieve your booking tracking links on the Memoria platform.",
676: "حمّل تطبيق Memoria على هاتفك | Memoria": "Download the Memoria app on your phone | Memoria",
677: "ثبّتي Memoria كتطبيق على هاتفك (iPhone أو Android) أو على سطح المكتب — يعمل دون متجر، بسرعة، ومع أيقونة على الشاشة الرئيسية.": "Install Memoria as an app on yo
681: "ثبّت تطبيق Memoria": "Install Memoria App",
687: "ستظهر أيقونة Memoria على شاشتك الرئيسية": "Memoria will appear on your home screen",
695: "يمكنك الآن فتح Memoria مباشرة من شاشتك الرئيسية": "Now, you can launch Memoria directly from your home screen",
713: "انضمي كمصوّرة — Memoria · ميموريا": "Join as Photographer — Memoria · Join as Photographer",
714: "انضمي إلى Memoria وابدئي استقبال حجوزات مباشرة من العميلات، بأدوات إدارة كاملة وبدون عمولة.": "Join Memoria and start receiving direct bookings from clients wi
715: "انضمي كمصوّرة — Memoria": "Join as Photographer — Memoria",
734: "انضمي إلى ميموريا": "Join Memoria",
770: "حجوزات مكتملة عبر ميموريا": "Bookings Completed via Memoria",
773: "على ميموريا منذ": "On Memoria Since",
785: "«الأفضل» يُحسب من بيانات المصوّرات على ميموريا فقط. التقييمات والحجوزات المكتملة تأتي من حجوزات حقيقية عبر المنصّة.": "'Best Value' is calculated from data of 
798: "تمت مراجعة الملف يدوياً من فريق ميموريا": "Profile reviewed manually by Memoria team",
799: "مصوّرة موثّقة من ميموريا": "Memoria Verified Photographer",
801: "مصوّرة موثّقة من ميموريا، اضغطي لمعرفة المعنى": "Memoria Verified Photographer, learn more",
809: "Memoria · ميموريا — تصوير المناسبات": "Memoria — Event Photography",
810: "Memoria · ميموريا": "Memoria",
817: "الأسئلة الشائعة — Memoria · ميموريا": "FAQ — Memoria",
819: "للمصوّرات — انضمي إلى Memoria": "Photographers — Join Memoria",
820: "سياسة الإلغاء والاسترداد — Memoria": "Cancellation and Refund Policy — Memoria",
823: "تسجيل الدخول — Memoria · ميموريا": "Sign In — Memoria",
840: "استعرض أعمال وأسعار المصوّرة {0}{1} واحجز موعدك مباشرة عبر Memoria.": "Explore {0}'s work and prices{1}, and book a session directly through Memoria.",
841: "{0} — مصوّرة أعراس{1} | Memoria": "{0} — Wedding Photographer{1} | Memoria",
849: "Memoria · العدد ٠١": "Memoria · Issue 01",
882: "مرحباً! شاهدت أعمالك الرائعة على منصة Memoria، وأود الاستفسار عن باقات التصوير لحفل زفافي..": "Hello! I saw your amazing work on Memoria and would like to inqu
999: "مرحباً! شاهدت أعمالك على ميموريا وأود الاستفسار عن باقات التصوير لحفل زفافي.": "Hello! I saw your work on Memoria and would like to inquire about photography p
1001: "عرض السعر — ميموريا": "Price Quote — Memoria",
1021: "توقيع عقد التصوير — ميموريا": "Sign Your Photography Contract — Memoria",
1046: "متابعة حجزك — ميموريا": "Continue Your Booking — Memoria",
1199: "قيّمي تجربتك — ميموريا": "Rate Your Experience — Memoria",
1255: "رمز تأكيد حجزي في ميموريا: {0}": "Your booking confirmation code in Memoria: {0}",
1284: "Memoria · ميموريا — منصّة تصوير المناسبات في الأردن": "Memoria — event photography platform in Jordan",
1285: "قصّة ميموريا: لماذا بدأنا، وما الذي نؤمن به.": "Memoria's story: Why we started and what we believe in",
1286: "للعملاء — لماذا Memoria؟ | حجز مصوّرات الأعراس بثقة": "For clients — why Memoria? | Book wedding photographers with confidence",
1287: "للمصوّرات — انضمي إلى Memoria | إدارة كاملة لأعمال التصوير": "For photographers — join Memoria | full management of your photography business",
1290: "شروط استخدام منصة Memoria لحجوزات مصوّرات الأعراس في الأردن: الحجز، العربون، الإلغاء، والتسليم.": "Terms of Use for the Memoria Platform: Bookings, Deposits, C
1291: "كيف يعمل الموقع — رحلة العميل والمصور | Memoria": "How it works — the client's journey | Memoria",
1292: "كيف يعمل Memoria — رحلتك خطوة بخطوة": "How Memoria works — your step-by-Step guide",
1296: "مصوّرات أعراس في الأردن — ابحثي واحجزي | Memoria": "Wedding Photographers in Jordan — Search and Book | Memoria",
1299: "رابط تتبّع حجزي في ميموريا:": "My booking tracking link on Memoria:",
1403: "نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمكِ، وتظهر حجوزاتكِ فوراً في تقويم «Memoria» على هاتفكِ. لا نرى عناوين مواعيدكِ — فقط
1404: "نقرة واحدة وتسجيل دخول بحساب Google. نحجب تلقائياً الأيام المشغولة في تقويمك، وتظهر حجوزاتك فوراً في تقويم «Memoria» على هاتفك. لا نرى عناوين مواعيدك — فقط إن 
1491: "أهلاً بكِ في Memoria 👋": "Welcome to Memoria 👋",
1492: "أهلاً بك في Memoria 👋": "Welcome to Memoria 👋",
1568: "حين تجدين مصوّرة تعجبك، ابحثي عن ما يؤكد أنها جادة وملتزمة. على Memoria تحمل بعض الملفات شارة «موثّقة» بعد مراجعتنا للهوية والأعمال، والتقييمات لا تُكتب إلا من
1572: "ويفضّل أن تتفقا على كل شيء كتابةً، من التاريخ والساعات إلى طريقة التسليم. على Memoria يُوثّق هذا في الحجز نفسه، وتتابعين مراحله من صفحة خاصة بك.": "It’s best t
1599: "حين تتحدثين عن المال، اطلبي الوضوح من البداية. اسألي عن مبلغ العربون ومتى يُدفع، وماذا يحدث إن غيّرتِ التاريخ أو أُلغي الحجز. اقرئي سياسة الإلغاء المكتوبة، فهي
1605: "بعد أن تتفقا، تأكدي أن النقاط الأساسية مكتوبة: التاريخ، الساعات، الموقع، عدد الصور، موعد التسليم، العربون وبقية المبلغ. إن كنتِ تحجزين عبر Memoria فإن صفحة الت
1635: "ضعي الباقات التي تعجبك بجانب بعضها واكتبي لكل واحدة: الساعات، الفريق، الصور، التسليم، الرسوم الإضافية. حين تتساوى هذه البنود يصبح الفرق في السعر مفهوماً. على M
1718: "الحجز عبر Memoria يمرّ بخطوات واضحة: تتصفّحين ملفات المصوّرات، وتقارنين الباقات وأعمال كل مصوّرة، ثم ترسلين طلب الحجز بتاريخك. بعد موافقة المصوّرة تحوّلين العر
1719: "كيف أحجز مصوّرة أعراس في {0} عبر Memoria؟": "How do I book a wedding photographer in {0} through Memoria?",
1731: "في المدن الكبيرة يزداد الطلب على بعض التواريخ، خصوصاً أيام نهاية الأسبوع في مواسم الأعراس. تقويم كل مصوّرة على Memoria يُظهر الأيام المحجوزة، فتعرفين من البداي
1944: "اشتراك Memoria — {0} {1}": "Memoria Subscription — {0} {1}",
1980: "<div dir=\"rtl\" style=\"font-family: sans-serif;\"> <h2>مرحباً {0}،</h2> <p>طلبتم استرداد روابط التتبع لحجوزاتكم النشطة على منصة Memoria.</p> <p>إليكم روابط ا
1981: "روابط تتبع حجوزاتك — Memoria": "Your Booking Tracking Links — Memoria",
2060: "لعبة ميموريا: اهربي من العريس واكسري رقمك القياسي، ثم شاركي نتيجتك.": "Memoria Game: Run from the groom and break your high score, then share your result.",
2061: "اهربي يا عروس — Memoria": "Run, Bride — Memoria",
2110: "mailto:{0}?subject=ردّ على رسالتك — Memoria": "mailto:{0}?subject=Replying to Your Message — Memoria",
2420: "نقرة واحدة واختاري تطبيقكِ. الحجوزات والأيام المحجوبة تظهر كتقويم «Memoria» منفصل للقراءة فقط.": "One tap and choose your app. Bookings and blocked days appear
2421: "نقرة واحدة واختر تطبيقك. الحجوزات والأيام المحجوبة تظهر كتقويم «Memoria» منفصل للقراءة فقط.": "One tap and select your app. Bookings and blocked days appear as
2605: "رابطه في بايو إنستجرام لتبدأ العرائس بالحجز مباشرة.": "Link Memoria in your Instagram bio for brides to book directly.",
2850: "العربون غير قابل للاسترداد على كل حجوزات ميموريا. يصلكِ مباشرة ويثبّت الموعد، وتظهر هذه السياسة للعميلة قبل التحويل.": "The deposit on all Memoria bookings is 
2851: "العربون غير قابل للاسترداد على كل حجوزات ميموريا. يصلك مباشرة ويثبّت الموعد، وتظهر هذه السياسة للعميلة قبل التحويل.": "The deposit on all Memoria bookings is n
2852: "التوثيق يعني أن فريق ميموريا راجع ملفكِ وتأكّد أن الأعمال والهوية حقيقية. الموثّقات يحصلن على شارة": "Verification means that the Memoria team reviewed your pr
2853: "التوثيق يعني أن فريق ميموريا راجع ملفك وتأكّد أن الأعمال والهوية حقيقية. الموثّقات يحصلن على شارة": "Verification means that the Memoria team reviewed your pro
2879: "عروض وأخبار ميموريا": "Memoria Offers & News",
2917: "سنتي {0} مع Memoria": "Year {0} with Memoria",
2927: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّلي من هنا وجرّبيه مجاناً ١٤ يوماً: {0}": "Hi! I use Memoria
2928: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّل من هنا وجرّبه مجاناً ١٤ يوماً: {0}": "Hi! I use Memoria t
2990: "اشتراكك فعّال ✓ شكراً لثقتك بميموريا": "Your subscription is active ✓ Thank you for choosing Memoria",
3040: "بنفس بريدك المسجّل في Memoria.": "With the email registered in Memoria.",
3086: "مصورة أعراس في عمّان — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Amman — Book a Verified Photographer | Memoria",
3087: "مصورة أعراس في إربد — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Irbid — Book a Verified Photographer | Memoria",
3088: "مصورة أعراس في الزرقاء — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Zarqa — Book a Verified Photographer | Memoria",
3089: "مصورة أعراس في العقبة — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Aqaba — Book a Verified Photographer | Memoria",
3090: "مصورة أعراس في السلط — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Salt — Book a Verified Photographer | Memoria",
3091: "مصورة أعراس في مادبا — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Madaba — Book a Verified Photographer | Memoria",
3092: "مصورة أعراس في جرش — احجزي مصوّرة موثّقة | Memoria": "Wedding Photographers in Jerash — Book a Verified Photographer | Memoria",
3093: "مصورة حفل زفاف في الأردن — احجزي مصوّرة موثّقة | Memoria": "Wedding Photography in Jordan — Book a Verified Photographer | Memoria",
3094: "مصورة خطوبة في الأردن — احجزي مصوّرة موثّقة | Memoria": "Engagement Photography in Jordan — Book a Verified Photographer | Memoria",
3095: "مصورة ليلة الحنّاء في الأردن — احجزي مصوّرة موثّقة | Memoria": "Henna Night Photography in Jordan — Book a Verified Photographer | Memoria",
3096: "مصورة تخرّج في الأردن — احجزي مصوّرة موثّقة | Memoria": "Graduation Photography in Jordan — Book a Verified Photographer | Memoria",
3097: "مصورة مولود جديد في الأردن — احجزي مصوّرة موثّقة | Memoria": "Newborn Photography in Jordan — Book a Verified Photographer | Memoria",
3098: "مدوّنة Memoria — نصائح لتصوير الأعراس والمناسبات": "Memoria Blog — Wedding and Event Photography Tips",
3099: "اهربي يا عروس — Memoria · ميموريا": "Bride's Corner — Memoria · Memoria",
3109: "إعداد حسابك — Memoria": "Set Up Your Account — Memoria",
3113: "مرحباً بكِ في Memoria": "Welcome to Memoria, Bride!",
3114: "مرحباً بك في Memoria": "Welcome to Memoria",
3452: "Memoria · ميموريا | حجز مصوّرات المناسبات في الأردن": "Memoria | Book event photographers in Jordan",
3454: "Memoria · ميموريا | تصوير المناسبات": "Memoria | Event photography",
3554: "كيف يعمل الإلغاء على منصّة ميموريا: العربون حسب سياسة كل مصوّرة، والاشتراك غير قابل للاسترداد.": "How cancellation works on Memoria: deposits follow each photo
3566: "مختارات ميموريا": "Memoria picks",
3581: "هذه المصوّرة لا تستقبل طلبات حجز جديدة عبر ميموريا في الوقت الحالي.": "This photographer isn't taking new booking requests through Memoria at the moment.",
3587: "استعرضي أعمال وأسعار {0}{1} واحجزي موعدكِ مباشرة عبر Memoria.": "See the work and prices of {0}{1} and book directly on Memoria.",
3590: "{0} — {1}{2} | Memoria": "{0} — {1}{2} | Memoria",
3594: "كيف يعمل الموقع — رحلة العروس والمصوّرة | Memoria": "How it works — the bride's and the photographer's journey | Memoria",
3743: "بتفتح محادثة «Memoria ميموريا» — اضغطي زر": "A “Memoria” chat opens — tap",
3797: "أهلاً بكِ في ميموريا 👋": "Welcome to Memoria 👋",
3798: "أهلاً بك في ميموريا 👋": "Welcome to Memoria 👋",
4108: "لم تؤكّد المصوّرة جاهزيتها بعد. تواصلي معها الآن من الرقم أسفل الصفحة، وإن لم تردّ راسلي فريق ميموريا.": "The photographer hasn't confirmed she's ready yet. Co
4157: "راسلي المصوّرة من أسفل الصفحة، وإن لم تردّ راسلي فريق ميموريا.": "Message the photographer below, and if she doesn't reply, message the Memoria team.",
4178: "فريق ميموريا يراجعه الآن، وإن ثبت نخفي الصفحة فوراً ونتواصل معكِ.": "The Memoria team is reviewing it now. If it's confirmed, we hide the page right away and c
4179: "يصل البلاغ لفريق ميموريا مباشرة، ولا تعرف صاحبة الصفحة من أرسله.": "Your report goes straight to the Memoria team. The page owner won't know who sent it.",
4238: "مجموع الملاحق على هذا الحجز لا يتجاوز {0} د.أ (نصف سعر الباقة). للمبالغ الأكبر تواصلي مع فريق ميموريا.": "Addenda on this booking can't exceed {0} JOD in total
4248: "التقييم متاح للحجوزات التي تمّت عبر ميموريا فقط.": "Reviews are only for bookings made through Memoria.",
4254: "{0}، {1}{2}. باقات تبدأ من {3} د.أ. شاهدي الأعمال والأسعار واطلبي موعدكِ عبر Memoria.": "{0}, {1}{2}. Packages from {3} JOD. See the work and prices and reques
4264: "بانتظار مراجعة فريق ميموريا قبل النشر.": "Waiting for the Memoria team to review it before publishing.",
4273: "فريق ميموريا يراجعه ويتواصل معكِ. الطرف الآخر لا يعرف بالبلاغ.": "The Memoria team will review it and contact you. The other side won't know.",
4278: "إبلاغ الإدارة عن إساءة من العميلة": "Report abuse by the client to Memoria",
4282: "سجل هذا الرقم على ميموريا (آخر سنة)": "This number on Memoria (last year)",
4303: "رابط أعمالها (ميموريا أو إنستغرام)": "Link to her work (Memoria or Instagram)",
4417: "هذا المصوّر لا يستقبل طلبات حجز جديدة عبر ميموريا في الوقت الحالي.": "This photographer isn't taking new booking requests through Memoria at the moment.",
4433: "مصوّر موثّق من ميموريا": "Memoria Verified Photographer",
4435: "مصوّر موثّق من ميموريا، اضغطي لمعرفة المعنى": "Memoria Verified Photographer, learn more",
4579: "© {0} Memoria · ميموريا. صُمِّم بعناية في إربد.": "© {0} Memoria. Designed with care in Irbid.",
4608: "ثلاثة أسباب لاختيار Memoria": "Three reasons to choose Memoria",
4625: "عبر Memoria": "via Memoria",
4626: "الاتفاق والدفع والتسليم بينكِ وبين {0} مباشرة. Memoria أداة حجز فقط، وليست طرفاً في الاتفاق.": "The agreement, payment and delivery are directly between you an
4627: "صفحة الحجز عبر Memoria": "Booking page via Memoria",
4636: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّلي من هنا واستخدميه مجاناً حتى أول عربون: {0}": "Hi! I use 
4637: "مرحباً! أستخدم ميموريا لإدارة حجوزات التصوير (العربون، العقود، التسليم) ووفّر عليّ وقتاً كثيراً. سجّل من هنا واستخدمه مجاناً حتى أول عربون: {0}": "Hi! I use Me
4665: "، وأقرّ بأن الاتفاق بيني وبين مقدّم الخدمة مباشرة وMemoria ليست طرفاً فيه، وبأن بياناتي ستُستخدم لمعالجة هذا الحجز فقط.": ", and I acknowledge that the agreeme
4668: "، ومنها أن الاتفاق مع العميلة بينكما مباشرة وMemoria ليست طرفاً فيه.": ", including that the agreement with the client is directly between the two of you and M
4677: "اشتراك ميموريا": "Memoria subscription",
4680: "Memoria أداة إلكترونية لعرض أعمال المصوّرات وتنظيم الحجز. هي وسيط تقني فقط: ليست طرفاً في اتفاق التصوير، ولا وكيلة عن أي طرف، ولا جهة توظيف للمصوّرة، ولا ضامنة
4683: "كل ما ينشأ بين العميلة والمصوّرة مسؤوليتهما وحدهما، ومنه: جودة التصوير، الحضور والمواعيد، التأخير، الإلغاء، العربون وباقي المبلغ وإرجاعهما، فقدان الصور أو نشره
4687: "يُحلّ الخلاف بين الطرفين مباشرة وودّياً. إذا لم يتفقا فلكل منهما اللجوء إلى الجهة المختصة ضد الطرف الآخر وحده. يوافق الطرفان على عدم إدخال Memoria في خلافهما، 
4689: "أي ملاحظة على خدمة Memoria نفسها تُرسل إلينا كتابةً عبر صفحة التواصل، ونسعى لحلّها ودّياً خلال 30 يوماً قبل أي إجراء آخر. وفي كل الأحوال لا تتجاوز مسؤولية المن
4695: "أول عربون عبر ميموريا": "Your first deposit through Memoria",
```

# 3. بيتغيّر مع الدومين والحسابات: روابط وعناوين

## public/game/game.js

```
733: const SITE_URL='https://memoria-jo.lovable.app/';
```

## src/content/site-url.ts

```
2: export const SITE_URL = "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/admin-alerts.functions.ts

```
36: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/booking.functions.ts

```
724: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/cancellation.functions.ts

```
22: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/contracts.functions.ts

```
43: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/email.functions.ts

```
47: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/email.server.ts

```
145: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/extras.functions.ts

```
12: const BASE = () => process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/google-calendar.server.ts

```
26: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/negotiation.functions.ts

```
63: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/payments.functions.ts

```
29: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
157: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/paytabs.functions.ts

```
62: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/production.functions.ts

```
123: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
186: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
210: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/profile-reports.functions.ts

```
54: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
120: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/questions.functions.ts

```
12: const BASE = () => process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/recover.functions.ts

```
56: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/telegram.server.ts

```
24: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/verification.server.ts

```
36: return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/lib/zbooni.functions.ts

```
72: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/nitro/cron.ts

```
13: const base = env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/__root.tsx

```
147: { property: "og:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-default.png" },
151: { name: "twitter:site", content: "@memoria_jo" },
154: { name: "twitter:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-default.png" },
187: children: "(function(){if(location.hostname==='memoria-jo.lovable.app'){location.replace('https://memoria-production.ahmad000haddad.workers.dev'+location.pathna
202: url: "https://memoria-production.ahmad000haddad.workers.dev",
206: target: "https://memoria-production.ahmad000haddad.workers.dev/search?q={search_term_string}",
```

## src/routes/_authenticated/dashboard.whatsapp-templates.tsx

```
49: "{{tracking_url}}": "memoria.app/track/…",
```

## src/routes/about.tsx

```
15: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/about" },
17: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/about" }],
```

## src/routes/api/public/google/callback.ts

```
9: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/api/public/hooks/email-reminders.ts

```
162: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
407: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/api/public/hooks/paytabs.ts

```
18: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
62: const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/app.tsx

```
22: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/app" }],
```

## src/routes/contact.tsx

```
19: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/contact" },
21: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/contact" }],
```

## src/routes/faq.tsx

```
16: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/faq" },
18: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/faq" }],
```

## src/routes/for-clients.tsx

```
17: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/for-clients" }],
```

## src/routes/for-photographers.tsx

```
18: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/for-photographers" }],
```

## src/routes/guide.tsx

```
25: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/guide" }],
```

## src/routes/index.tsx

```
28: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/" },
32: { property: "og:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-default.png" },
33: { name: "twitter:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-default.png" },
35: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/" }],
```

## src/routes/photographers/$username.tsx

```
102: const image = rawImage && rawImage.startsWith("/") ? `https://memoria-production.ahmad000haddad.workers.dev${rawImage}` : rawImage;
103: const url = `https://memoria-production.ahmad000haddad.workers.dev/photographers/${params.username}`;
306: "@id": `https://memoria-production.ahmad000haddad.workers.dev/photographers/${profile.username}`,
308: url: `https://memoria-production.ahmad000haddad.workers.dev/photographers/${profile.username}`,
```

## src/routes/photographers/join.tsx

```
24: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/photographers/join" },
26: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/photographers/join" }],
```

## src/routes/pricing.tsx

```
22: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/pricing" },
24: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/pricing" }],
```

## src/routes/privacy.tsx

```
12: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/privacy" }],
```

## src/routes/recover.tsx

```
94: {t("هل تواجهين مشكلة؟ تواصلي مع")}{" "}<a href="mailto:support@memoria.jo" className="underline">{t("الدعم الفني")}</a>.
```

## src/routes/refund-policy.tsx

```
13: { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/refund-policy" },
15: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/refund-policy" }],
```

## src/routes/robots[.]txt.ts

```
4: const BASE_URL = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/search.tsx

```
66: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/search" }],
```

## src/routes/sitemap[.]xml.ts

```
8: const BASE_URL = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
```

## src/routes/terms.tsx

```
12: links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/terms" }],
```

## wrangler.jsonc

```
15: "PUBLIC_APP_URL": "https://memoria-production.ahmad000haddad.workers.dev",
18: "TELEGRAM_BOT_USERNAME": "MemoriaJoBot",
20: "ZBOONI_STORE_URL": "https://memoriaa.zbooni.com",
21: "ZBOONI_BASIC_MONTHLY_URL": "https://memoriaa.zbooni.com/products/shtrk-basic-shhry",
22: "ZBOONI_BASIC_YEARLY_URL": "https://memoriaa.zbooni.com/products/shtrk-basic-snwy-12-shhr",
23: "ZBOONI_PRO_MONTHLY_URL": "https://memoriaa.zbooni.com/products/shtrk-pro-shhry",
24: "ZBOONI_PRO_YEARLY_URL": "https://memoriaa.zbooni.com/products/shtrk-pro-snwy-12-shhr",
```

# 4. ما بيتغيّر: أسماء تقنية

## public/sw.js

```
4: const CACHE_NAME = "memoria-v9";
```

## src/components/AskPhotographer.tsx

```
22: try { localStorage.setItem(`memoria_ask_${photographerId}`, r.url); } catch { /* ignore */ }
```

## src/components/BookingExtras.tsx

```
108: window.addEventListener("memoria-prefill-addendum", h);
110: const pending = (window as any).__memoriaPrefillAddendum;
111: if (pending) { (window as any).__memoriaPrefillAddendum = null; h(new CustomEvent("x", { detail: pending })); }
112: return () => window.removeEventListener("memoria-prefill-addendum", h);
```

## src/components/ClientTour.tsx

```
112: window.addEventListener("memoria-role-gate", on);
113: window.addEventListener("memoria-tour-hide", on);
115: window.removeEventListener("memoria-role-gate", on);
116: window.removeEventListener("memoria-tour-hide", on);
```

## src/components/NotificationPermission.tsx

```
25: if (localStorage.getItem("memoria_notif_dismissed") === "1") {
48: localStorage.setItem("memoria_notif_dismissed", "1");
```

## src/components/PhotographerTour.tsx

```
207: if (s.section) window.dispatchEvent(new CustomEvent("memoria-open-section", { detail: s.section }));
```

## src/components/command-event.ts

```
2: export const OPEN_COMMAND_EVENT = "memoria:open-command";
```

## src/components/dashboard/PushOptIn.tsx

```
12: const KEY_BASE = "memoria_push_optin_dismissed";
```

## src/components/dashboard/SubscriptionGuard.tsx

```
27: const DISMISS_KEY = "memoria.subguard.dismissed";
```

## src/components/dashboard/ToolIndex.tsx

```
20: const VISITED_KEY = "memoria:visited-tools";
30: const RECENT_KEY = "memoria:recent-tools";
```

## src/components/site/Header.tsx

```
43: const r = localStorage.getItem("memoria_visitor_role") as "client" | "photographer" | "guest" | null;
197: try { localStorage.setItem("memoria_visitor_role", "photographer"); } catch { /* ignore */ }
215: try { localStorage.setItem("memoria_visitor_role", "client"); } catch { /* ignore */ }
301: try { localStorage.setItem("memoria_visitor_role", newRole); } catch { /* ignore */ }
```

## src/components/site/MobileTabBar.tsx

```
20: const r = localStorage.getItem("memoria_visitor_role") as "client" | "photographer" | "guest" | null;
```

## src/components/site/PwaInstallPrompt.tsx

```
18: const d = JSON.parse(localStorage.getItem("memoria-home:v1") || "null")?.data;
```

## src/hooks/use-back-close.ts

```
27: const token = `memoria-layer-${id}`;
33: window.history.pushState({ ...(window.history.state ?? {}), memoriaLayer: token }, "");
53: if (pushed && !popped && window.history.state?.memoriaLayer === token) {
```

## src/hooks/use-dismissed.ts

```
8: const storageKey = `memoria.dismissed.${key}`;
```

## src/hooks/use-gender.tsx

```
18: const LS_KEY = "memoria.gender";
```

## src/i18n/index.ts

```
18: export const LANG_COOKIE = "memoria_lang";
```

## src/lib/google-auth.ts

```
6: const KEY = "memoria_last_login";
16: try { localStorage.removeItem(KEY); localStorage.removeItem("memoria_last_email"); } catch { /* ignore */ }
28: try { localStorage.setItem(KEY, JSON.stringify(v)); localStorage.setItem("memoria_last_email", u.email); } catch { /* ignore */ }
```

## src/lib/google-calendar.server.ts

```
133: memoria_calendar_id: cal.id,
232: const pushed = await pushBookings(userId, token, link.memoria_calendar_id);
246: return { pushed: await pushBookings(photographerId, token, full.memoria_calendar_id, [bookingId]) };
```

## src/lib/intro.ts

```
17: export const INTRO_COOKIE = "memoria_intro_seen";
```

## src/lib/onboarding-gate.ts

```
6: const LATER_KEY = "memoria-onboarding-later";
17: const DONE_KEY = "memoria-onb-done:";
```

## src/lib/page-cache.ts

```
9: const SS = "memoria-pc:";
51: k.startsWith(SS) || k.startsWith("memoria-home:") || k.startsWith("memoria-bookings:")
52: || k.startsWith("memoria:draft:") || k === "memoria:last-booking" || k === "memoria:dashboard-last-visit"
```

## src/lib/promo-track.ts

```
7: const KEY = "memoria_promo_sid";
```

## src/routes/__root.tsx

```
68: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
274: const KEY = "memoria.chunk-reload-at";
294: (window as any).__memoriaChunkReload = (err: unknown) => {
```

## src/routes/_authenticated.tsx

```
42: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
```

## src/routes/_authenticated/dashboard.bookings.$id.tsx

```
54: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
112: const draftKey = `memoria:draft:${id}`;
114: try { return typeof window !== "undefined" ? localStorage.getItem(`memoria:draft:${id}`) ?? "" : ""; } catch { return ""; }
128: const hintsKey = `memoria.dismissed-hints.${id}`;
171: try { localStorage.setItem("memoria:last-booking", JSON.stringify({ id: bk.id, name: bk.client_name })); } catch { /* ignore */ }
927: (window as any).__memoriaPrefillAddendum = m.body;
```

## src/routes/_authenticated/dashboard.bookings.index.tsx

```
47: const SWIPE_HINT_KEY = "memoria:swipe-hint-seen";
48: const LAST_BOOKING_KEY = "memoria:last-booking";
52: try { const o = JSON.parse(localStorage.getItem("memoria-bookings:v1") || "null"); return o && o.uid === currentUidSync() ? o.rows : null; } catch { return null
54: const persistBookings = (rows: any[]) => { try { localStorage.setItem("memoria-bookings:v1", JSON.stringify({ uid: currentUidSync(), rows })); } catch { /* igno
64: const [filter, setFilterState] = useState<FilterKey>(() => { try { return (sessionStorage.getItem("memoria-bk-filter") as FilterKey) || "all"; } catch { return 
65: const setFilter = (f: FilterKey) => { setFilterState(f); try { sessionStorage.setItem("memoria-bk-filter", f); } catch { /* ignore */ } };
```

## src/routes/_authenticated/dashboard.index.tsx

```
383: try { const o = JSON.parse(localStorage.getItem("memoria-home:v1") || "null"); return o && o.uid === currentUidSync() ? o.data : null; } catch { return null; }
427: const LAST_VISIT_KEY = "memoria:dashboard-last-visit";
537: try { localStorage.setItem("memoria-home:v1", JSON.stringify({ uid: session.user.id, data: cachedDashboard })); } catch { /* ignore */ }
```

## src/routes/_authenticated/dashboard.production.tsx

```
31: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
102: try { return !!localStorage.getItem("memoria-production-tour-seen"); } catch { return true; }
368: onClick={() => { setTipSeen(true); try { localStorage.setItem("memoria-production-tour-seen", "true"); } catch { /* ignore */ } }}
```

## src/routes/_authenticated/dashboard.profile.tsx

```
65: window.addEventListener("memoria-open-section", on);
66: return () => window.removeEventListener("memoria-open-section", on);
```

## src/routes/_authenticated/dashboard.recap.tsx

```
63: const file = new File([blob], `memoria-${r.year}.png`, { type: "image/png" });
145: a.download = `memoria-${year}.png`;
```

## src/routes/_authenticated/dashboard.reports.tsx

```
54: a.download = `memoria-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
```

## src/routes/_authenticated/dashboard.settings.tsx

```
43: const [tab, setTab] = useState<"page" | "work">(() => { try { return (sessionStorage.getItem("memoria-settings-tab") as any) || "page"; } catch { return "page";
44: useEffect(() => { try { sessionStorage.setItem("memoria-settings-tab", tab); } catch { /* ignore */ } }, [tab]);
405: const send = () => ref.current?.contentWindow?.postMessage({ type: "memoria:page-settings", settings }, window.location.origin);
408: const onMsg = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.type === "memoria:preview-ready") send(); };
```

## src/routes/_authenticated/dashboard.tsx

```
25: const key = (p: string) => `memoria-scroll:${p}`;
```

## src/routes/api/public/ical.$token.ts

```
66: `UID:booking-${b.id}@memoria-jo`,
78: `UID:unavail-${u.date}@memoria-jo`,
89: "Content-Disposition": 'inline; filename="memoria.ics"',
```

## src/routes/index.tsx

```
44: export const VISITOR_ROLE_KEY = "memoria_visitor_role";
239: const ls = JSON.parse(localStorage.getItem("memoria_last_search") || "null");
267: window.dispatchEvent(new CustomEvent("memoria-role-gate", { detail: showRoleGate }));
```

## src/routes/login.tsx

```
29: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
67: const last = localStorage.getItem("memoria_last_email");
70: if (last && !localStorage.getItem("memoria_last_login")) setShowEmail(true);
123: try { localStorage.setItem("memoria_last_email", email.trim()); } catch { /* ignore */ }
```

## src/routes/photographers/$username.tsx

```
215: if (e.origin !== window.location.origin || e.data?.type !== "memoria:page-settings") return;
219: window.parent.postMessage({ type: "memoria:preview-ready" }, window.location.origin);
339: window.dispatchEvent(new CustomEvent("memoria-tour-hide", { detail: loadFailed }));
340: return () => { window.dispatchEvent(new CustomEvent("memoria-tour-hide", { detail: false })); };
350: if (!wanted) { try { wanted = JSON.parse(localStorage.getItem("memoria_last_search") || "null")?.city ?? null; } catch { /* ignore */ } }
886: const MY_BOOKINGS_KEY = "memoria.my-bookings";
907: const storageKey = `memoria.booking-draft.${profile.username}`;
940: const successKey = `memoria.booking-success.${profile.username}`;
```

## src/routes/photographers/join.tsx

```
244: <span className="text-muted-foreground" dir="ltr">{form.username ? `memoria/photographers/${form.username}` : ""}</span>
```

## src/routes/search.tsx

```
104: setFavs(JSON.parse(localStorage.getItem("memoria_favs") || "[]"));
105: const ls = JSON.parse(localStorage.getItem("memoria_last_search") || "null");
108: const onFav = () => { try { setFavs(JSON.parse(localStorage.getItem("memoria_favs") || "[]")); } catch { /* ignore */ } };
109: window.addEventListener("memoria-favs-change", onFav);
110: return () => window.removeEventListener("memoria-favs-change", onFav);
147: try { localStorage.setItem("memoria_last_search", JSON.stringify({ city, maxPrice, date })); } catch { /* ignore */ }
776: const favs = JSON.parse(localStorage.getItem("memoria_favs") || "[]");
786: const favs = JSON.parse(localStorage.getItem("memoria_favs") || "[]");
795: localStorage.setItem("memoria_favs", JSON.stringify(newFavs));
797: window.dispatchEvent(new Event("memoria-favs-change"));
```

## src/routes/track.$token.tsx

```
60: if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
888: a.download = `memoria-${String(i + 1).padStart(3, "0")}.${ext}`;
```

## wrangler.jsonc

```
3: "name": "memoria-production",
```

# 5. اختياري: تعليقات بالكود وأدوات وفحوصات

## .github/workflows/ci.yml

```
42: run: node -e "const g=require('./.output/server/wrangler.json');const t=JSON.stringify(g.vars);if(g.name!=='memoria-production'||!t.includes('qrpkfanblpjiqgkufn
```

## public/sw.js

```
1: // Memoria Service Worker — PWA caching + offline support
```

## scripts/deploy-dev.mjs

```
2: // Deploys the DEV worker (memoria-dev) bound to the DEV Supabase project. Never touches production.
4: //   npm run deploy:dev            build (--mode development) + deploy memoria-dev
43: const name = "memoria-dev";
56: if (cfg.name === "memoria-production") fail("refusing: worker name is memoria-production");
63: //    npx wrangler secret put <NAME> --name memoria-dev   (use DEV Supabase service-role key only)
```

## scripts/deploy-prod.mjs

```
4: //   npm run deploy:prod              checks + build + deploy memoria-production
41: if (gen.name !== "memoria-production") fail(`built worker name is "${gen.name}", expected memoria-production.`);
```

## scripts/i18n/check.mjs

```
17: /Memoria\W+Memoria/.test(v) ? "double-brand" :
```

## scripts/i18n/leftovers.txt

```
213: src/content/seo.ts:29 [module-level] "الحجز عبر Memoria يمرّ بخطوات واضحة: تتصفّحين ملفات مصوّرات منشورة بع
215: src/content/seo.ts:54 [module-level] "مصورة أعراس في عمّان — احجزي مصوّرة موثّقة | Memoria"
223: src/content/seo.ts:67 [module-level] "مصورة أعراس في إربد — احجزي مصوّرة موثّقة | Memoria"
231: src/content/seo.ts:80 [module-level] "مصورة أعراس في الزرقاء — احجزي مصوّرة موثّقة | Memoria"
239: src/content/seo.ts:93 [module-level] "مصورة أعراس في العقبة — احجزي مصوّرة موثّقة | Memoria"
247: src/content/seo.ts:106 [module-level] "مصورة أعراس في السلط — احجزي مصوّرة موثّقة | Memoria"
255: src/content/seo.ts:119 [module-level] "مصورة أعراس في مادبا — احجزي مصوّرة موثّقة | Memoria"
263: src/content/seo.ts:132 [module-level] "مصورة أعراس في جرش — احجزي مصوّرة موثّقة | Memoria"
272: src/content/seo.ts:168 [module-level] "مصورة حفل زفاف في الأردن — احجزي مصوّرة موثّقة | Memoria"
281: src/content/seo.ts:182 [module-level] "مصورة خطوبة في الأردن — احجزي مصوّرة موثّقة | Memoria"
290: src/content/seo.ts:196 [module-level] "مصورة ليلة الحنّاء في الأردن — احجزي مصوّرة موثّقة | Memoria"
299: src/content/seo.ts:210 [module-level] "مصورة تخرّج في الأردن — احجزي مصوّرة موثّقة | Memoria"
308: src/content/seo.ts:224 [module-level] "مصورة مولود جديد في الأردن — احجزي مصوّرة موثّقة | Memoria"
371: src/routes/blog.index.tsx:8 [module-level] "مدوّنة Memoria — نصائح لتصوير الأعراس والمناسبات"
```

## scripts/i18n/translate.mjs

```
18: const SYSTEM = `You translate the Arabic UI of "Memoria", a Jordanian platform for booking wedding and event photographers, into English.
21: Glossary: ميموريا = Memoria; مصوّرة/مصورة/مصوّر = photographer; العروس/عروس = bride; العميلة = client; عربون = deposit; حجز = booking; باقة = package; لوحة التح
```

## scripts/lib/env-guard.mjs

```
5: prod: "qrpkfanblpjiqgkufnrb", // memoria (production)
```

## src/components/dashboard/GoogleConnectCard.tsx

```
11: // يقرأ أوقات الانشغال فقط، ويكتب الحجوزات فوراً في تقويم «Memoria» منفصل.
```

## src/components/site/PhotographerBrand.tsx

```
8: // صفحة المصوّرة علامتها هي: اسمها في الأعلى والأسفل، وMemoria سطر صغير.
```

## src/i18n/index.ts

```
12: * The language comes from ?lang= or the memoria_lang cookie, so the server
```

## src/lib/cities.ts

```
1: // مدن الأردن كما تُكتب في Memoria، ومقارنة تتجاهل الشدّة والمسافات (عمّان = عمان).
```

## src/lib/google-calendar.server.ts

```
5: // - الكتابة: تقويم ثانوي «Memoria» ننشئه نحن (calendar.app.created)، نكتب فيه
118: /** يحفظ الربط بعد الرجوع من Google وينشئ تقويم «Memoria». */
178: // ---------- الكتابة: الحجوزات إلى تقويم «Memoria» ----------
```

## src/lib/tests/promotions.test.ts

```
19: const URL_OK = "https://memoriaa.zbooni.com/products/promo";
256: targets: [{ tier: "pro", period: "yearly", value: 160, price: 160, zbooniUrl: "https://memoriaa.zbooni.com/products/x" }],
```

## src/lib/verification.ts

```
2: // What "verified" means on Memoria. One list, used by the photographer's
```

## src/routes/api/public/hooks/booking-changed.ts

```
14: // يكتب الحجز فوراً في تقويم «Memoria» على Google إن كانت المصوّرة مربوطة.
```

## supabase/tests/promotions_check.sql

```
11: tg jsonb := '[{"tier":"pro","period":"yearly","value":160,"price":160,"zbooni_url":"https://memoriaa.zbooni.com/products/x"}]';
23: ['bad url',        format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d, replace(tg::text,'memoriaa.zbooni.com','evil.com'), actor), 'zbooni
```

## tests/dev/promo-admin.test.ts

```
8: const URL_A = "https://memoriaa.zbooni.com/products/promo";
9: process.env.ZBOONI_PRO_YEARLY_URL = "https://memoriaa.zbooni.com/products/base";
```

## tests/dev/promo-checkout.test.ts

```
7: const BASE_URL = "https://memoriaa.zbooni.com/products/base";
8: const PROMO_URL = "https://memoriaa.zbooni.com/products/promo";
```

## tests/dev/promo-stats.test.ts

```
31: targets: [{ tier: "basic", period: "monthly", value: 20, zbooniUrl: "https://memoriaa.zbooni.com/products/stats" }],
```

## tests/security/README.md

```
31: - المصفوفة الكاملة المخطط لها: `docs/MEMORIA_PHASE_2_PRODUCTION_STRATEGY.md` القسم 3. هذه نواة أولى (A/B/عروس/anon). الأدمن والملفات (Storage) والـ server funct
```

# 6. أرشيف: ما بينلمس

مستندات قديمة، فيديوهات، وملفات قاعدة بيانات تنفّذت.

- .lovable/plan/خطة-تخفيض-تكلفة-cloud-إلى-الحد-الأدنى-بدون-شراء-رصيد-2026-09-02.md (1)
- AUDIT_REPORT.md (4)
- README.md (2)
- apply_ux.js (2)
- docs/DEEP_AUDIT_2026-10-18.md (1)
- docs/DEPLOYMENT.md (7)
- docs/ELASTIC_MOTION.md (1)
- docs/LOGIC_FIX_PLAN_2026-11-16.md (8)
- docs/MEMORIA_PHASE_2_PRODUCTION_STRATEGY.md (15)
- docs/MEMORIA_PRODUCT_INTELLIGENCE_AUDIT.md (6)
- docs/MOBILE_APP_MASTER_PLAN.md (2)
- docs/MOBILE_QA_2026-11-09.md (1)
- docs/PENDING_AFTER_DOMAIN.md (12)
- docs/PHASE2_STATUS.md (2)
- docs/PHOTOGRAPHER_SIM_2026-11-13.md (1)
- docs/PROJECT_HANDOFF.md (17)
- docs/bride-photographer-scenarios.md (2)
- docs/compare/before-after.html (2)
- docs/competitors.md (5)
- docs/i18n-review.md (10)
- docs/marketing/accelerator-application-kit.md (4)
- docs/marketing/production-plan-v2.md (4)
- docs/marketing/video-production-plan.md (11)
- docs/redesign/A-product-audit.md (5)
- docs/redesign/B-creative-research.md (4)
- docs/redesign/D-brand-identity.md (5)
- docs/redesign/E-design-system.md (1)
- docs/redesign/F-technical-architecture.md (2)
- docs/redesign/_critic-review.md (3)
- docs/redesign/_route-inventory.md (50)
- docs/redesign/brand/app-icon-maskable.svg (1)
- docs/redesign/brand/app-icon.svg (1)
- docs/redesign/brand/favicon.svg (1)
- docs/redesign/brand/mark-mono.svg (1)
- docs/redesign/brand/mark-small.svg (1)
- docs/redesign/brand/mark.svg (1)
- docs/redesign/prototypes/direction-1-folio.html (2)
- docs/redesign/prototypes/direction-2-hajar.html (2)
- docs/redesign/prototypes/direction-3-plain.html (1)
- docs/redesign/prototypes/direction-4-contact-sheet.html (2)
- docs/redesign/prototypes/direction-5-sijill.html (3)
- docs/redesign/prototypes/final-1-dashboard.html (4)
- docs/redesign/prototypes/final-2-bookings.html (1)
- docs/redesign/prototypes/final.css (1)
- docs/redesign/prototypes/index.html (2)
- docs/redesign/prototypes/logos.html (7)
- docs/superpowers/specs/2026-12-08-promotions-system-design.md (1)
- docs/zbooni/plan-card.html (2)
- memoria-reel/package.json (1)
- memoria-reel/public/memoria/logo-light.svg (1)
- memoria-reel/src/Bride.tsx (3)
- memoria-reel/src/EndCard.tsx (4)
- memoria-reel/src/Journal.tsx (12)
- memoria-reel/src/Launch.tsx (4)
- memoria-reel/src/Memoria.tsx (12)
- memoria-reel/src/Night.tsx (13)
- memoria-reel/src/OneTake.tsx (10)
- memoria-reel/src/Outro.tsx (7)
- memoria-reel/src/Price.tsx (6)
- memoria-reel/src/Root.tsx (2)
- supabase/migrations/20261011100000_demo_photographers.sql (4)
- supabase/migrations/20261016130000_google_calendar_oauth.sql (3)
- supabase/migrations/20261125120000_unified_slot_guard.sql (1)
- supabase/migrations/20261222120000_single_plan_first_deposit.sql (1)
