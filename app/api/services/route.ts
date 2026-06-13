import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب كل الخدمات
export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const onlyActive = req.nextUrl.searchParams.get("active") === "true";

    let query = supabase.from("services").select("*").order("created_at", { ascending: true });
    if (onlyActive) query = query.eq("is_active", true);

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب الخدمات" },
      { status: 500 }
    );
  }
}

// POST: إضافة خدمة جديدة
export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    if (!body.name || body.price === undefined) {
      return Response.json(
        { success: false, error: "اسم الخدمة والسعر مطلوبان" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("services")
      .insert({
        name: body.name,
        description: body.description || null,
        price: body.price,
        duration_minutes: body.duration_minutes || 30,
        is_active: body.is_active !== undefined ? body.is_active : true,
      })
      .select()
      .single();

    if (error) throw error;
    return Response.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في إضافة الخدمة" },
      { status: 500 }
    );
  }
}
