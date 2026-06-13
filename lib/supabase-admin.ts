import { createClient } from "@supabase/supabase-js";

// عميل Supabase للاستخدام في الخادم فقط (API routes)
// يستخدم مفتاح service_role لتجاوز RLS بأمان من جهة الخادم
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "إعدادات Supabase غير مكتملة. الرجاء إضافة SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY في ملف .env.local"
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}
