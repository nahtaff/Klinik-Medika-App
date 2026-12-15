"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { adminAuth } from "@/lib/auth-admin";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";

function mapAuthError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case "auth/invalid-email":
      return "Format email tidak valid.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email atau kata sandi salah.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Coba lagi nanti.";
    case "auth/network-request-failed":
      return "Gagal terhubung ke server. Periksa koneksi internet Anda.";
    default:
      return "Gagal masuk. Coba lagi.";
  }
}

// FR-09: email + kata sandi, khusus akun users/{uid}.peran == "admin".
export default function AdminLoginPage() {
  const router = useRouter();
  const { status } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);

  // Sudah admin (mis. buka /admin/login lewat back button) → langsung ke panel.
  useEffect(() => {
    if (status === "admin") router.replace("/admin");
  }, [status, router]);

  // Email/kata sandi sah tapi bukan admin: sesinya diakhiri lagi, jangan
  // dibiarkan aktif (pasien yang membuka /admin juga berakhir di sini).
  useEffect(() => {
    if (status === "bukanAdmin") {
      void signOut(adminAuth);
      setPesan("Akun ini tidak punya akses admin.");
    }
  }, [status]);

  const masuk = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setPesan(null);

      if (!email.trim() || !sandi) {
        setPesan("Email dan kata sandi wajib diisi.");
        return;
      }

      setMengirim(true);
      try {
        await signInWithEmailAndPassword(adminAuth, email.trim(), sandi);
        setSandi("");
        // Pengalihan diurus efek status "admin" di atas.
      } catch (error) {
        console.error("Gagal masuk admin:", error);
        setPesan(mapAuthError(error));
      } finally {
        setMengirim(false);
      }
    },
    [email, sandi]
  );

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Masuk Admin
        </h1>
        <p className="mt-1 text-sm text-foreground/60">Khusus staf klinik</p>
      </header>

      <form
        onSubmit={masuk}
        className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="email@klinik"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={mengirim}
            className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="sandi" className="text-sm font-medium text-foreground">
            Kata Sandi
          </label>
          <input
            id="sandi"
            type="password"
            autoComplete="current-password"
            placeholder="********"
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            disabled={mengirim}
            className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
          />
        </div>

        {pesan && (
          <p role="alert" className="text-sm text-red-600">
            {pesan}
          </p>
        )}

        <button
          type="submit"
          disabled={mengirim}
          className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {mengirim ? "Memeriksa..." : "Masuk"}
        </button>
      </form>

      <Link
        href="/"
        prefetch={false}
        className="text-center text-sm font-medium text-foreground/60 hover:text-primary"
      >
        Kembali ke aplikasi pasien
      </Link>
    </main>
  );
}
