"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, Eye, Phone } from "lucide-react";
import Link from "next/link";
import Modal from "@/components/Modal";
import { Patient } from "@/lib/types";

const emptyForm = {
  full_name: "",
  phone: "",
  email: "",
  birth_date: "",
  gender: "",
  address: "",
  national_id: "",
  medical_notes: "",
};

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [error, setError] = useState("");

  async function load(q = "") {
    setLoading(true);
    const res = await fetch(`/api/patients${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    const json = await res.json();
    if (json.success) setPatients(json.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(p: Patient) {
    setEditing(p);
    setForm({
      full_name: p.full_name,
      phone: p.phone,
      email: p.email || "",
      birth_date: p.birth_date || "",
      gender: p.gender || "",
      address: p.address || "",
      national_id: p.national_id || "",
      medical_notes: p.medical_notes || "",
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const url = editing ? `/api/patients/${editing.id}` : "/api/patients";
    const method = editing ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();

    if (!json.success) {
      setError(json.error || "حدث خطأ");
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setSaving(false);
    load(search);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/patients/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.success) {
      setDeleteTarget(null);
      load(search);
    }
  }

  return (
    <div className="max-w-6xl mx-auto fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="display text-3xl mb-1">ملفات المرضى</h1>
          <p style={{ color: "var(--color-muted)" }}>إدارة بيانات المرضى وملفاتهم الطبية</p>
        </div>
        <button onClick={openAdd} className="btn-gold px-5 py-2.5 flex items-center gap-2 font-bold self-start sm:self-auto">
          <Plus size={18} /> إضافة مريض
        </button>
      </div>

      <div className="relative mb-5 max-w-md">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--color-muted)" }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الهاتف..."
          className="input-field pr-10"
        />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-8 text-center" style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-bold mb-1">لا يوجد مرضى مسجلون</p>
            <p style={{ color: "var(--color-muted)" }}>ابدأ بإضافة أول مريض إلى النظام</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "var(--color-parchment)" }}>
                  <th className="text-right px-5 py-3 font-bold">الاسم الكامل</th>
                  <th className="text-right px-5 py-3 font-bold">الهاتف</th>
                  <th className="text-right px-5 py-3 font-bold hidden md:table-cell">الجنس</th>
                  <th className="text-right px-5 py-3 font-bold hidden md:table-cell">المصدر</th>
                  <th className="text-right px-5 py-3 font-bold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id} className="border-t" style={{ borderColor: "var(--color-line)" }}>
                    <td className="px-5 py-3 font-bold">{p.full_name}</td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1.5">
                        <Phone size={14} style={{ color: "var(--color-muted)" }} />
                        {p.phone}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      {p.gender === "male" ? "ذكر" : p.gender === "female" ? "أنثى" : "-"}
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      {p.source === "ai_agent" ? (
                        <span className="badge badge-confirmed">وكيل ذكي</span>
                      ) : (
                        <span style={{ color: "var(--color-muted)" }}>يدوي</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Link href={`/patients/${p.id}`} className="btn-ghost p-2" aria-label="عرض">
                          <Eye size={16} />
                        </Link>
                        <button onClick={() => openEdit(p)} className="btn-ghost p-2" aria-label="تعديل">
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="btn-ghost p-2"
                          style={{ color: "var(--color-danger)" }}
                          aria-label="حذف"
                        >
                          <Trash2 size={16} />
                        </button>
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
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "تعديل بيانات المريض" : "إضافة مريض جديد"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="p-3 rounded-lg text-sm" style={{ background: "#F3DAD6", color: "var(--color-danger)" }}>
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="الاسم الكامل *">
              <input
                required
                className="input-field"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </Field>
            <Field label="رقم الهاتف *">
              <input
                required
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0555000000"
              />
            </Field>
            <Field label="البريد الإلكتروني">
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="تاريخ الميلاد">
              <input
                type="date"
                className="input-field"
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
              />
            </Field>
            <Field label="الجنس">
              <select className="input-field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">غير محدد</option>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </Field>
            <Field label="رقم بطاقة التعريف">
              <input
                className="input-field"
                value={form.national_id}
                onChange={(e) => setForm({ ...form, national_id: e.target.value })}
              />
            </Field>
          </div>
          <Field label="العنوان">
            <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="ملاحظات طبية">
            <textarea
              className="input-field"
              rows={3}
              value={form.medical_notes}
              onChange={(e) => setForm({ ...form, medical_notes: e.target.value })}
              placeholder="حساسية، أمراض مزمنة، ملاحظات عامة..."
            />
          </Field>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost px-5 py-2.5">
              إلغاء
            </button>
            <button type="submit" disabled={saving} className="btn-gold px-5 py-2.5 font-bold disabled:opacity-60">
              {saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "إضافة المريض"}
            </button>
          </div>
        </form>
      </Modal>

      {/* تأكيد الحذف */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="تأكيد الحذف" maxWidth="max-w-sm">
        <p className="mb-5">
          هل أنت متأكد من حذف ملف المريض <span className="font-bold">{deleteTarget?.full_name}</span>؟ سيتم حذف جميع مواعيده وزياراته المرتبطة. لا يمكن التراجع عن هذا الإجراء.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteTarget(null)} className="btn-ghost px-5 py-2.5">
            إلغاء
          </button>
          <button
            onClick={handleDelete}
            className="px-5 py-2.5 rounded-lg font-bold text-white"
            style={{ background: "var(--color-danger)" }}
          >
            حذف نهائي
          </button>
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
