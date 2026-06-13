"use client";

import { useEffect, useState } from "react";
import { Users, CalendarCheck, Clock, Stethoscope, ArrowLeft } from "lucide-react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { Appointment, Visit } from "@/lib/types";

type DashboardData = {
  patients_count: number;
  today_appointments: Appointment[];
  today_appointments_count: number;
  pending_appointments_count: number;
  active_services_count: number;
  recent_visits: Visit[];
};

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString("ar-DZ", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="max-w-6xl mx-auto fade-up">
      <div className="mb-8">
        <h1 className="display text-3xl mb-1">مرحبًا بك 👋</h1>
        <p style={{ color: "var(--color-muted)" }}>{today}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={Users}
          label="إجمالي المرضى"
          value={loading ? "..." : data?.patients_count ?? 0}
          color="var(--color-ink)"
        />
        <StatCard
          icon={CalendarCheck}
          label="مواعيد اليوم"
          value={loading ? "..." : data?.today_appointments_count ?? 0}
          color="var(--color-gold)"
        />
        <StatCard
          icon={Clock}
          label="مواعيد في الانتظار"
          value={loading ? "..." : data?.pending_appointments_count ?? 0}
          color="var(--color-warning)"
        />
        <StatCard
          icon={Stethoscope}
          label="الخدمات المتاحة"
          value={loading ? "..." : data?.active_services_count ?? 0}
          color="var(--color-success)"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="display text-xl">مواعيد اليوم</h2>
            <Link
              href="/appointments"
              className="text-sm flex items-center gap-1"
              style={{ color: "var(--color-gold)" }}
            >
              عرض الكل <ArrowLeft size={16} />
            </Link>
          </div>

          {loading ? (
            <p style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
          ) : !data?.today_appointments.length ? (
            <p style={{ color: "var(--color-muted)" }}>لا توجد مواعيد لهذا اليوم</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.today_appointments.map((apt) => (
                <li
                  key={apt.id}
                  className="flex items-center justify-between p-3 rounded-xl"
                  style={{ background: "var(--color-parchment)" }}
                >
                  <div>
                    <p className="font-bold">{apt.patients?.full_name}</p>
                    <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                      {apt.appointment_time.slice(0, 5)} ·{" "}
                      {apt.services?.name || "بدون خدمة محددة"}
                    </p>
                  </div>
                  <StatusBadge status={apt.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="display text-xl">آخر زيارات المرضى</h2>
            <Link
              href="/visits"
              className="text-sm flex items-center gap-1"
              style={{ color: "var(--color-gold)" }}
            >
              عرض الكل <ArrowLeft size={16} />
            </Link>
          </div>

          {loading ? (
            <p style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
          ) : !data?.recent_visits.length ? (
            <p style={{ color: "var(--color-muted)" }}>لا توجد زيارات مسجلة بعد</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.recent_visits.map((v) => (
                <li
                  key={v.id}
                  className="p-3 rounded-xl"
                  style={{ background: "var(--color-parchment)" }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold">{v.patients?.full_name}</p>
                    <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                      {new Date(v.visit_date).toLocaleDateString("ar-DZ")}
                    </p>
                  </div>
                  {v.diagnosis && (
                    <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                      {v.diagnosis}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any;
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
        style={{ background: color, color: "#fff" }}
      >
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-extrabold">{value}</p>
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          {label}
        </p>
      </div>
    </div>
  );
}
