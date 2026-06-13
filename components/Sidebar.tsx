"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Stethoscope,
  ClipboardList,
  Settings,
  Menu,
  X,
  Cross,
} from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/patients", label: "ملفات المرضى", icon: Users },
  { href: "/appointments", label: "المواعيد والحجز", icon: CalendarDays },
  { href: "/visits", label: "زيارات المرضى", icon: ClipboardList },
  { href: "/services", label: "الخدمات والأسعار", icon: Stethoscope },
  { href: "/settings", label: "الإعدادات والربط", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* زر القائمة على الشاشات الصغيرة */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed top-4 right-4 z-40 btn-primary p-2.5 rounded-xl shadow-md"
        aria-label="فتح القائمة"
      >
        <Menu size={22} />
      </button>

      {/* خلفية شفافة عند فتح القائمة على الموبايل */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 right-0 h-screen w-72 z-50 flex flex-col
          transition-transform duration-300 ease-out
          ${open ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}
        style={{ background: "var(--color-ink)" }}
      >
        <div className="flex items-center justify-between px-6 pt-7 pb-5">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: "var(--color-gold)" }}
            >
              <Cross size={22} color="#fff" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="display text-lg leading-tight text-white">
                عيادة د. حاج هني
              </h1>
              <p className="text-xs" style={{ color: "var(--color-sage)" }}>
                جراحة و بروكتولايزر
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden text-white"
            aria-label="إغلاق القائمة"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-2 flex flex-col gap-1 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] transition-colors"
                style={{
                  background: active ? "var(--color-gold)" : "transparent",
                  color: active ? "#fff" : "var(--color-sage)",
                  fontWeight: active ? 700 : 500,
                }}
              >
                <Icon size={20} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div
          className="px-6 py-5 text-xs border-t"
          style={{ borderColor: "rgba(255,255,255,0.08)", color: "var(--color-sage)" }}
        >
          نظام إدارة العيادة · مرتبط بوكيل الذكاء الاصطناعي عبر n8n
        </div>
      </aside>
    </>
  );
}
