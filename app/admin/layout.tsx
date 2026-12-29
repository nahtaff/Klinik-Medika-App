"use client";

import { AdminAuthProvider } from "@/components/admin/AdminAuthProvider";
import { AdminNav, AdminSidebar } from "@/components/admin/AdminNav";
import { AdminProfil } from "@/components/admin/AdminProfil";
import { TopBar } from "@/components/TopBar";

// FR-09: panel admin punya bingkai sendiri — tanpa BottomNav pasien dan tanpa
// tombol WhatsApp mengambang (FR-05). Gerbang peran dipasang di layout
// (panel) supaya /admin/login tetap bisa dibuka tanpa sesi.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthProvider>
      <TopBar aksi={<AdminProfil />} />
      <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-7xl lg:flex-row">
        <AdminSidebar />
        <div className="flex flex-1 flex-col pb-28 lg:min-w-0 lg:pb-10">
          {children}
        </div>
      </div>
      <AdminNav />
    </AdminAuthProvider>
  );
}
