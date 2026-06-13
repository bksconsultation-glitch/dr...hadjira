import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyApiKey, unauthorizedResponse } from "@/lib/api-auth";

/**
 * ====================================================================
 * Webhook لوكيل الذكاء الاصطناعي (n8n) - عرض الأوقات المتاحة في يوم معين
 * ====================================================================
 * Method: GET
 * Headers: X-API-Key: <مفتاح الربط من صفحة الإعدادات>
 * Query: ?date=2026-06-20
 *
 * يعتمد على ساعات عمل افتراضية: 09:00 - 17:00 بفواصل 30 دقيقة
 * (يمكن تعديل هذا المنطق لاحقًا من خلال جدول الإعدادات)
 * ====================================================================
 */
const WORKING_HOURS_START = 9; // 09:00
const WORKING_HOURS_END = 17; // 17:00
const SLOT_MINUTES = 30;

export async function GET(req: NextRequest) {
  if (!verifyApiKey(req)) return unauthorizedResponse();

  const date = req.nextUrl.searchParams.get("date");
  if (!date) {
    return Response.json({ success: false, error: "المعامل date مطلوب (YYYY-MM-DD)" }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: booked, error } = await supabase
      .from("appointments")
      .select("appointment_time")
      .eq("appointment_date", date)
      .in("status", ["pending", "confirmed"]);

    if (error) throw error;

    const bookedTimes = new Set((booked || []).map((b) => b.appointment_time.slice(0, 5)));

    const allSlots: string[] = [];
    for (let h = WORKING_HOURS_START; h < WORKING_HOURS_END; h++) {
      for (let m = 0; m < 60; m += SLOT_MINUTES) {
        const time = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        allSlots.push(time);
      }
    }

    const availableSlots = allSlots.filter((slot) => !bookedTimes.has(slot));

    return Response.json({
      success: true,
      date,
      available_slots: availableSlots,
      booked_slots: Array.from(bookedTimes),
    });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب الأوقات المتاحة" },
      { status: 500 }
    );
  }
}
