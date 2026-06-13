import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب المواعيد (مع فلاتر اختيارية: date, status, patient_id)
export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const date = req.nextUrl.searchParams.get("date");
    const status = req.nextUrl.searchParams.get("status");
    const patientId = req.nextUrl.searchParams.get("patient_id");

    let query = supabase
      .from("appointments")
      .select("*, patients(id, full_name, phone), services(id, name, price, duration_minutes)")
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (date) query = query.eq("appointment_date", date);
    if (status) query = query.eq("status", status);
    if (patientId) query = query.eq("patient_id", patientId);

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب المواعيد" },
      { status: 500 }
    );
  }
}

// POST: إضافة موعد جديد
export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    if (!body.patient_id || !body.appointment_date || !body.appointment_time) {
      return Response.json(
        { success: false, error: "المريض والتاريخ والوقت مطلوبون" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: body.patient_id,
        service_id: body.service_id || null,
        appointment_date: body.appointment_date,
        appointment_time: body.appointment_time,
        status: body.status || "pending",
        notes: body.notes || null,
        source: body.source || "manual",
      })
      .select("*, patients(id, full_name, phone), services(id, name, price, duration_minutes)")
      .single();

    if (error) throw error;
    return Response.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في إضافة الموعد" },
      { status: 500 }
    );
  }
}
