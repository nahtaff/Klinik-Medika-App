"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

// Bungkus halaman yang butuh sesi OTP aktif (Daftar, Status, Akun).
// Session habis atau logout → status jadi "unauthenticated" lewat
// onAuthStateChanged di AuthProvider, efek di bawah langsung mengusir
// ke /login sehingga akses tidak pernah "nyangkut" terbuka. Halaman asal
// dibawa lewat ?next= supaya setelah OTP pasien kembali ke sana (FR-06.2).
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-6 text-center sm:max-w-lg sm:px-6">
        <p className="text-sm text-foreground/60">Memeriksa sesi...</p>
      </main>
    );
  }

  return <>{children}</>;
}
