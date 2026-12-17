# شوارع المدينة — ديمو سواقة 3D

ديمو سواقة في مدينة، بيشتغل في المتصفح (three.js). الغرض منه إنه يوضح شكل اللعبة،
وإن اللوحات اللي على الطريق تقدر تشيل إعلانات محلات.

## الأصول والتراخيص

| الأصل | المصدر | الرخصة |
|---|---|---|
| محرك العرض | [three.js](https://threejs.org) r170 | MIT |
| موديلات العربيات | [Kenney Car Kit](https://kenney.nl/assets/car-kit) | CC0 |
| موديلات المشاة (بأنيميشن المشي) | [Kenney Blocky Characters](https://kenney.nl/assets/blocky-characters) | CC0 |
| خامات الأسفلت والرصف والحوائط والزجاج والمعدن | [ambientCG](https://ambientcg.com) | CC0 |
| سماء وإضاءة HDRI | [Poly Haven](https://polyhaven.com) — `kloofendal_48d_partly_cloudy_puresky` | CC0 |
| صور الإعلانات | صور CC0 من Openverse / Wikimedia Commons | CC0 |

كل الأصول فوق مسموح باستخدامها وتضمينها وإعادة توزيعها داخل صفحة عامة.

## تغيير الإعلانات

اللوحات بتقرأ الصور من `assets/ads/`، والقائمة في `src/assets.js` (ثابت `AD_IMAGES`).
عشان تغيّر إعلان: حط الصورة بنفس المقاس (1024×512) في `assets/ads/` وغيّر اسم الملف
في القائمة، أو ضيف سطر جديد. اللوحة الأخيرة (`ad-07-your-slot.jpg`) فاضية ومكتوب
عليها «إعلانك هنا».

أسماء المحلات والأسعار في الإعلانات وهمية للعرض فقط.
