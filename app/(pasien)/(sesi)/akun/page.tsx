"use client";

import { useCallback, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/auth";
import { formatNomorLokal } from "@/lib/phone";
import { ambilNamaPasien } from "@/lib/profil";
import { useAuth } from "@/components/AuthProvider";
import { NotificationSetup } from "@/components/NotificationSetup";

export default function AkunPage() {
  const { user } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  // undefined = masih dimuat, null = tidak ada/gagal (cukup tampilkan nomor).
  const [nama, setNama] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const hasil = await ambilNamaPasien(await user.getIdToken());
        setNama(hasil.ok ? hasil.nama : null);
      } catch (error) {
        console.error("Gagal memuat nama pasien:", error);
        setNama(null);
      }
    })();
  }, [user]);

  const nomor = user?.phoneNumber ? formatNomorLokal(user.phoneNumber) : null;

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
          Profil dan pengaturan Anda
        </p>
      </header>

      <div className="flex flex-col gap-5 lg:gap-0 lg:divide-y lg:divide-foreground/10 lg:rounded-2xl lg:border lg:border-foreground/10 lg:bg-white lg:px-8 lg:shadow-sm">
        {/* Mulai lg satu panel tiga baris: profil, notifikasi, sesi. */}
        <section
          aria-label="Profil"
          className="rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:rounded-none lg:border-x-0 lg:border-t-0 lg:bg-transparent lg:px-0 lg:py-8 lg:shadow-none"
        >
          {nama === undefined ? (
            <div
              role="status"
              aria-label="Memuat profil"
              className="h-15 w-48 animate-pulse lg:w-64 rounded-lg bg-foreground/5"
            />
          ) : (
            <>
              <p className="font-heading text-xl font-bold wrap-anywhere lg:text-2xl text-foreground">
                {nama ?? nomor ?? "Nomor terverifikasi"}
              </p>
              <p className="mt-1 text-sm text-foreground/70 lg:text-base">
                {nama ? nomor : "Masuk dengan nomor HP ini"}
              </p>
            </>
          )}
        </section>

        <NotificationSetup />

        {/* Di ponsel hanya tombol. */}
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:py-6">
          <div className="hidden lg:block">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Sesi
            </h2>
            <p className="mt-1 text-sm text-foreground/60">
              Anda tetap masuk di perangkat ini sampai menekan Keluar.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-2 rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60 lg:mt-0 lg:py-2"
          >
            {signingOut ? "Keluar..." : "Keluar"}
          </button>
        </section>
      </div>
    </main>
  );
}
