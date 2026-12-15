"use client";

import { AuthProvider } from "@/components/AuthProvider";
import { RequireAuth } from "@/components/RequireAuth";
import { NotifikasiLatarDepan } from "@/components/NotificationSetup";

// Daftar, Status, Akun: hanya dengan sesi OTP (FR-06.3). Satu provider untuk
// ketiganya, jadi pindah antarhalaman ini tidak memeriksa sesi ulang.
export default function SesiLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <RequireAuth>{children}</RequireAuth>
      <NotifikasiLatarDepan />
    </AuthProvider>
  );
}
