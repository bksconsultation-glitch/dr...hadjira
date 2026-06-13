"use client";

import { useEffect, useState } from "react";
import { Copy, Check, Save, Link2, KeyRound } from "lucide-react";

const emptyForm = {
  name: "",
  phone: "",
  address: "",
  working_hours: "",
};

export default function SettingsPage() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");

  useEffect(() => {
    setBaseUrl(window.location.origin);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setForm({ ...emptyForm, ...json.data });
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (json.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setSaving(false);
  }

  return (
    <div className="max-w-4xl mx-auto fade-up">
      <div className="mb-6">
        <h1 className="display text-3xl mb-1">الإعدادات والربط</h1>
        <p style={{ color: "var(--color-muted)" }}>بيانات العيادة وروابط الربط مع وكيل الذكاء الاصطناعي (n8n)</p>
      </div>

      {/* بيانات العيادة */}
      <section className="card p-6 mb-6">
        <h2 className="display text-xl mb-4">بيانات العيادة</h2>
        {loading ? (
          <p style={{ color: "var(--color-muted)" }}>جارٍ التحميل...</p>
        ) : (
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Field label="اسم العيادة">
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="رقم الهاتف">
                <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field label="ساعات العمل">
                <input className="input-field" value={form.working_hours} onChange={(e) => setForm({ ...form, working_hours: e.target.value })} placeholder="مثال: السبت - الخميس 09:00 - 17:00" />
              </Field>
            </div>
            <Field label="العنوان">
              <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={saving} className="btn-gold px-5 py-2.5 font-bold flex items-center gap-2 disabled:opacity-60">
                <Save size={16} /> {saving ? "جارٍ الحفظ..." : "حفظ التغييرات"}
              </button>
              {saved && <span className="text-sm font-bold" style={{ color: "var(--color-success)" }}>✓ تم الحفظ بنجاح</span>}
            </div>
          </form>
        )}
      </section>

      {/* ربط n8n */}
      <section className="card p-6 mb-6">
        <h2 className="display text-xl mb-2 flex items-center gap-2">
          <Link2 size={20} /> الربط مع وكيل الذكاء الاصطناعي (n8n)
        </h2>
        <p className="text-sm mb-5" style={{ color: "var(--color-muted)" }}>
          استخدم نقاط الربط (Webhooks) التالية في n8n للسماح للوكيل الذكي بتسجيل المرضى، حجز المواعيد، وتأكيدها تلقائيًا.
          كل طلب يجب أن يحتوي على ترويسة <code className="px-1.5 py-0.5 rounded" style={{ background: "var(--color-parchment)" }}>X-API-Key</code> بالقيمة المضبوطة في متغيرات البيئة (AGENT_API_KEY).
        </p>

        <div className="mb-5 p-4 rounded-xl flex items-start gap-3" style={{ background: "var(--color-parchment)" }}>
          <KeyRound size={20} style={{ color: "var(--color-gold)" }} className="flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold mb-1">إعداد مفتاح الربط (مهم)</p>
            <p style={{ color: "var(--color-muted)" }}>
              قم بضبط متغير البيئة <code className="px-1 rounded" style={{ background: "var(--color-paper)" }}>AGENT_API_KEY</code> في إعدادات الاستضافة بقيمة سرّية قوية،
              ثم استخدم نفس القيمة في ترويسة <code className="px-1 rounded" style={{ background: "var(--color-paper)" }}>X-API-Key</code> داخل عقدة HTTP Request في n8n.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <EndpointCard
            method="POST"
            path="/api/agent/register-patient"
            baseUrl={baseUrl}
            title="تسجيل ملف مريض جديد"
            description="ينشئ ملف مريض جديد أو يحدّث بياناته إذا كان رقم الهاتف موجودًا."
            body={`{
  "full_name": "اسم المريض",
  "phone": "0555000000",
  "email": "",
  "birth_date": "1990-01-01",
  "gender": "male",
  "address": "",
  "medical_notes": ""
}`}
          />
          <EndpointCard
            method="GET"
            path="/api/agent/find-patient?phone=0555000000"
            baseUrl={baseUrl}
            title="البحث عن مريض ومواعيده"
            description="يبحث عن مريض برقم الهاتف ويعرض مواعيده القادمة."
          />
          <EndpointCard
            method="GET"
            path="/api/agent/available-slots?date=2026-06-20"
            baseUrl={baseUrl}
            title="الأوقات المتاحة في يوم معين"
            description="يعرض الأوقات الشاغرة لحجزها (بفواصل 30 دقيقة من 09:00 إلى 17:00)."
          />
          <EndpointCard
            method="POST"
            path="/api/agent/book-appointment"
            baseUrl={baseUrl}
            title="حجز موعد جديد"
            description="يحجز موعدًا جديدًا للمريض (بحالة 'في الانتظار')، وينشئ ملف المريض تلقائيًا إن لم يكن موجودًا."
            body={`{
  "phone": "0555000000",
  "full_name": "اسم المريض",
  "service_name": "علاج البروكتولايزر",
  "appointment_date": "2026-06-20",
  "appointment_time": "10:30",
  "notes": ""
}`}
          />
          <EndpointCard
            method="POST"
            path="/api/agent/confirm-appointment"
            baseUrl={baseUrl}
            title="تأكيد / تحديث حالة الموعد"
            description="يحدّث حالة موعد إلى: confirmed (مؤكد) / cancelled (ملغى) / completed (مكتمل) / no_show (غياب)."
            body={`{
  "phone": "0555000000",
  "appointment_date": "2026-06-20",
  "appointment_time": "10:30",
  "status": "confirmed"
}`}
          />
        </div>
      </section>
    </div>
  );
}

function EndpointCard({
  method,
  path,
  baseUrl,
  title,
  description,
  body,
}: {
  method: string;
  path: string;
  baseUrl: string;
  title: string;
  description: string;
  body?: string;
}) {
  const [copied, setCopied] = useState(false);
  const fullUrl = `${baseUrl}${path}`;

  function copy() {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="p-4 rounded-xl border" style={{ borderColor: "var(--color-line)" }}>
      <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-extrabold px-2 py-0.5 rounded-md"
            style={{
              background: method === "GET" ? "var(--color-sage)" : "var(--color-gold)",
              color: "#fff",
            }}
          >
            {method}
          </span>
          <p className="font-bold">{title}</p>
        </div>
      </div>
      <p className="text-sm mb-3" style={{ color: "var(--color-muted)" }}>{description}</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 text-xs p-2 rounded-lg overflow-x-auto whitespace-nowrap" style={{ background: "var(--color-parchment)", direction: "ltr", textAlign: "left", display: "block" }}>
          {fullUrl}
        </code>
        <button onClick={copy} className="btn-ghost p-2 flex-shrink-0" aria-label="نسخ الرابط">
          {copied ? <Check size={16} style={{ color: "var(--color-success)" }} /> : <Copy size={16} />}
        </button>
      </div>
      {body && (
        <pre className="text-xs p-3 rounded-lg mt-2 overflow-x-auto" style={{ background: "var(--color-ink)", color: "var(--color-parchment)", direction: "ltr", textAlign: "left" }}>
          {body}
        </pre>
      )}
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
