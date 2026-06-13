"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, FileText } from "lucide-react";
import Modal from "@/components/Modal";
import { Visit, Patient } from "@/lib/types";

const emptyForm = {
  patient_id: "",
  visit_date: new Date().toISOString().slice(0, 10),
  diagnosis: "",
  treatment: "",
  prescription: "",
  doctor_notes: "",
  follow_up_date: "",
};

export default function VisitsPage() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Visit | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Visit | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/visits");
    const json = await res.json();
    if (json.success) setVisits(json.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    fetch("/api/patients").then((r) => r.json()).then((j) => j.success && setPatients(j.data));
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(v: Visit) {
    setEditing(v);
    setForm({
      patient_id: v.patient_id,
      visit_date: v.visit_date,
      diagnosis: v.diagnosis || "",
      treatment: v.treatment || "",
      prescription: v.prescription || "",
      doctor_notes: v.doctor_notes || "",
      follow_up_date: v.follow_up_date || "",
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const url = editing ? `/api/visits/${editing.id}` : "/api/visits";
    const method = editing ? "PUT" : "POST";
    const payload = { ...form, follow_up_date: form.follow_up_date || null };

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
    const res = await fetch(`/api/visits/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.success) {
      setDeleteTarget(null);
      load();
    }
  }

  return (
    <div className="max-w-5xl mx-auto fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="display text-3xl mb-1">زيارات المرضى</h1>
          <p style={{ color: "var(--color-muted)" }}>متابعة الطبيب وتسجيل التشخيص والعلاج</p>
        </div>
        <button onClick={openAdd} className="btn-gold px-5 py-2.5 flex items-center gap-2 font-bold self-start sm:self-auto">
          <Plus size={18} /> تسجيل زيارة
        </button>
      </div>

      {loading ? (
        <p className="p-8 text-center card" style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
      ) : visits.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-lg font-bold mb-1">لا توجد زيارات مسجلة</p>
          <p style={{ color: "var(--color-muted)" }}>سجّل أول زيارة لمتابعة حالة المريض</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visits.map((v) => (
            <div key={v.id} className="card p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--color-gold-light)" }}>
                    <FileText size={18} style={{ color: "var(--color-gold)" }} />
                  </div>
                  <div>
                    <p className="font-bold">{v.patients?.full_name}</p>
                    <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                      {new Date(v.visit_date).toLocaleDateString("ar-DZ")} · {v.patients?.phone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(v)} className="btn-ghost p-2"><Edit2 size={16} /></button>
                  <button onClick={() => setDeleteTarget(v)} className="btn-ghost p-2" style={{ color: "var(--color-danger)" }}><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {v.diagnosis && <InfoBlock label="التشخيص" value={v.diagnosis} />}
                {v.treatment && <InfoBlock label="العلاج / الإجراء" value={v.treatment} />}
                {v.prescription && <InfoBlock label="الوصفة الطبية" value={v.prescription} />}
                {v.doctor_notes && <InfoBlock label="ملاحظات الطبيب" value={v.doctor_notes} />}
              </div>
              {v.follow_up_date && (
                <p className="mt-3 text-sm font-bold" style={{ color: "var(--color-gold)" }}>
                  📅 موعد المتابعة المقترح: {new Date(v.follow_up_date).toLocaleDateString("ar-DZ")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* نموذج الإضافة / التعديل */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "تعديل الزيارة" : "تسجيل زيارة جديدة"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="p-3 rounded-lg text-sm" style={{ background: "#F3DAD6", color: "var(--color-danger)" }}>{error}</p>
          )}
          <Field label="المريض *">
            <select required disabled={!!editing} className="input-field" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
              <option value="">اختر المريض</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name} - {p.phone}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="تاريخ الزيارة *">
              <input required type="date" className="input-field" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} />
            </Field>
            <Field label="موعد المتابعة">
              <input type="date" className="input-field" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} />
            </Field>
          </div>
          <Field label="التشخيص">
            <textarea className="input-field" rows={2} value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
          </Field>
          <Field label="العلاج / الإجراء">
            <textarea className="input-field" rows={2} value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} />
          </Field>
          <Field label="الوصفة الطبية">
            <textarea className="input-field" rows={2} value={form.prescription} onChange={(e) => setForm({ ...form, prescription: e.target.value })} />
          </Field>
          <Field label="ملاحظات الطبيب">
            <textarea className="input-field" rows={2} value={form.doctor_notes} onChange={(e) => setForm({ ...form, doctor_notes: e.target.value })} />
          </Field>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost px-5 py-2.5">إلغاء</button>
            <button type="submit" disabled={saving} className="btn-gold px-5 py-2.5 font-bold disabled:opacity-60">
              {saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "تسجيل الزيارة"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="تأكيد الحذف" maxWidth="max-w-sm">
        <p className="mb-5">هل أنت متأكد من حذف هذه الزيارة؟ لا يمكن التراجع عن هذا الإجراء.</p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteTarget(null)} className="btn-ghost px-5 py-2.5">إلغاء</button>
          <button onClick={handleDelete} className="px-5 py-2.5 rounded-lg font-bold text-white" style={{ background: "var(--color-danger)" }}>حذف نهائي</button>
        </div>
      </Modal>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl" style={{ background: "var(--color-parchment)" }}>
      <p className="font-bold mb-0.5">{label}</p>
      <p style={{ color: "var(--color-text)" }}>{value}</p>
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
