import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyApiKey, unauthorizedResponse } from "@/lib/api-auth";

/**
 * ====================================================================
 * Webhook لوكيل الذكاء الاصطناعي (n8n) - تأكيد / تحديث حالة موعد
 * ====================================================================
 * Method: POST
 * Headers: X-API-Key: <مفتاح الربط من صفحة الإعدادات>
 * Body (JSON):
 * {
 *   "appointment_id": "uuid",   // مطلوب (أو استخدم phone + appointment_date + appointment_time)
 *   "phone": "0555000000",      // اختياري - بديل عن appointment_id
 *   "appointment_date": "2026-06-20",  // مع phone لتحديد الموعد
 *   "appointment_time": "10:30",       // مع phone لتحديد الموعد
 *   "status": "confirmed"       // مطلوب: confirmed | cancelled | completed | no_show
 * }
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

  const validStatuses = ["confirmed", "cancelled", "completed", "no_show", "pending"];
  if (!body.status || !validStatuses.includes(body.status)) {
    return Response.json(
      { success: false, error: `الحقل status مطلوب ويجب أن يكون أحد: ${validStatuses.join(", ")}` },
      { status: 400 }
    );
  }

  try {
    let appointmentId = body.appointment_id;

    // البحث عن الموعد عبر رقم الهاتف والتاريخ والوقت إن لم يُحدد appointment_id
    if (!appointmentId) {
      if (!body.phone || !body.appointment_date || !body.appointment_time) {
        return Response.json(
          {
            success: false,
            error: "يجب تحديد appointment_id أو (phone + appointment_date + appointment_time)",
          },
          { status: 400 }
        );
      }

      const { data: patient } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", body.phone)
        .maybeSingle();

      if (!patient) {
        return Response.json({ success: false, error: "لم يتم العثور على المريض" }, { status: 404 });
      }

      const { data: appt } = await supabase
        .from("appointments")
        .select("id")
        .eq("patient_id", patient.id)
        .eq("appointment_date", body.appointment_date)
        .eq("appointment_time", body.appointment_time)
        .maybeSingle();

      if (!appt) {
        return Response.json({ success: false, error: "لم يتم العثور على الموعد" }, { status: 404 });
      }
      appointmentId = appt.id;
    }

    const { data, error } = await supabase
      .from("appointments")
      .update({ status: body.status })
      .eq("id", appointmentId)
      .select("*, patients(id, full_name, phone), services(id, name, price, duration_minutes)")
      .single();

    if (error) throw error;

    await supabase.from("ai_agent_logs").insert({
      action_type: "confirm_appointment",
      payload: body,
      response: data,
      status: "success",
      related_patient_id: data.patient_id,
      related_appointment_id: data.id,
    });

    const statusLabels: Record<string, string> = {
      confirmed: "تم تأكيد الموعد بنجاح",
      cancelled: "تم إلغاء الموعد",
      completed: "تم تحديد الموعد كمكتمل",
      no_show: "تم تحديد الموعد كغياب المريض",
      pending: "تم إعادة الموعد إلى حالة الانتظار",
    };

    return Response.json({
      success: true,
      message: statusLabels[body.status],
      data,
    });
  } catch (err: any) {
    await supabase.from("ai_agent_logs").insert({
      action_type: "confirm_appointment",
      payload: body,
      response: { error: err.message },
      status: "error",
    });

    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تحديث الموعد" },
      { status: 500 }
    );
  }
}
