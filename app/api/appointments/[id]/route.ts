import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// PUT: تعديل موعد (تغيير الحالة، الوقت، الخدمة...)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const updateData: Record<string, any> = {};
    if (body.patient_id !== undefined) updateData.patient_id = body.patient_id;
    if (body.service_id !== undefined) updateData.service_id = body.service_id;
    if (body.appointment_date !== undefined) updateData.appointment_date = body.appointment_date;
    if (body.appointment_time !== undefined) updateData.appointment_time = body.appointment_time;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.notes !== undefined) updateData.notes = body.notes;

    const { data, error } = await supabase
      .from("appointments")
      .update(updateData)
      .eq("id", id)
      .select("*, patients(id, full_name, phone), services(id, name, price, duration_minutes)")
      .single();

    if (error) throw error;
    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تعديل الموعد" },
      { status: 500 }
    );
  }
}

// DELETE: حذف موعد
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("appointments").delete().eq("id", id);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في حذف الموعد" },
      { status: 500 }
    );
  }
}
