import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// PUT: تعديل زيارة
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const { data, error } = await supabase
      .from("visits")
      .update({
        visit_date: body.visit_date,
        diagnosis: body.diagnosis || null,
        treatment: body.treatment || null,
        prescription: body.prescription || null,
        doctor_notes: body.doctor_notes || null,
        follow_up_date: body.follow_up_date || null,
      })
      .eq("id", id)
      .select("*, patients(id, full_name, phone)")
      .single();

    if (error) throw error;
    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تعديل الزيارة" },
      { status: 500 }
    );
  }
}

// DELETE: حذف زيارة
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("visits").delete().eq("id", id);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في حذف الزيارة" },
      { status: 500 }
    );
  }
}
