# mawlod edit worker

سيرفر تعديل صفحات المولود (Cloudflare Worker).
- `worker.src.mjs` + `edit.html` = المصدر.
- البناء: استبدل `__EDIT_HTML__` في `worker.src.mjs` بمحتوى `edit.html` كـ JSON string → الناتج `worker.mjs`.
- النشر: PUT إلى `https://api.cloudflare.com/client/v4/accounts/<account_id>/workers/scripts/mawlod-edit`
  مع `metadata=@meta.json` و `worker.mjs=@worker.mjs`.
- الأسرار: `GH_TOKEN` (توكن جيت هاب بصلاحية Contents على ريبو games) — بيتحط مرة واحدة عن طريق
  `PUT .../workers/scripts/mawlod-edit/secrets`.
- الـ KV namespace: `MAWLOD` (id في meta.json).

المسارات:
- `/e/<slug>?k=<key>` صفحة التعديل.
- `/api/<slug>/state?k=` حالة الصفحة، `/api/<slug>/save?k=` الحفظ (JSON).
- `/d/<slug>.json` بيانات الإضافات للصفحة العامة، `/m/<slug>/<file>` الصور والصوت.

المفتاح بيتحقق منه عبر SHA-256 مقابل `keyHash` اللي الفورم بيكتبه في `s/<slug>/data.json`.
