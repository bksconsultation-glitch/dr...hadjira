import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyApiKey, unauthorizedResponse } from "@/lib/api-auth";

/**
 * ====================================================================
 * Webhook لوكيل الذكاء الاصطناعي (n8n) - تسجيل ملف مريض جديد
 * ====================================================================
 * Method: POST
 * Headers: X-API-Key: <مفتاح الربط من صفحة الإعدادات>
 * Body (JSON):
 * {
 *   "full_name": "اسم المريض",       // مطلوب
 *   "phone": "0555000000",            // مطلوب
 *   "email": "...",                   // اختياري
 *   "birth_date": "1990-01-01",       // اختياري
 *   "gender": "male" | "female",      // اختياري
 *   "address": "...",                 // اختياري
 *   "medical_notes": "..."            // اختياري
 * }
 *
 * إذا كان رقم الهاتف موجودًا مسبقًا، سيتم تحديث بيانات المريض الحالي
 * بدلاً من إنشاء سجل مكرر، وإرجاع بياناته.
 * ====================================================================
 */
export async function POST(req: NextRequest) {
  if (!verifyApiKey(req)) return unauthorizedResponse();

  const supabase = getSupabaseAdmin();
  let body: any;

  try {
    body = await req.json();
  } catch {
    return Response.json({ success: false, error: "صيغة JSON غير صحيحة" }, { status: 400 });
  }

  if (!body.full_name || !body.phone) {
    return Response.json(
      { success: false, error: "الحقول full_name و phone مطلوبة" },
      { status: 400 }
    );
  }

  try {
    // التحقق من وجود مريض بنفس رقم الهاتف
    const { data: existing } = await supabase
      .from("patients")
      .select("*")
      .eq("phone", body.phone)
      .maybeSingle();

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from("patients")
        .update({
          full_name: body.full_name,
          email: body.email || existing.email,
          birth_date: body.birth_date || existing.birth_date,
          gender: body.gender || existing.gender,
          address: body.address || existing.address,
          medical_notes: body.medical_notes || existing.medical_notes,
        })
        .eq("id", existing.id)
        .select()
        .single();
      if (error) throw error;
      result = { ...data, is_new: false };
    } else {
      const { data, error } = await supabase
        .from("patients")
        .insert({
          full_name: body.full_name,
          phone: body.phone,
          email: body.email || null,
          birth_date: body.birth_date || null,
          gender: body.gender || null,
          address: body.address || null,
          medical_notes: body.medical_notes || null,
          source: "ai_agent",
        })
        .select()
        .single();
      if (error) throw error;
      result = { ...data, is_new: true };
    }

    // تسجيل العملية في سجل وكيل الذكاء الاصطناعي
    await supabase.from("ai_agent_logs").insert({
      action_type: "register_patient",
      payload: body,
      response: result,
      status: "success",
      related_patient_id: result.id,
    });

    return Response.json({
      success: true,
      message: result.is_new
        ? "تم تسجيل ملف المريض بنجاح"
        : "المريض موجود مسبقًا، تم تحديث بياناته",
      data: result,
    });
  } catch (err: any) {
    await supabase.from("ai_agent_logs").insert({
      action_type: "register_patient",
      payload: body,
      response: { error: err.message },
      status: "error",
    });

    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تسجيل المريض" },
      { status: 500 }
    );
  }
}
