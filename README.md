# SAMY 2027 — Content & Growth Hub

موقع عربي لإدارة خطة المحتوى اليومية لعام 2027 ومتابعة التنفيذ وقراءة إحصائيات المنصات من Metricool.

## الملفات
- `index.html`, `styles.css`, `app.js`: الموقع.
- `data/content-2027.json`: خطة 365 يومًا.
- `supabase-schema.sql`: إنشاء جدول قاعدة البيانات وسياسات الخصوصية.
- `config.example.js`: مثال إعدادات Supabase.

## التشغيل السريع
1. ارفع كل محتويات المجلد إلى مستودع GitHub جديد.
2. من Settings → Pages اختر Deploy from a branch ثم `main` و`/ (root)`.
3. افتح رابط GitHub Pages. الموقع يعمل مبدئيًا بوضع محلي على نفس المتصفح.

## تفعيل المزامنة بين الأجهزة
1. أنشئ مشروعًا في Supabase.
2. افتح SQL Editor ونفّذ كامل محتوى `supabase-schema.sql`.
3. من Project Settings → API انسخ Project URL و anon public key.
4. افتح الموقع → الإعدادات، الصق الرابط والمفتاح واضغط حفظ الإعدادات والاتصال.
5. أنشئ حسابًا بالبريد وكلمة مرور من نفس الصفحة، ثم سجّل الدخول.
6. فعّل تأكيد البريد في Supabase أو عطّله حسب إعداداتك. عند تفعيل التأكيد قد تحتاج الضغط على رابط البريد أولًا.
7. بعد تسجيل الدخول، البيانات الجديدة والموجودة محليًا يمكن مزامنتها من خلال حفظ السجل.

## مهم
- لا تضع `service_role` key في ملفات الموقع أو GitHub.
- وضع Local يحفظ البيانات في المتصفح الحالي فقط. استخدم Supabase للمزامنة عبر الأجهزة.
- خذ نسخة احتياطية JSON دوريًا.
- لا تحفظ بيانات العملاء أو تفاصيل الجلسات النفسية في هذا الموقع.
- إدخال مؤشرات المتابعين والمشاهدات والاستفسارات والحجوزات يدويًا أُزيل من الواجهة.
- عرض Metricool الحالي يقرأ آخر ملف إحصائيات محفوظ في `data/metricool-live.json`؛ هذا وحده لا ينشئ مزامنة تلقائية مباشرة.
- التحديث الآلي المباشر من Metricool إلى الموقع يحتاج Metricool API (متاح في باقتي Advanced وCustom) مع تخزين الرمز في GitHub Secrets وتشغيل مهمة مجدولة. لا تضع الرمز في ملفات الموقع أو في المحادثة.
- بيانات الاستفسارات والحجوزات والإيرادات لا يوفرها Metricool كإحصائيات اجتماعية؛ تحتاج ربط نظام الحجز/نموذج الموقع ومصدر الدفع بشكل منفصل.

## الاستيراد والتصدير
من الإعدادات يمكنك تنزيل نسخة JSON واستيراد نسخة محفوظة. ومن صفحة التسجيل يمكنك تصدير CSV.


## سجل الإنجازات السنوي
- يوجد تبويب **تسجيل الإنجازات** لإضافة الحجز أو التنفيذ أو المحاضرات أو الورش أو التعاون أو الحلقات أو الاعتمادات.
- السجل منفصل عن خطة المحتوى، ويُحفظ محليًا ويُزامن مع جدول `annual_records` عند تسجيل الدخول إلى Supabase.
- لتفعيل المزامنة، افتح Supabase → SQL Editor ونفّذ النسخة المحدثة من `supabase-schema.sql` مرة واحدة. هذا يضيف جدولًا مستقلًا ولا يغيّر جداول العملاء أو الحجوزات في الموقع المهني.
- زر **تصدير السجل لتحليله هنا** ينزّل ملف JSON يمكن إرفاقه في محادثة ChatGPT لإعداد الجرد والإحصائيات السنوية.
- لا تسجل أسماء أو أرقام تواصل أو تفاصيل جلسات أو بيانات صحية تخص أي شخص.

## دليل النشر والترويج 2027
- تبويب **دليل النشر والترويج** يوضح قواعد الإنتاج والنشر على Facebook وInstagram وTikTok وYouTube وLinkedIn وWhatsApp وTelegram.
- كل صيغة تحدد الأصل الإبداعي لا المنصة الحصرية؛ توجد نسخ مكيّفة لكل منصة في استوديو المحتوى.
- الكاروسيل القياسي خمس صور متتابعة، وفيديو الظهور أمام الكاميرا لا يتجاوز دقيقتين.
- ملفات الأصول تحتوي `production_spec` و`promotion_plan` و`distribution_plan` لكل يوم بعد 16 يناير 2027.
- المناسبات المصرية تُستخدم فقط عندما توجد زاوية نفسية أو صحية واضحة؛ المناسبات المتغيرة تُراجع رسميًا قبل تثبيت التاريخ.


## الهوية البصرية والشخصيات الثابتة 2027
- يفرض استوديو الصور اختيار الشخصية برمجيًا قبل إرسال الوصف إلى Gemini؛ لا يترك اختيار الشخصية للموديل.
- قواعد الشخصيات ADAM وLINA وتفاصيل الملامح وتوزيع الظهور موثقة في `VISUAL-CHARACTER-BIBLE-2027.md`.
- التعيين العام يتناوب حسب رقم اليوم في السنة، مع تخصيص الموضوعات الصريحة المتعلقة بصحة المرأة أو الرجل للشخصية الملائمة، دون استنتاجات نمطية.
- لضمان تطابق الوجه فعليًا بين الصور المستقلة، يجب إرفاق صورة مرجعية معتمدة للشخصية في Gemini؛ الوصف النصي وحده لا يضمن تطابق الوجه.


## Daily character-reference guide — 2027 image posts
- The image studio displays the exact approved character reference images to attach to Gemini above each image prompt, including name, age, ID, and selection reason.
- The library includes Adam, Lina, Youssef, Maya, Omar, Nour, Hassan, and Fatma. The application selects only the age/gender-appropriate reference(s) for each topic; it never asks the user to upload all characters.
- The guide appears for static image posts, image designs, and carousels only. Video days, video scripts, and video assets are not modified.
- When a human character is not needed, the guide explicitly says not to attach a human reference.
- The same upload checklist is included in the copied image-generation prompt.
