import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyApiKey, unauthorizedResponse } from "@/lib/api-auth";

/**
 * ====================================================================
 * Webhook لوكيل الذكاء الاصطناعي (n8n) - البحث عن مريض ومواعيده
 * ====================================================================
 * Method: GET
 * Headers: X-API-Key: <مفتاح الربط من صفحة الإعدادات>
 * Query: ?phone=0555000000
 * ====================================================================
 */
export async function GET(req: NextRequest) {
  if (!verifyApiKey(req)) return unauthorizedResponse();

  const phone = req.nextUrl.searchParams.get("phone");
  if (!phone) {
    return Response.json({ success: false, error: "المعامل phone مطلوب" }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: patient } = await supabase
      .from("patients")
      .select("*")
      .eq("phone", phone)
      .maybeSingle();

    if (!patient) {
      return Response.json({ success: true, found: false, data: null });
    }

    const { data: appointments } = await supabase
      .from("appointments")
      .select("*, services(name, price)")
      .eq("patient_id", patient.id)
      .gte("appointment_date", new Date().toISOString().slice(0, 10))
      .order("appointment_date", { ascending: true });

    return Response.json({
      success: true,
      found: true,
      data: { ...patient, upcoming_appointments: appointments || [] },
    });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في البحث عن المريض" },
      { status: 500 }
    );
  }
}
