import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب إعدادات العيادة
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("settings")
      .select("*")
      .eq("key", "clinic_info")
      .single();

    if (error) throw error;
    return Response.json({ success: true, data: data.value });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب الإعدادات" },
      { status: 500 }
    );
  }
}

// PUT: تحديث إعدادات العيادة
export async function PUT(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const { data, error } = await supabase
      .from("settings")
      .update({ value: body })
      .eq("key", "clinic_info")
      .select()
      .single();

    if (error) throw error;
    return Response.json({ success: true, data: data.value });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في تحديث الإعدادات" },
      { status: 500 }
    );
  }
}
