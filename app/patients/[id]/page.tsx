"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Phone, Mail, MapPin, Calendar, FileText } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { Patient } from "@/lib/types";

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/patients/${params.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setPatient(json.data);
        else setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return <p className="p-8" style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>;
  }

  if (notFound || !patient) {
    return (
      <div className="max-w-3xl mx-auto fade-up">
        <p className="text-lg font-bold mb-4">المريض غير موجود</p>
        <Link href="/patients" className="btn-ghost px-4 py-2 inline-flex items-center gap-2">
          <ArrowRight size={16} /> رجوع لقائمة المرضى
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto fade-up">
      <Link href="/patients" className="inline-flex items-center gap-2 mb-4 text-sm" style={{ color: "var(--color-gold)" }}>
        <ArrowRight size={16} /> رجوع لقائمة المرضى
      </Link>

      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="display text-2xl mb-1">{patient.full_name}</h1>
            <div className="flex flex-wrap gap-4 text-sm" style={{ color: "var(--color-muted)" }}>
              <span className="flex items-center gap-1.5"><Phone size={14} /> {patient.phone}</span>
              {patient.email && <span className="flex items-center gap-1.5"><Mail size={14} /> {patient.email}</span>}
              {patient.address && <span className="flex items-center gap-1.5"><MapPin size={14} /> {patient.address}</span>}
            </div>
          </div>
          {patient.source === "ai_agent" && <span className="badge badge-confirmed">سُجِّل عبر الوكيل الذكي</span>}
        </div>

        {patient.medical_notes && (
          <div className="mt-4 p-3 rounded-xl text-sm" style={{ background: "var(--color-parchment)" }}>
            <p className="font-bold mb-1">ملاحظات طبية</p>
            <p>{patient.medical_notes}</p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-sm">
          {patient.birth_date && (
            <div>
              <p style={{ color: "var(--color-muted)" }}>تاريخ الميلاد</p>
              <p className="font-bold">{new Date(patient.birth_date).toLocaleDateString("ar-DZ")}</p>
            </div>
          )}
          {patient.gender && (
            <div>
              <p style={{ color: "var(--color-muted)" }}>الجنس</p>
              <p className="font-bold">{patient.gender === "male" ? "ذكر" : "أنثى"}</p>
            </div>
          )}
          {patient.national_id && (
            <div>
              <p style={{ color: "var(--color-muted)" }}>رقم التعريف</p>
              <p className="font-bold">{patient.national_id}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* المواعيد */}
        <section className="card p-6">
          <h2 className="display text-xl mb-4 flex items-center gap-2"><Calendar size={20} /> المواعيد</h2>
          {!patient.appointments?.length ? (
            <p style={{ color: "var(--color-muted)" }}>لا توجد مواعيد مسجلة</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {patient.appointments.map((a) => (
                <li key={a.id} className="p-3 rounded-xl flex items-center justify-between" style={{ background: "var(--color-parchment)" }}>
                  <div>
                    <p className="font-bold">
                      {new Date(a.appointment_date).toLocaleDateString("ar-DZ")} - {a.appointment_time.slice(0, 5)}
                    </p>
                    <p className="text-sm" style={{ color: "var(--color-muted)" }}>{a.services?.name || "بدون خدمة"}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* الزيارات */}
        <section className="card p-6">
          <h2 className="display text-xl mb-4 flex items-center gap-2"><FileText size={20} /> سجل الزيارات</h2>
          {!patient.visits?.length ? (
            <p style={{ color: "var(--color-muted)" }}>لا توجد زيارات مسجلة</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {patient.visits.map((v) => (
                <li key={v.id} className="p-3 rounded-xl" style={{ background: "var(--color-parchment)" }}>
                  <p className="font-bold mb-1">{new Date(v.visit_date).toLocaleDateString("ar-DZ")}</p>
                  {v.diagnosis && <p className="text-sm"><span className="font-bold">التشخيص:</span> {v.diagnosis}</p>}
                  {v.treatment && <p className="text-sm"><span className="font-bold">العلاج:</span> {v.treatment}</p>}
                  {v.follow_up_date && (
                    <p className="text-sm" style={{ color: "var(--color-gold)" }}>
                      موعد المتابعة: {new Date(v.follow_up_date).toLocaleDateString("ar-DZ")}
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
