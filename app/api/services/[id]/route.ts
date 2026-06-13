import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// PUT: تعديل خدمة
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const { data, error } = await supabase
      .from("services")
      .update({
        name: body.name,
        description: body.description || null,
        price: body.price,
        duration_minutes: body.duration_minutes,
        is_active: body.is_active,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تعديل الخدمة" },
      { status: 500 }
    );
  }
}

// DELETE: حذف خدمة
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في حذف الخدمة" },
      { status: 500 }
    );
  }
}
