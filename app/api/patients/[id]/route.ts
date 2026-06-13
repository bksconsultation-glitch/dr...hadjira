import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب مريض محدد مع زياراته ومواعيده
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: patient, error } = await supabase
      .from("patients")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    const { data: appointments } = await supabase
      .from("appointments")
      .select("*, services(name, price)")
      .eq("patient_id", id)
      .order("appointment_date", { ascending: false });

    const { data: visits } = await supabase
      .from("visits")
      .select("*")
      .eq("patient_id", id)
      .order("visit_date", { ascending: false });

    return Response.json({
      success: true,
      data: { ...patient, appointments: appointments || [], visits: visits || [] },
    });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "المريض غير موجود" },
      { status: 404 }
    );
  }
}

// PUT: تعديل بيانات مريض
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const { data, error } = await supabase
      .from("patients")
      .update({
        full_name: body.full_name,
        phone: body.phone,
        email: body.email || null,
        birth_date: body.birth_date || null,
        gender: body.gender || null,
        address: body.address || null,
        national_id: body.national_id || null,
        medical_notes: body.medical_notes || null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تعديل المريض" },
      { status: 500 }
    );
  }
}

// DELETE: حذف مريض
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("patients").delete().eq("id", id);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في حذف المريض" },
      { status: 500 }
    );
  }
}
