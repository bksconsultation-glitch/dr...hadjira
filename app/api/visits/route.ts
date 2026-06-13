import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب الزيارات (مع فلتر اختياري patient_id)
export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const patientId = req.nextUrl.searchParams.get("patient_id");

    let query = supabase
      .from("visits")
      .select("*, patients(id, full_name, phone)")
      .order("visit_date", { ascending: false });

    if (patientId) query = query.eq("patient_id", patientId);

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب الزيارات" },
      { status: 500 }
    );
  }
}

// POST: تسجيل زيارة جديدة (متابعة الطبيب)
export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    if (!body.patient_id) {
      return Response.json(
        { success: false, error: "المريض مطلوب" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("visits")
      .insert({
        patient_id: body.patient_id,
        appointment_id: body.appointment_id || null,
        visit_date: body.visit_date || new Date().toISOString().slice(0, 10),
        diagnosis: body.diagnosis || null,
        treatment: body.treatment || null,
        prescription: body.prescription || null,
        doctor_notes: body.doctor_notes || null,
        follow_up_date: body.follow_up_date || null,
      })
      .select("*, patients(id, full_name, phone)")
      .single();

    if (error) throw error;

    // إذا كانت الزيارة مرتبطة بموعد، نحدّث حالته إلى "مكتمل"
    if (body.appointment_id) {
      await supabase
        .from("appointments")
        .update({ status: "completed" })
        .eq("id", body.appointment_id);
    }

    return Response.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تسجيل الزيارة" },
      { status: 500 }
    );
  }
}
