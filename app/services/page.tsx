"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Stethoscope, Clock } from "lucide-react";
import Modal from "@/components/Modal";
import { Service } from "@/lib/types";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  duration_minutes: "30",
  is_active: true,
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/services");
    const json = await res.json();
    if (json.success) setServices(json.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(s: Service) {
    setEditing(s);
    setForm({
      name: s.name,
      description: s.description || "",
      price: String(s.price),
      duration_minutes: String(s.duration_minutes),
      is_active: s.is_active,
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const url = editing ? `/api/services/${editing.id}` : "/api/services";
    const method = editing ? "PUT" : "POST";
    const payload = {
      ...form,
      price: parseFloat(form.price) || 0,
      duration_minutes: parseInt(form.duration_minutes) || 30,
    };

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
    const res = await fetch(`/api/services/${deleteTarget.id}`, { method: "DELETE" });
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
          <h1 className="display text-3xl mb-1">الخدمات والأسعار</h1>
          <p style={{ color: "var(--color-muted)" }}>إدارة قائمة الخدمات المقدمة بالعيادة وأسعارها</p>
        </div>
        <button onClick={openAdd} className="btn-gold px-5 py-2.5 flex items-center gap-2 font-bold self-start sm:self-auto">
          <Plus size={18} /> إضافة خدمة
        </button>
      </div>

      {loading ? (
        <p className="p-8 text-center card" style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
      ) : services.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-lg font-bold mb-1">لا توجد خدمات مسجلة</p>
          <p style={{ color: "var(--color-muted)" }}>أضف الخدمات التي تقدمها العيادة وأسعارها</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services.map((s) => (
            <div key={s.id} className="card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--color-gold-light)" }}>
                    <Stethoscope size={20} style={{ color: "var(--color-gold)" }} />
                  </div>
                  <div>
                    <p className="font-bold">{s.name}</p>
                    {!s.is_active && <span className="text-xs" style={{ color: "var(--color-muted)" }}>غير مفعّلة</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(s)} className="btn-ghost p-2"><Edit2 size={16} /></button>
                  <button onClick={() => setDeleteTarget(s)} className="btn-ghost p-2" style={{ color: "var(--color-danger)" }}><Trash2 size={16} /></button>
                </div>
              </div>
              {s.description && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{s.description}</p>}
              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: "var(--color-line)" }}>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-muted)" }}>
                  <Clock size={14} /> {s.duration_minutes} دقيقة
                </span>
                <span className="font-extrabold text-lg" style={{ color: "var(--color-gold)" }}>
                  {s.price.toLocaleString("ar-DZ")} دج
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "تعديل الخدمة" : "إضافة خدمة جديدة"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="p-3 rounded-lg text-sm" style={{ background: "#F3DAD6", color: "var(--color-danger)" }}>{error}</p>
          )}
          <Field label="اسم الخدمة *">
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="الوصف">
            <textarea className="input-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="السعر (دج) *">
              <input required type="number" min="0" step="0.01" className="input-field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </Field>
            <Field label="المدة (بالدقائق)">
              <input type="number" min="5" step="5" className="input-field" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            خدمة مفعّلة (تظهر للحجز)
          </label>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost px-5 py-2.5">إلغاء</button>
            <button type="submit" disabled={saving} className="btn-gold px-5 py-2.5 font-bold disabled:opacity-60">
              {saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "إضافة الخدمة"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="تأكيد الحذف" maxWidth="max-w-sm">
        <p className="mb-5">هل أنت متأكد من حذف خدمة <span className="font-bold">{deleteTarget?.name}</span>؟</p>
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
