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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">Akun</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Masuk sebagai {user?.phoneNumber ?? "nomor terverifikasi"}.
        </p>
      </header>

      <NotificationSetup />

      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        className="mt-2 rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60"
      >
        {signingOut ? "Keluar..." : "Keluar"}
      </button>
    </main>
  );
}
