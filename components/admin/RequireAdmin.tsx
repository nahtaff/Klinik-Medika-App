"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";

// FR-09: gerbang panel. Tiga keadaan akhirnya sama-sama aman:
// - loading          → tunggu pemeriksaan peran
// - unauthenticated  → ke form masuk
// - bukanAdmin       → ke form masuk (di sana sesinya diakhiri + pesan)
// Aksi tulis tetap diverifikasi ulang di server, jadi gerbang ini hanya UI.
export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { status } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated" || status === "bukanAdmin") {
      router.replace("/admin/login");
    }
  }, [status, router]);

  if (status !== "admin") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-6 text-center sm:max-w-lg sm:px-6">
        <p className="text-sm text-foreground/60">Memeriksa sesi admin...</p>
      </main>
    );
  }

  return <>{children}</>;
}
