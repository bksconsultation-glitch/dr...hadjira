# نظام إدارة عيادة د. حاج هني - جراحة وبروكتولايزر

نظام شامل لإدارة عيادة طبية: ملفات المرضى، المواعيد والحجز، الخدمات والأسعار، وزيارات المرضى (المتابعة الطبية)، مع ربط كامل بوكيل ذكاء اصطناعي عبر n8n لتسجيل المرضى وحجز/تأكيد المواعيد تلقائيًا.

## المحتويات
- `app/` - صفحات الواجهة و API routes (Next.js App Router)
- `components/` - مكونات الواجهة (الشريط الجانبي، النوافذ المنبثقة، شارات الحالة)
- `lib/` - أدوات مشتركة (الاتصال بـ Supabase، أنواع البيانات، التحقق من المفتاح)
- `supabase/schema.sql` - مخطط قاعدة البيانات الكامل

---

## 1) إنشاء قاعدة البيانات على Supabase

1. أنشئ حسابًا ومشروعًا جديدًا على supabase.com
2. اذهب إلى **SQL Editor** وافتح ملف `supabase/schema.sql` من هذا المشروع، ثم نفّذه بالكامل (Run)
3. سيتم إنشاء جميع الجداول (المرضى، المواعيد، الخدمات، الزيارات، سجلات الوكيل الذكي، الإعدادات) مع بيانات تجريبية للخدمات

## 2) الحصول على مفاتيح Supabase

من **Project Settings > API**:
- **Project URL** → ضعه في `SUPABASE_URL`
- **service_role key** (سرّي - لا تشاركه) → ضعه في `SUPABASE_SERVICE_ROLE_KEY`

## 3) ضبط متغيرات البيئة

أنشئ ملف `.env.local` في جذر المشروع (انظر `.env.local.example`):

```
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
AGENT_API_KEY=مفتاح-سري-عشوائي-طويل
```

> **AGENT_API_KEY**: مفتاح من اختيارك، استخدمه في n8n لحماية نقاط الربط (Webhooks). يمكن توليد مفتاح قوي بأمر: `openssl rand -hex 32`

## 4) التشغيل محليًا

```bash
npm install
npm run dev
```

افتح `http://localhost:3000`

## 5) النشر (Deployment)

يمكن نشر المشروع على أي استضافة تدعم Next.js (مثل Vercel):

1. اربط المشروع بمستودع Git ثم استورده في Vercel
2. أضف متغيرات البيئة الثلاثة (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AGENT_API_KEY`) في إعدادات المشروع على Vercel
3. اضغط Deploy

---

## 6) الربط مع n8n (وكيل الذكاء الاصطناعي)

بعد النشر، ستحصل على رابط الموقع (مثل `https://clinic.example.com`). جميع نقاط الربط التالية متوفرة أيضًا بشكل تفاعلي وقابلة للنسخ في صفحة **الإعدادات والربط** داخل النظام.

كل طلب إلى `/api/agent/*` يجب أن يحتوي على الترويسة:
```
X-API-Key: <قيمة AGENT_API_KEY>
```

### أ) تسجيل مريض جديد
```
POST /api/agent/register-patient
Content-Type: application/json
X-API-Key: ...

{
  "full_name": "اسم المريض",
  "phone": "0555000000",
  "email": "",
  "birth_date": "1990-01-01",
  "gender": "male",
  "address": "",
  "medical_notes": ""
}
```
- إن كان رقم الهاتف موجودًا مسبقًا، يتم تحديث بيانات المريض الحالي بدل إنشاء سجل مكرر.

### ب) البحث عن مريض ومواعيده القادمة
```
GET /api/agent/find-patient?phone=0555000000
X-API-Key: ...
```

### ج) عرض الأوقات المتاحة في يوم معين
```
GET /api/agent/available-slots?date=2026-06-20
X-API-Key: ...
```
- يعرض الأوقات الشاغرة بفواصل 30 دقيقة بين 09:00 و17:00.

### د) حجز موعد جديد
```
POST /api/agent/book-appointment
Content-Type: application/json
X-API-Key: ...

{
  "phone": "0555000000",
  "full_name": "اسم المريض",
  "service_name": "علاج البروكتولايزر",
  "appointment_date": "2026-06-20",
  "appointment_time": "10:30",
  "notes": ""
}
```
- ينشئ ملف المريض تلقائيًا إن لم يكن موجودًا
- يمكن استخدام `service_id` بدل `service_name` إن كان معروفًا
- حالة الموعد الافتراضية: `pending` (في الانتظار)
- إن كان الوقت محجوزًا مسبقًا يُرجع خطأ 409

### هـ) تأكيد / تحديث حالة الموعد
```
POST /api/agent/confirm-appointment
Content-Type: application/json
X-API-Key: ...

{
  "phone": "0555000000",
  "appointment_date": "2026-06-20",
  "appointment_time": "10:30",
  "status": "confirmed"
}
```
- `status` يمكن أن تكون: `confirmed`, `cancelled`, `completed`, `no_show`, `pending`
- يمكن استخدام `appointment_id` مباشرة بدل (phone + date + time)

---

## مثال سيناريو n8n مقترح

1. **رسالة واتساب واردة** → استخراج رقم الهاتف والاسم
2. **استدعاء find-patient** → معرفة إن كان المريض مسجلًا مسبقًا
3. إن لم يكن مسجلًا: **استدعاء register-patient**
4. **استدعاء available-slots** لليوم المطلوب → عرض الأوقات المتاحة للمستخدم
5. عند اختيار المستخدم وقتًا: **استدعاء book-appointment**
6. عند تأكيد المستخدم (أو الطبيب) للموعد: **استدعاء confirm-appointment** بحالة confirmed

جميع العمليات تُسجَّل تلقائيًا في جدول `ai_agent_logs` لأغراض التتبع والتدقيق.

---

## ملاحظات أمنية

- جميع جداول قاعدة البيانات مفعّل عليها RLS بدون أي سياسات وصول عام، والوصول يتم فقط عبر service_role key من جهة الخادم (API routes)
- لا تكشف SUPABASE_SERVICE_ROLE_KEY أبدًا للواجهة الأمامية أو في الكود العام
- استخدم AGENT_API_KEY قويًا وعشوائيًا، وغيّره دوريًا إن لزم
