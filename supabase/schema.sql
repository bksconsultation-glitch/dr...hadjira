-- ============================================================
-- نظام إدارة العيادة - مخطط قاعدة البيانات (Supabase / Postgres)
-- ============================================================

-- تفعيل امتداد توليد UUID
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- جدول الخدمات الطبية (الخدمات المقدمة بالعيادة مع الأسعار)
-- ------------------------------------------------------------
create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  name text not null,                -- اسم الخدمة
  description text,                  -- وصف مختصر
  price numeric(10,2) not null default 0, -- السعر بالدينار الجزائري
  duration_minutes integer default 30,    -- المدة التقريبية بالدقائق
  is_active boolean default true,    -- مفعّلة / غير مفعّلة
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------
-- جدول المرضى (ملفات المرضى)
-- ------------------------------------------------------------
create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  birth_date date,
  gender text check (gender in ('male','female')),
  address text,
  national_id text,                  -- رقم بطاقة التعريف (اختياري)
  medical_notes text,                -- ملاحظات طبية عامة / حساسية...
  source text default 'manual',      -- مصدر التسجيل: manual / ai_agent / website
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_patients_phone on patients(phone);
create index if not exists idx_patients_name on patients(full_name);

-- ------------------------------------------------------------
-- جدول المواعيد (الحجوزات)
-- ------------------------------------------------------------
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  appointment_date date not null,
  appointment_time time not null,
  status text not null default 'pending'
    check (status in ('pending','confirmed','completed','cancelled','no_show')),
  notes text,
  source text default 'manual',      -- manual / ai_agent
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_appointments_date on appointments(appointment_date);
create index if not exists idx_appointments_patient on appointments(patient_id);
create index if not exists idx_appointments_status on appointments(status);

-- ------------------------------------------------------------
-- جدول زيارات المرضى (سجل المتابعة الطبية من قبل الطبيب)
-- ------------------------------------------------------------
create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  visit_date date not null default current_date,
  diagnosis text,                    -- التشخيص
  treatment text,                    -- العلاج / الإجراء المُنجز
  prescription text,                 -- الوصفة الطبية
  doctor_notes text,                 -- ملاحظات الطبيب
  follow_up_date date,               -- تاريخ موعد المتابعة المقترح
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_visits_patient on visits(patient_id);
create index if not exists idx_visits_date on visits(visit_date);

-- ------------------------------------------------------------
-- جدول سجل ربط وكيل الذكاء الاصطناعي (n8n) - لتتبع العمليات
-- ------------------------------------------------------------
create table if not exists ai_agent_logs (
  id uuid primary key default gen_random_uuid(),
  action_type text not null,         -- register_patient / book_appointment / confirm_appointment
  payload jsonb,                     -- البيانات المستلمة
  response jsonb,                    -- الاستجابة المرسلة
  status text default 'success',     -- success / error
  related_patient_id uuid references patients(id) on delete set null,
  related_appointment_id uuid references appointments(id) on delete set null,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- جدول إعدادات النظام (عام - مفتاح/قيمة) لإدارة الإعدادات من الموقع
-- ------------------------------------------------------------
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- إعدادات افتراضية
insert into settings (key, value) values
  ('clinic_info', '{"name": "عيادة الدكتورة حاج هني - جراحة وبروكتولايزر", "phone": "", "address": "البليدة، الجزائر", "working_hours": "السبت - الخميس: 09:00 - 17:00"}')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- مشغّل تحديث updated_at تلقائيًا
-- ------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_services_updated on services;
create trigger trg_services_updated before update on services
  for each row execute function set_updated_at();

drop trigger if exists trg_patients_updated on patients;
create trigger trg_patients_updated before update on patients
  for each row execute function set_updated_at();

drop trigger if exists trg_appointments_updated on appointments;
create trigger trg_appointments_updated before update on appointments
  for each row execute function set_updated_at();

drop trigger if exists trg_visits_updated on visits;
create trigger trg_visits_updated before update on visits
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- بيانات تجريبية للخدمات (يمكن تعديلها من النظام)
-- ------------------------------------------------------------
insert into services (name, description, price, duration_minutes) values
  ('استشارة عامة', 'كشف وفحص أولي مع الطبيب', 2000, 20),
  ('علاج البروكتولايزر', 'علاج البواسير والشروخ بالليزر', 25000, 45),
  ('جراحة تجميلية - استشارة', 'استشارة قبل العملية التجميلية', 3000, 30),
  ('متابعة ما بعد العملية', 'جلسة متابعة بعد التدخل الجراحي', 1500, 20)
on conflict do nothing;

-- ============================================================
-- ملاحظة بخصوص الأمان (RLS):
-- لتبسيط النظام في هذه المرحلة، يمكن تعطيل RLS أو فتحه للقراءة/الكتابة
-- عبر مفتاح service_role من جهة الخادم (API routes) فقط.
-- الواجهة الأمامية لا تتصل بقاعدة البيانات مباشرة - كل الطلبات تمر
-- عبر API routes في Next.js التي تستخدم service_role key بأمان من الخادم.
-- ============================================================
alter table services enable row level security;
alter table patients enable row level security;
alter table appointments enable row level security;
alter table visits enable row level security;
alter table ai_agent_logs enable row level security;
alter table settings enable row level security;

-- لا توجد سياسات للوصول العام - الوصول فقط عبر service_role (يتجاوز RLS تلقائيًا)
