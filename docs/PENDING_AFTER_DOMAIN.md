# بعد شراء الدومين: مشكلة الإيميلات وكل ما يتغيّر معها

> **الحالة (2026-11-04):** ميموريا نسخة تجريبية (prototype) على
> `https://memoria-production.ahmad000haddad.workers.dev`. ما في دومين بعد، واسم البزنس ممكن يتغيّر.
> هالملف يشرح المشكلة وكيف تنحل خطوة خطوة لما ينشرى الدومين. **لازم ينحل قبل ما نجيب مصوّرات أو عرايس حقيقيات.**

---

## 1. المشكلة

الإيميلات بتنبعت عن طريق **Resend** من العنوان التجريبي `onboarding@resend.dev`
(المتغيّر `EMAIL_FROM` في `wrangler.jsonc`).

عنوان Resend التجريبي **بيوصل بس لإيميل صاحب حساب Resend** (`ahmad000haddad@gmail.com`).
أي إيميل لغيره بيفشل بالخطأ:

```
You can only send testing emails to your own email address (ahmad000haddad@gmail.com).
```

بآخر أسبوعين (لحد 2026-11-04): 11 إيميل فشل و 6 وصلوا (اللي وصلوا كانوا لأحمد نفسه).
للتأكد بأي وقت (Supabase SQL editor، مشروع الإنتاج `qrpkfanblpjiqgkufnrb`):

```sql
select status, left(coalesce(error,''),90) as err, count(*)
from email_log where created_at > now() - interval '14 days'
group by 1,2 order by 3 desc;
```

### شو بيتعطّل بسببها (لأي عروس أو مصوّرة غير أحمد)

| المكان | شو بيصير هلأ | الكود |
|---|---|---|
| رمز تأكيد طلب الحجز | ما بيوصل. ولأن الواتساب كمان مش مضبوط، الطلب **بيتأكد تلقائياً** (`verified_via = 'auto'`) بدون أي تحقق | `src/lib/booking.functions.ts` (`markBookingVerified(row.id, "auto")`) |
| رموز الأمان للعروس (step-up OTP) | ما بتوصل ← العروس **ما بتقدر تلغي حجز فيه عربون، ولا توافق على ملحق فيه مبلغ**. بتشوف "تعذّر إرسال الرمز… راسلي فريق ميموريا" | `src/lib/stepup.server.ts` |
| إيميلات العروس كلها | موافقة المصوّرة، تذكيرات العربون، تذكير قبل العرس، المتبقي، التسليم، الملاحق، الإلغاء | `src/lib/notify.server.ts`، `src/lib/email.server.ts`، `src/routes/api/public/hooks/*` |
| إيميلات المصوّرة | طلب جديد، "جاهزة للموعد؟"، "مرّت 48 ساعة بدون إيصال"، **تنبيه تغيّر طرق الدفع** (حماية الحساب المخترق) | `booking-deadlines.ts`، `email-reminders.ts` |
| تنبيهات الإدارة | بلاغات الصفحات ودفعات الاشتراك بتوصل لأن الأدمن = أحمد (ما بتتأثر) | `profile-reports.functions.ts`، `admin-alerts.functions.ts` |

> الإشعارات داخل الموقع (notifications) وتيليجرام للمصوّرات **شغّالين**. المشكلة بالإيميل بس.

---

## 2. الحل (بالترتيب)

### أ) شراء الدومين
- لما يتثبّت اسم البزنس. أمثلة: `memoria.jo` أو `getmemoria.com`.
- أي مزوّد (Namecheap، Cloudflare Registrar، GoDaddy…). **Cloudflare Registrar أسهل** لأن الموقع أصلاً على Cloudflare Workers.

### ب) توثيق الدومين بـ Resend (هاد اللي بيحل الإيميلات)
1. ادخل https://resend.com/domains ← **Add Domain** ← اكتب الدومين (أو subdomain متل `mail.memoria.jo`).
2. Resend بيعطيك 3–4 سجلات DNS (SPF من نوع `TXT`، وDKIM من نوع `TXT`/`CNAME`، و`MX` اختياري للـ bounce).
3. ضيفهم عند مزوّد الدومين (Cloudflare → DNS → Add record). **خلّي الـ CNAME بدون Proxy (رمادي).**
4. ارجع لـ Resend واضغط **Verify**. ممكن ياخد من دقائق لساعات.
5. (مستحسن) ضيف سجل DMARC: `TXT` على `_dmarc` بقيمة `v=DMARC1; p=none;`، حتى ما تروح الإيميلات للسبام.

### ج) تغيير عنوان الإرسال بالكود
في `wrangler.jsonc` → `vars`:

```jsonc
"EMAIL_FROM": "Memoria <noreply@الدومين>",
```

(احذف التعليق اللي فوقه عن العنوان التجريبي.) بعدها: build ← commit ← push ← `npx wrangler deploy`.

`RESEND_API_KEY` موجود أصلاً كـ secret بالـ Worker، وما بيتغيّر.

### د) التأكد إنه انحل
1. اعمل حجز تجريبي بإيميل **غير** إيميل أحمد، ولازم يوصل رمز التأكيد.
2. شغّل الاستعلام بالقسم 1، ولازم ما يطلع فشل جديد.
3. جرّب من صفحة متابعة الحجز "إلغاء حجز فيه عربون"، ولازم يوصل رمز الأمان للعروس.
4. افحص إنه الحجوزات الجديدة ما عاد تتأكد `auto`:
   ```sql
   select verified_via, count(*) from bookings where created_at > now() - interval '3 days' group by 1;
   ```

---

## 3. إذا الدومين صار رابط الموقع كمان (مش بس للإيميل)

إذا بدنا الموقع نفسه يصير على الدومين بدل `workers.dev`:

1. **Cloudflare:** Workers & Pages ← `memoria-production` ← Settings ← Domains & Routes ← Add custom domain.
2. **`wrangler.jsonc`:** `PUBLIC_APP_URL` = `https://الدومين`. أغلب الكود بيقرأه (27 مكان، وفيهم الـ fallback القديم `|| "https://memoria-production…"`، وما بيضر).
3. **روابط مكتوبة مباشرة بالكود (لازم تتغيّر يدوياً):**
   - `src/content/seo.ts` ← `SITE_URL`
   - canonical و`og:url` و`og:image` بالصفحات: `src/routes/index.tsx`، `about.tsx`، `app.tsx`، `contact.tsx`، `faq.tsx`، `for-clients.tsx`، `for-photographers.tsx`، `guide.tsx`، `photographers/$username.tsx`، `photographers/join.tsx`
   - للبحث عنهم كلهم: `grep -rn "ahmad000haddad.workers.dev" src`
4. **Supabase Auth** (Dashboard ← Authentication ← URL Configuration): غيّر **Site URL** وضيف الدومين لـ **Redirect URLs**، وإلا تسجيل الدخول ورابط استعادة كلمة المرور بيرجعوا على الرابط القديم.
5. **Google Calendar OAuth** (Google Cloud Console ← Credentials ← OAuth client): ضيف redirect URI جديد
   `https://الدومين/api/public/google/callback` (الكود بيبنيه من `PUBLIC_APP_URL` في `src/lib/google-calendar.server.ts`).
   وإذا بدك، ضيف الدومين بـ Authorized JavaScript origins كمان.
6. **Telegram webhook:** بيتسجّل تلقائياً من `ensureTelegramWebhook()` على `PUBLIC_APP_URL`. تأكد إنه رجع اشتغل بعد التغيير.
7. **Zbooni و PayTabs (روابط الرجوع والـ webhook)** إذا مضبوطين على الرابط القديم: حدّثهم من لوحاتهم.
8. **روابط العرايس القديمة** (`/track/...`) على `workers.dev` بتضل شغّالة لأنه نفس الـ Worker. ما في داعي لـ redirect.

---

## 4. إذا تغيّر اسم البزنس

- الاسم موجود بالعربي والإنجليزي ("ميموريا" / "Memoria") بحوالي 73 ملف تحت `src`، بالترجمات `src/i18n/en.json`، وبـ `public/manifest.webmanifest`.
- قوالب الإيميل: `src/lib/email.server.ts` (`layout`) و`src/lib/verification.server.ts`.
- الإيميلات بتطلع باسم `EMAIL_FROM` (الجزء قبل `<…>`).
- بوت تيليجرام اسمه `MemoriaJoBot` (`TELEGRAM_BOT_USERNAME`)، ومتجر Zbooni `memoriaa.zbooni.com`.
- إيميل الدعم الظاهر للناس `ahmad000haddad@gmail.com`: بالفوتر (`src/components/site/Footer.tsx`)، و`about.tsx`، و`contact.tsx`. بعد الدومين، الأفضل يصير `support@الدومين`.
- **نصيحة:** ثبّت الاسم أولاً، بعدين اشتري الدومين، بعدين اعمل الخطوات 2 و 3 مرة وحدة.

---

## 5. أشياء مرتبطة (اختيارية بس مهمّة)

- **واتساب كقناة تأكيد تانية:** محتاج `WHATSAPP_PUBLIC_NUMBER` و`WHATSAPP_API_TOKEN` و`WHATSAPP_PHONE_ID` و`WHATSAPP_APP_SECRET` (WhatsApp Cloud API). هلأ ولا واحد منهم موجود بالإنتاج (`npx wrangler secret list`). بدونه الإيميل هو القناة الوحيدة، وإذا فشل الإيميل والواتساب مش مضبوط بيصير التأكيد التلقائي (`auto`). القرار: الإيميل لحاله بيكفي بعد التوثيق، والواتساب تحسين لاحق.
- **التأكيد التلقائي `auto`:** بعد التوثيق، فكّر تمنعه (بدل ما يتأكد لحاله، العروس تشوف "أعيدي الإرسال"). المكان: `src/lib/booking.functions.ts` (فرعين فيهم `markBookingVerified(row.id, "auto")`).
- **Supabase Auth SMTP:** إيميلات تسجيل المصوّرات واستعادة كلمة المرور بتطلع من مرسل Supabase الافتراضي، وهو محدود جداً (بضع إيميلات بالساعة). بعد الدومين: Authentication ← SMTP Settings ← ضيف Resend SMTP (`smtp.resend.com`، المنفذ 465، المستخدم `resend`، كلمة المرور = RESEND API key).

---

## 6. بعد الدومين: كلمة سر لرابط المتابعة (التصميم متّفق عليه)

المشكلة الجذرية: المصوّرة بتشوف رابط متابعة العروس (`client_tracking_token`)، فبتقدر تتصرف كأنها العروس. رمز الإيميل (step-up) بيحمي الإلغاء والملاحق، بس محتاج إيميلات شغّالة. الخطة:

- **أول دخول للعروس:** شاشة "اختاري كلمة سر سهلة، ولا تخبري المصوّرة". إذا المصوّرة فتحت الرابط أول مرة، بتظهرلها رسالة إنه هاد للعروس.
- **التخزين:** الكلمة مشفّرة (PBKDF2 + salt) بجدول منفصل `booking_track_auth` (RLS بدون policies)، **مش** على جدول `bookings`، لأن المصوّرة بتقرأ `bookings` وممكن تكسرها offline.
- **البوابة على مستوى الخادم:** كوكي httpOnly موقّع (HMAC بمفتاح `SUPABASE_SERVICE_ROLE_KEY`) بعد التحقق. دالة `assertTrackAccess(token)` بتنستدعى بكل دوال الرابط:
  - `getBookingByToken` (بترجع `locked` + وضع set/enter)
  - `clientCancelBooking`، `respondAddendum`، `clientMarkReceived`، `clientMarkDepositSent`، `clientAddNote`
  - `submitReviewByToken`، `saveEventDayInfo`، `clientEditDetails`
  - `sendMessageByToken` و`getMessagesByToken`، `getGalleryByToken`

  وحد 8 محاولات بالساعة.
- **نسيان أو تغيير الكلمة:** رمز على **إيميل العروس** (`issueStepUpCode` بغرض جديد `reset`)، مش إرسال الكلمة نفسها. بنفس الطريقة بتسترجع العروس الوصول إذا المصوّرة سبقتها وحطّت كلمة.
- بتنطبق بس حيث `stepUpApplies(bk)` (حجز مش يدوي وفيه إيميل).
- **رمز الإيميل للإلغاء والملاحق بيضل** كطبقة تانية (للحجوزات القديمة، وإذا العروس شاركت الكلمة).
- **بديل بدون دومين:** ربط تيليجرام للعروس (البوت موجود، `TELEGRAM_BOT_TOKEN`)، بس أصعب على العروس.

## 7. مرجع: تدقيق الإساءة (2026-11-04)

- التفاصيل والجداول: `docs/bride-photographer-scenarios.md` القسم 20.
- migrations مطبّقة على الإنتاج (تأكّدت منها): `20261104120000_profile_reports.sql`، `20261104130000_no_deposit_autocancel.sql`، `20261104140000_abuse_hardening.sql` (نسخة الإنتاج من الأخيرة بدون حقل `policy_source` بالـ audit، ما بيأثر)، `20261104160000_payment_change_alerts.sql`.
- ملفات الحماية: `src/lib/abuse.server.ts` (حدود معدّل + IP)، `stepup.server.ts` و`stepup.functions.ts`، `src/components/StepUpBox.tsx`، trigger `aa_guard_booking_direct_updates` (36 عمود محمي)، لقطة سياسة الاسترداد، منع تقييم الحجز اليدوي.
- قرارات أحمد: تقييم الحجز اليدوي ممنوع (بس عرايس حقيقيات عبر المنصّة). إخفاء `client_tracking_token` عن المصوّرة لسا مفتوح، والحل هو القسم 6.

## 8. SEO: الوضع، وشو لازم ينعمل مع الدومين

تدقيق 2026-11-05 على الموقع الحقيقي بعين Googlebot. **القرار:** ما نستثمر بالـ SEO الثقيل (أدوات مدفوعة، Search Console، روابط خارجية) قبل الدومين، لأن أي ترتيب على `workers.dev` بيضيع لما ننقل، والاسم ممكن يتغيّر.

### الموجود ومنيح
- كل صفحة عامة إلها عنوان ووصف خاص، وبيوصلوا من السيرفر (SSR) جاهزين.
- canonical لكل صفحة، و`lang="ar" dir="rtl"`.
- `robots.txt` بيمنع الصفحات الخاصة (`/dashboard/`، `/track/`، `/contracts/`، `/review/`، `/api/`) — الملف: `src/routes/robots[.]txt.ts`.
- `sitemap.xml` فيه كل الصفحات مع `lastmod` (34 رابط وقت التدقيق) — الملف: `src/routes/sitemap[.]xml.ts`.
- بيانات منظّمة (JSON-LD): `ProfessionalService` + `Offer` لصفحة المصوّرة، و`FAQPage` + `BreadcrumbList` + `Service` لصفحات المدن والمناسبات.
- محتوى: 7 صفحات مدن، 5 مناسبات، 6 مقالات (`src/content/seo.ts`، `src/content/blog.ts`).

### انصلح بنفس اليوم (commit `ec81050`)
| المشكلة | الحل | المكان |
|---|---|---|
| صفحة المصوّرة كانت توصل لجوجل "جاري التحميل…" بس (بدون H1 ولا نص) | الـ loader بيجيب الباقات كمان، وحالة التحميل من السيرفر صارت تعرض الاسم والمدينة والنبذة والباقات بأسعارها | `src/routes/photographers/$username.tsx` (`loader`، `SeoPreview`) |
| وصف صفحة المصوّرة = النبذة كما هي (أحياناً 3 كلمات) | إذا النبذة أقل من 80 حرف بنكمّلها: الاسم، المدينة، "باقات تبدأ من X د.أ" | نفس الملف، `head()` |
| النسخة الإنجليزية مش مفهرسة (نفس الرابط + كوكي) | `hreflang` ar/en/x-default لكل صفحة فيها canonical، و`?lang=en` صار canonical لنفسه | `src/server.ts` (`withHreflang`) |
| عناوين المدن بتقول "احجزي مصوّرة موثّقة" (مش كل المصوّرات موثّقات) | صارت ": الأسعار والمواعيد المتاحة" | `src/content/seo.ts` |

### لازم ينعمل بعد الدومين (بالترتيب)
1. **نقل الموقع للدومين:** الخطوات بالقسم 3. كل الروابط المكتوبة مباشرة (61 مكان بـ 41 ملف وقت التدقيق) بتطلع بـ `grep -rn "ahmad000haddad.workers.dev" src`. الـ canonical وhreflang والـ sitemap كلهم بيتبعوا هالروابط و`SITE_URL` بـ `src/content/seo.ts`.
2. **Redirect 301 من `workers.dev` للدومين** لكل الصفحات العامة (مش `/track/` و`/api/` حتى ما تنكسر روابط العرايس القديمة والـ webhooks). مكانه الطبيعي `src/server.ts` قبل `handler.fetch`: إذا `url.hostname` بينتهي بـ `workers.dev` والمسار عام ← `Response.redirect(newUrl, 301)`.
3. **Google Search Console:** أضف الدومين (Domain property، تحقق DNS TXT من Cloudflare)، وابعت `https://الدومين/sitemap.xml`. بعد أسبوعين شوف Pages ← "Why pages aren't indexed".
4. **Bing Webmaster Tools:** استورد من Search Console بنقرة.
5. **`og:image` خاص لكل مدينة ومقال:** هلأ كلهم `og-default.png` (صفحات المصوّرات بتستعمل صورة الغلاف ✅). الحل: route بيولّد صورة 1200×630 فيها عنوان الصفحة (مثلاً `/og/[slug].png` بـ `workers-og` أو `@vercel/og`)، أو صور ثابتة بـ `public/og/`. وبعدين `og:image` بـ `SeoLanding.tsx` و`blog.$slug.tsx`.
6. **`hreflang` بالـ sitemap (اختياري):** `xhtml:link` لكل رابط بـ `sitemap[.]xml.ts`. الـ HTML كافي هلأ.
7. **محتوى:** مقالات أكثر عن أسئلة حقيقية من Search Console (أسعار التصوير بكل مدينة، الحنّة، الجاهة). ومع زيادة المصوّرات المنشورات، صفحاتهن هي أقوى صفحات للبحث باسمهن.
8. **أداة SEO (اختياري، لاحقاً):** `open-seo` (https://github.com/every-app/open-seo، مسجّلة بـ `skills-library/TOOLS.md`) بتحتاج مفتاح DataForSEO مدفوع بالاستخدام. نجرّبها بس بعد كم شهر بيانات بـ Search Console.

### للتأكد بأي وقت
افتح أي صفحة بـ `view-source:` أو بطلب بـ user-agent Googlebot، وتأكد من: `<title>`، `name="description"`، `rel="canonical"`، 3 روابط `hreflang`، ووجود `<h1>` بالنص (خصوصاً `/photographers/<username>`).

---

## 10. أشياء لقيناها بتدقيق المنطق (2026-11-20) وتنتظر الدومين

| المشكلة | ليش تنتظر الدومين | الحل بعد الدومين | الكود |
|---|---|---|---|
| **العروس عالقة:** ما بتقدر تلغي حجز بعد ما بعتت العربون، ولا توافق على أي ملحق (حتى نقل الموعد)، لأن رمز الأمان (step-up) بينبعت بالإيميل وبيفشل | الإيميل sandbox | يرجع يشتغل لحاله بعد توثيق Resend. تأكّد من الخطوة 3 بالقسم 2-د | `src/lib/stepup.server.ts`، `cancellation.functions.ts` (`clientCancelBooking`)، `extras.functions.ts` (`respondAddendum`) |
| **تزوير توقيع العقد:** المصوّرة عندها رابط التوقيع `/contracts/<sign_token>`، فبتقدر توقّع باسم العروس من الصفحة العامة. `signContract` ما بيطلب أي رمز، والحماية الوحيدة إيميل نسخة للعروس (وما بيوصل هلأ) | الحل الصحيح رمز على إيميل العروس | ضيف غرض `contract` لـ `StepPurpose` بـ `stepup.server.ts` (+ نص بـ `PURPOSE_TEXT`)، وبـ `signContract` استدعي `consumeStepUpCode(bookingId, "contract", data.code)` لما `stepUpApplies(bk)`. وبالواجهة `contracts.$token.tsx` استعمل `StepUpBox` قبل زر التوقيع | `src/lib/contracts.functions.ts` (`signContract`) |
| **تقييم ذاتي:** المصوّرة بتعرف رابط التقييم `/review/<tracking_token>` فبتقدر تقيّم حالها | أولوية منخفضة (قرار أحمد)، والحل الجذري كلمة سر الرابط (القسم 6) | القسم 6 | `src/lib/booking.functions.ts` (`submitReview…`) |

## 9. قائمة تحقق سريعة

- [ ] اسم البزنس ثابت
- [ ] شراء الدومين
- [ ] Resend: إضافة الدومين + DNS + Verify
- [ ] `EMAIL_FROM` في `wrangler.jsonc` + deploy
- [ ] حجز تجريبي بإيميل غريب ← وصل الرمز
- [ ] (اختياري) الموقع على الدومين: Cloudflare custom domain + `PUBLIC_APP_URL` + الروابط المكتوبة مباشرة + Supabase URLs + Google redirect
- [ ] Supabase Auth SMTP على Resend
- [ ] إيميل الدعم `support@الدومين`
- [ ] منع `auto` verify (اختياري)
- [ ] كلمة سر رابط المتابعة (القسم 6)
- [ ] رمز إيميل لتوقيع العقد + تجربة الإلغاء والملاحق (القسم 10)
- [ ] SEO (القسم 8): redirect 301 من workers.dev، Search Console + sitemap، Bing، og:image للمدن والمقالات

---

## 11. من المرحلة 2 (2026-11-25): كل ما ينتظر الدومين

المرجع الكامل: `docs/MEMORIA_PHASE_2_PRODUCTION_STRATEGY.md` القسم 4 و`docs/PHASE2_STATUS.md`.

1. **Resend + SPF/DKIM/DMARC** على subdomain للمعاملات (`mail.<الدومين>`). DMARC يبدأ `p=none` أسبوعين ثم `quarantine` ثم `reject`. تحقق برؤوس `spf=pass dkim=pass dmarc=pass` في Gmail وOutlook.
2. **outbox داخل Postgres** (`notification_outbox` مع `dedupe_key` فريد، إعادة محاولة 1د/5د/30د/3س ثم `dead`، `FOR UPDATE SKIP LOCKED`، `delivery_log` لكل قناة). تصميمه بالقسم 4.4 من التقرير. لا قيمة له قبل أن يصل الإيميل فعلاً.
3. **ربط webhook Resend** (bounces/complaints) عبر route جديد `hooks/resend`.
4. **تحويل الإيميل لقناة التحقق من الرقم** (OTP بالإيميل) بدل `auto`، ثم إيقاف مسار `markBookingVerified(…, "auto")`.
5. **Supabase Auth SMTP** على Resend (تأكيد الحساب وإعادة كلمة المرور حالياً بمزوّد Supabase المحدود).
6. **ترقية Resend** للخطة المدفوعة (Free = 100 رسالة باليوم، لا تكفي للإطلاق).
7. **استرجاع رابط التتبع للعروس** (`recoverTrackingLinks`) يعتمد الإيميل.
8. **الموافقة/الإلغاء بعد العربون** للعروس (رمز step-up بالإيميل) انظر القسم 10.

### مؤجّل بقرار أحمد (ليس دومين)
- **Telegram:** محجوب بالأردن بلا VPN. لا نعتمد عليه لتنبيهات المراقبة أو المصوّرات. بدائل تُدرس لاحقاً: إيميل (بعد الدومين)، push، واتساب.
- **واتساب Cloud API + قوالب Meta المعتمدة:** غير مُهيّأ. قرار لاحق.
- **لا إعادة هيكلة للكود** (قرار 2026-11-25): الأداء بتحسينات موضعية فقط.
- **صور التسليم:** خارج Memoria (Drive/WeTransfer) باشتراك المصوّرة نفسها. Memoria تخزّن فقط ثمبنيل خفيفاً جداً بصيغة WebP.

---

## 12. من نقل الهوية لهالِس / Halesse (2026-12-23)

> الاسم ثبت: **هالِس / Halesse**. وين مكتوب بهالملف "Memoria" كاسم مرسل أو نص ظاهر، استعمل Halesse.
> الخطة: `docs/HALESSE_MASTER_PLAN.md` · قائمة الأماكن: `docs/brand-name-locations.md` (القسم 3 = الروابط)

**قبل الشراء**
- [ ] فحص علامة "هالس" التجارية بالأردن (قريبة من حلوى Halls)
- [ ] `halesse.com` كان متاح يوم 2026-12-23. افحصه من جديد قبل الدفع
- [ ] حجز حسابات السوشال بنفس الاسم

**مع الدومين**
- [ ] `EMAIL_FROM` = `Halesse <noreply@الدومين>`
- [ ] توحيد عنوان الموقع بمكان واحد: كل الروابط المكتوبة حرفياً تقرأ من `src/content/site-url.ts`، والخادم من `PUBLIC_APP_URL`
- [ ] وظيفة `notify_booking_changed` بقاعدة البيانات فيها رابط `workers.dev`: migration **جديدة** بالرابط الجديد
- [ ] فحص `cron.job` بالإنتاج: ملف قديم بيجدول مزامنة iCal على رابط lovable. إذا لسا شغّال، بيتوقف أو بيتعدّل
- [ ] رابط اللعبة `public/game/game.js:733` (لسا على lovable)
- [ ] مثال الرابط بـ`dashboard.whatsapp-templates.tsx:49` (`memoria.app` مش إلنا)
- [ ] `@memoria_jo` بـ`src/routes/__root.tsx:151` بعد حجز الحساب
- [ ] إيميل الدعم `support@الدومين` بكل الأماكن: الفوتر، `about`، `contact`، `recover`
- [ ] Google OAuth: اسم التطبيق وشاشة الموافقة، مش بس رابط الرجوع
- [ ] Supabase: قوالب إيميلات الدخول بالاسم الجديد
- [ ] Zbooni: اسم المتجر ورابطه وروابط المنتجات الأربعة بـ`wrangler.jsonc`، والسماح للرابط الجديد بـ`src/lib/promotions.admin.server.ts`

**انتباه يوم النقل**
- الدومين الجديد بيطلّع كل المستخدمين، وبيوقف الإشعارات لحد ما يفعّلوها، والتطبيق المثبّت بده تثبيت من جديد. الأفضل قبل المصوّرات الحقيقيات.
- اسم الـWorker `memoria-production` بيضل.

**فحوصات ما بتنعمل قبل الدومين (الإيميل ما بيوصل)**
- [ ] رمز تأكيد الحجز لإيميل عروس حقيقي
- [ ] إلغاء حجز فيه عربون، والموافقة على ملحق بمبلغ
- [ ] شكل الإيميلات الجديدة على Gmail وOutlook والموبايل
- [ ] استعادة كلمة مرور المصوّرة
