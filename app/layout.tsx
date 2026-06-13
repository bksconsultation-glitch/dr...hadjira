import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: "نظام إدارة العيادة - د. حاج هني",
  description: "نظام إدارة عيادة جراحة و بروكتولايزر - ملفات المرضى، المواعيد، الخدمات",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Tajawal:wght@300;400;500;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-row-reverse">
        <Sidebar />
        <main className="flex-1 min-w-0 p-5 lg:p-8 pt-20 lg:pt-8">
          {children}
        </main>
        <SpeedInsights />
      </body>
    </html>
  );
}
