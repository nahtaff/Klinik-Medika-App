"use client";

import { useCallback, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/auth";
import { useAuth } from "@/components/AuthProvider";
import { NotificationSetup } from "@/components/NotificationSetup";

export default function AkunPage() {
  const { user } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  // RequireAuth di layout mengalihkan ke /login begitu sesi berakhir.
  const handleLogout = useCallback(async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Gagal keluar:", error);
      setSigningOut(false);
    }
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">Akun</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Masuk sebagai {user?.phoneNumber ?? "nomor terverifikasi"}.
        </p>
      </header>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:gap-4">
        <NotificationSetup />

        {/* Di ponsel hanya tombol; mulai lg menjadi kartu di samping Notifikasi. */}
        <section className="flex flex-col lg:items-start lg:rounded-2xl lg:border lg:border-foreground/10 lg:bg-white lg:p-4 lg:shadow-sm">
          <h2 className="hidden font-heading text-sm font-semibold text-foreground lg:block">
            Sesi
          </h2>
          <p className="mt-1 hidden text-sm text-foreground/60 lg:block">
            Anda tetap masuk di perangkat ini sampai menekan Keluar.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-2 rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60 lg:mt-3 lg:py-2"
          >
            {signingOut ? "Keluar..." : "Keluar"}
          </button>
        </section>
      </div>
    </main>
  );
}
