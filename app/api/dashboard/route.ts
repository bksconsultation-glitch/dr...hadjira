import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);

    const [patientsCount, todayAppointments, pendingAppointments, servicesCount, recentVisits] =
      await Promise.all([
        supabase.from("patients").select("*", { count: "exact", head: true }),
        supabase
          .from("appointments")
          .select("*, patients(full_name, phone), services(name, price)")
          .eq("appointment_date", today)
          .order("appointment_time", { ascending: true }),
        supabase
          .from("appointments")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase.from("services").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase
          .from("visits")
          .select("*, patients(full_name)")
          .order("visit_date", { ascending: false })
          .limit(5),
      ]);

    return Response.json({
      success: true,
      data: {
        patients_count: patientsCount.count || 0,
        today_appointments: todayAppointments.data || [],
        today_appointments_count: todayAppointments.data?.length || 0,
        pending_appointments_count: pendingAppointments.count || 0,
        active_services_count: servicesCount.count || 0,
        recent_visits: recentVisits.data || [],
      },
    });
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || "حدث خطأ في جلب بيانات الرئيسية" },
      { status: 500 }
    );
  }
}
