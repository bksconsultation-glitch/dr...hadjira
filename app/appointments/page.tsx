"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import { Appointment, Patient, Service, AppointmentStatus, STATUS_LABELS } from "@/lib/types";

const emptyForm = {
  patient_id: "",
  service_id: "",
  appointment_date: "",
  appointment_time: "",
  status: "pending" as AppointmentStatus,
  notes: "",
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterDate) params.set("date", filterDate);
    if (filterStatus) params.set("status", filterStatus);
    const res = await fetch(`/api/appointments?${params}`);
    const json = await res.json();
    if (json.success) setAppointments(json.data);
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/patients").then((r) => r.json()).then((j) => j.success && setPatients(j.data));
    fetch("/api/services").then((r) => r.json()).then((j) => j.success && setServices(j.data));
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDate, filterStatus]);

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm, appointment_date: filterDate });
    setError("");
    setModalOpen(true);
  }

  function openEdit(a: Appointment) {
    setEditing(a);
    setForm({
      patient_id: a.patient_id,
      service_id: a.service_id || "",
      appointment_date: a.appointment_date,
      appointment_time: a.appointment_time.slice(0, 5),
      status: a.status,
      notes: a.notes || "",
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const url = editing ? `/api/appointments/${editing.id}` : "/api/appointments";
    const method = editing ? "PUT" : "POST";
    const payload = { ...form, service_id: form.service_id || null };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();

    if (!json.success) {
      setError(json.error || "حدث خطأ");
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setSaving(false);
    load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/appointments/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.success) {
      setDeleteTarget(null);
      load();
    }
  }

  async function quickStatus(a: Appointment, status: AppointmentStatus) {
    await fetch(`/api/appointments/${a.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  function shiftDate(days: number) {
    const d = new Date(filterDate);
    d.setDate(d.getDate() + days);
    setFilterDate(d.toISOString().slice(0, 10));
  }

  return (
    <div className="max-w-6xl mx-auto fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="display text-3xl mb-1">المواعيد والحجز</h1>
          <p style={{ color: "var(--color-muted)" }}>إدارة مواعيد المرضى مع الطبيب</p>
        </div>
        <button onClick={openAdd} className="btn-gold px-5 py-2.5 flex items-center gap-2 font-bold self-start sm:self-auto">
          <Plus size={18} /> حجز موعد جديد
        </button>
      </div>

      {/* أدوات التصفية */}
      <div className="card p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftDate(-1)} className="btn-ghost p-2"><ChevronRight size={18} /></button>
          <div className="flex items-center gap-2 input-field w-auto px-3">
            <Calendar size={16} style={{ color: "var(--color-muted)" }} />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="border-0 bg-transparent focus:outline-none"
            />
          </div>
          <button onClick={() => shiftDate(1)} className="btn-ghost p-2"><ChevronLeft size={18} /></button>
        </div>
        <button onClick={() => setFilterDate(new Date().toISOString().slice(0, 10))} className="btn-ghost px-4 py-2 text-sm">
          اليوم
        </button>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-auto">
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-8 text-center" style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
        ) : appointments.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-bold mb-1">لا توجد مواعيد في هذا اليوم</p>
            <p style={{ color: "var(--color-muted)" }}>اضغط على "حجز موعد جديد" للبدء</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "var(--color-parchment)" }}>
                  <th className="text-right px-5 py-3 font-bold">الوقت</th>
                  <th className="text-right px-5 py-3 font-bold">المريض</th>
                  <th className="text-right px-5 py-3 font-bold hidden md:table-cell">الخدمة</th>
                  <th className="text-right px-5 py-3 font-bold">الحالة</th>
                  <th className="text-right px-5 py-3 font-bold hidden md:table-cell">المصدر</th>
                  <th className="text-right px-5 py-3 font-bold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id} className="border-t" style={{ borderColor: "var(--color-line)" }}>
                    <td className="px-5 py-3 font-bold">{a.appointment_time.slice(0, 5)}</td>
                    <td className="px-5 py-3">
                      <p className="font-bold">{a.patients?.full_name}</p>
                      <p className="text-xs" style={{ color: "var(--color-muted)" }}>{a.patients?.phone}</p>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">{a.services?.name || "-"}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-col gap-1.5">
                        <StatusBadge status={a.status} />
                        {a.status === "pending" && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => quickStatus(a, "confirmed")}
                              className="text-xs px-2 py-0.5 rounded-full font-bold"
                              style={{ background: "var(--color-success)", color: "#fff" }}
                            >
                              تأكيد
                            </button>
                            <button
                              onClick={() => quickStatus(a, "cancelled")}
                              className="text-xs px-2 py-0.5 rounded-full font-bold"
                              style={{ background: "var(--color-danger)", color: "#fff" }}
                            >
                              إلغاء
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      {a.source === "ai_agent" ? <span className="badge badge-confirmed">وكيل ذكي</span> : <span style={{ color: "var(--color-muted)" }}>يدوي</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(a)} className="btn-ghost p-2" aria-label="تعديل"><Edit2 size={16} /></button>
                        <button onClick={() => setDeleteTarget(a)} className="btn-ghost p-2" style={{ color: "var(--color-danger)" }} aria-label="حذف"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نموذج الإضافة / التعديل */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "تعديل الموعد" : "حجز موعد جديد"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="p-3 rounded-lg text-sm" style={{ background: "#F3DAD6", color: "var(--color-danger)" }}>{error}</p>
          )}
          <Field label="المريض *">
            <select required className="input-field" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
              <option value="">اختر المريض</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name} - {p.phone}</option>
              ))}
            </select>
          </Field>
          <Field label="الخدمة">
            <select className="input-field" value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })}>
              <option value="">بدون خدمة محددة</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} - {s.price} دج</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="التاريخ *">
              <input required type="date" className="input-field" value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
            </Field>
            <Field label="الوقت *">
              <input required type="time" className="input-field" value={form.appointment_time} onChange={(e) => setForm({ ...form, appointment_time: e.target.value })} />
            </Field>
          </div>
          <Field label="الحالة">
            <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AppointmentStatus })}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="ملاحظات">
            <textarea className="input-field" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost px-5 py-2.5">إلغاء</button>
            <button type="submit" disabled={saving} className="btn-gold px-5 py-2.5 font-bold disabled:opacity-60">
              {saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "حجز الموعد"}
            </button>
          </div>
        </form>
      </Modal>

      {/* تأكيد الحذف */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="تأكيد الحذف" maxWidth="max-w-sm">
        <p className="mb-5">هل أنت متأكد من حذف هذا الموعد؟ لا يمكن التراجع عن هذا الإجراء.</p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteTarget(null)} className="btn-ghost px-5 py-2.5">إلغاء</button>
          <button onClick={handleDelete} className="px-5 py-2.5 rounded-lg font-bold text-white" style={{ background: "var(--color-danger)" }}>حذف نهائي</button>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-bold">{label}</span>
      {children}
    </label>
  );
}
