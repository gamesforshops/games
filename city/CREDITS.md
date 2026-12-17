# شوارع المدينة — ديمو سواقة 3D

ديمو سواقة في مدينة، بيشتغل في المتصفح (three.js). الغرض منه إنه يوضح شكل اللعبة،
وإن اللوحات اللي على الطريق تقدر تشيل إعلانات محلات.

## الأصول والتراخيص

### أساسيات
| الأصل | المصدر | الرخصة |
|---|---|---|
| محرك العرض | [three.js](https://threejs.org) r170 | MIT |
| عربيات ومشاة أساسية | [Kenney Car Kit](https://kenney.nl/assets/car-kit)، [Kenney Blocky Characters](https://kenney.nl/assets/blocky-characters) | CC0 |
| خامات الأسفلت والرصف والحوائط والزجاج والمعدن | [ambientCG](https://ambientcg.com) | CC0 |
| سماء وإضاءة HDRI | [Poly Haven](https://polyhaven.com) — `kloofendal_48d_partly_cloudy_puresky` | CC0 |
| صور الإعلانات | صور CC0 من Openverse / Wikimedia Commons | CC0 |

### موديلات من Sketchfab — CC BY 4.0 (لازم ذكر المؤلف)
| الموديل | المؤلف | المصدر | التغيير |
|---|---|---|---|
| Toyota Hiace Microbus Port Said Al-5000 Line | Abdelrahman Elbaqsawi ([ملفه](https://sketchfab.com/abdelrahmanbesso82)) | [المصدر](https://sketchfab.com/3d-models/toyota-hiace-microbus-port-said-al-5000-line-59dcb878d0a540f59bafd7d48eb8bea0) | تقليل المثلثات 1,000,028 ← 35,670 |
| 1990 Toyota Hiace (H100) | ImperialBlue ([ملفه](https://sketchfab.com/ImperialBlue3D)) | [المصدر](https://sketchfab.com/3d-models/1990-toyota-hiace-h100-1764351001194f66b85c495dd8ce2d71) | تصغير الخامة إلى 512px، الهندسة زي ما هي |
| 2005 Toyota Hiace | DisneyCars ([ملفه](https://sketchfab.com/supercarmodels)) | [المصدر](https://sketchfab.com/3d-models/2005-toyota-hiace-a066fa74844c43878f7174d3ade85773) | تصغير الخامات إلى 512/256px |
| Peugeot 504 | 3d_engineer ([ملفه](https://sketchfab.com/3d_engineer)) | [المصدر](https://sketchfab.com/3d-models/peugeot-504-2bf330a3c92c4b89959fe1fbb1b197d9) | تقليل المثلثات 481,777 ← 27,061، خامات 256px |
| LADA Taxi | abbmo ([ملفه](https://sketchfab.com/abbmo)) | [المصدر](https://sketchfab.com/3d-models/lada-taxi-e75073fa0888469b89cb5c9bae48a4ba) | دهان تاكسي الأقصر فوق الموديل الأصلي |
| Low-poly Man | SingleWayArt ([ملفه](https://sketchfab.com/singlewayart)) | [المصدر](https://sketchfab.com/3d-models/low-poly-man-7b93db2d46d847f191cf5e841b322856) | ظبط المقاس على طول الإنسان |
| Low-poly Woman | SingleWayArt ([ملفه](https://sketchfab.com/singlewayart)) | [المصدر](https://sketchfab.com/3d-models/low-poly-woman-752778128b9a4b578586dbce40c0366f) | ظبط المقاس على طول الإنسان |
| Low-poly Girl | SingleWayArt ([ملفه](https://sketchfab.com/singlewayart)) | [المصدر](https://sketchfab.com/3d-models/low-poly-girl-3e79fef9da5f4db7b6a46f3e0ff89328) | ظبط المقاس على طول الإنسان |

الرخصة لكل الموديلات دي: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) — ملفات الترخيص الأصلية في `/downloads/sf/`.

### موديلات اتعملت بـ Tripo AI من صور المستخدم
- الكارو بالحمار والموتوسيكل — اتعملوا بـ [Tripo AI](https://www.tripo3d.ai/) من صور المستخدم.
- الخطة المجانية في Tripo: المخرجات بتبقى عامة (public) ومش للاستخدام التجاري — [شروط Tripo](https://www.tripo3d.ai/terms).
- التغيير: الكارو 395,462 ← 11,438 مثلث، الموتوسيكل 420,906 ← 8,204 مثلث، الخامات 512px.

## تغيير الإعلانات

اللوحات بتقرأ الصور من `assets/ads/`، والقائمة في `src/assets.js` (ثابت `AD_IMAGES`).
عشان تغيّر إعلان: حط الصورة بنفس المقاس (1024×512) في `assets/ads/` وغيّر اسم الملف
في القائمة، أو ضيف سطر جديد. اللوحة الأخيرة (`ad-07-your-slot.jpg`) فاضية ومكتوب
عليها «إعلانك هنا».

أسماء المحلات والأسعار في الإعلانات وهمية للعرض فقط.
