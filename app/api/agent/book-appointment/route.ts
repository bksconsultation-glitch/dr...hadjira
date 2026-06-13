import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyApiKey, unauthorizedResponse } from "@/lib/api-auth";

/**
 * ====================================================================
 * Webhook لوكيل الذكاء الاصطناعي (n8n) - حجز موعد جديد
 * ====================================================================
 * Method: POST
 * Headers: X-API-Key: <مفتاح الربط من صفحة الإعدادات>
 * Body (JSON):
 * {
 *   "phone": "0555000000",            // مطلوب - لتحديد المريض
 *   "full_name": "اسم المريض",        // اختياري - إن لم يوجد المريض سيتم إنشاؤه
 *   "service_id": "uuid",             // اختياري - معرف الخدمة
 *   "service_name": "اسم الخدمة",     // اختياري - بديل عن service_id (بحث بالاسم)
 *   "appointment_date": "2026-06-20", // مطلوب - YYYY-MM-DD
 *   "appointment_time": "10:30",      // مطلوب - HH:MM
 *   "notes": "..."                    // اختياري
 * }
 *
 * الحالة الافتراضية للموعد: "pending" (في الانتظار) - يحتاج لتأكيد لاحق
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

  if (!body.phone || !body.appointment_date || !body.appointment_time) {
    return Response.json(
      { success: false, error: "الحقول phone و appointment_date و appointment_time مطلوبة" },
      { status: 400 }
    );
  }

  try {
    // 1) إيجاد أو إنشاء المريض
    let patient;
    const { data: existingPatient } = await supabase
      .from("patients")
      .select("*")
      .eq("phone", body.phone)
      .maybeSingle();

    if (existingPatient) {
      patient = existingPatient;
    } else {
      const { data: newPatient, error: patientErr } = await supabase
        .from("patients")
        .insert({
          full_name: body.full_name || "مريض جديد",
          phone: body.phone,
          source: "ai_agent",
        })
        .select()
        .single();
      if (patientErr) throw patientErr;
      patient = newPatient;
    }

    // 2) تحديد الخدمة (إن وُجدت)
    let serviceId = body.service_id || null;
    if (!serviceId && body.service_name) {
      const { data: service } = await supabase
        .from("services")
        .select("id")
        .ilike("name", `%${body.service_name}%`)
        .maybeSingle();
      if (service) serviceId = service.id;
    }

    // 3) التحقق من توفر الوقت (عدم تكرار نفس الموعد)
    const { data: conflict } = await supabase
      .from("appointments")
      .select("id")
      .eq("appointment_date", body.appointment_date)
      .eq("appointment_time", body.appointment_time)
      .in("status", ["pending", "confirmed"])
      .maybeSingle();

    if (conflict) {
      return Response.json(
        {
          success: false,
          error: "هذا الموعد محجوز مسبقًا، يرجى اختيار وقت آخر",
        },
        { status: 409 }
      );
    }

    // 4) إنشاء الموعد
    const { data: appointment, error: apptErr } = await supabase
      .from("appointments")
      .insert({
        patient_id: patient.id,
        service_id: serviceId,
        appointment_date: body.appointment_date,
        appointment_time: body.appointment_time,
        status: "pending",
        notes: body.notes || null,
        source: "ai_agent",
      })
      .select("*, patients(id, full_name, phone), services(id, name, price, duration_minutes)")
      .single();

    if (apptErr) throw apptErr;

    await supabase.from("ai_agent_logs").insert({
      action_type: "book_appointment",
      payload: body,
      response: appointment,
      status: "success",
      related_patient_id: patient.id,
      related_appointment_id: appointment.id,
    });

    return Response.json({
      success: true,
      message: "تم حجز الموعد بنجاح وهو الآن في انتظار التأكيد",
      data: appointment,
    });
  } catch (err: any) {
    await supabase.from("ai_agent_logs").insert({
      action_type: "book_appointment",
      payload: body,
      response: { error: err.message },
      status: "error",
    });

    return Response.json(
      { success: false, error: err.message || "حدث خطأ في حجز الموعد" },
      { status: 500 }
    );
  }
}
