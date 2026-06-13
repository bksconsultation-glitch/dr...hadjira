import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// GET: جلب كل المرضى (مع إمكانية البحث عبر ?q=)
export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const q = req.nextUrl.searchParams.get("q");

    let query = supabase
      .from("patients")
      .select("*")
      .order("created_at", { ascending: false });

    if (q) {
      query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ success: true, data });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب المرضى" },
      { status: 500 }
    );
  }
}

// POST: إضافة مريض جديد
export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    if (!body.full_name || !body.phone) {
      return Response.json(
        { success: false, error: "الاسم الكامل ورقم الهاتف مطلوبان" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("patients")
      .insert({
        full_name: body.full_name,
        phone: body.phone,
        email: body.email || null,
        birth_date: body.birth_date || null,
        gender: body.gender || null,
        address: body.address || null,
        national_id: body.national_id || null,
        medical_notes: body.medical_notes || null,
        source: body.source || "manual",
      })
      .select()
      .single();

    if (error) throw error;

    return Response.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في إضافة المريض" },
      { status: 500 }
    );
  }
}
