"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { auth } from "@/lib/auth";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { safeNextPath } from "@/lib/redirect";
import { ambilNamaPasien, simpanNamaPasien } from "@/lib/profil";
import { AuthProvider, useAuth } from "@/components/AuthProvider";

type Step = "phone" | "otp" | "nama" | "gagal";
type ActionStatus = "idle" | "sending" | "verifying" | "saving";

const OTP_SEND_TIMEOUT_MS = 20000;

class TimeoutError extends Error {}

// signInWithPhoneNumber menunggu reCAPTCHA selesai, yang butuh script Google
// termuat & (untuk invisible reCAPTCHA) storage access pihak ketiga. Kalau itu
// gagal diam-diam (koneksi lambat, ad-blocker), promise-nya bisa menggantung
// tanpa pernah resolve/reject — timeout ini memastikan user tetap dapat error
// yang jelas, bukan tombol "Mengirim..." selamanya.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new TimeoutError("Waktu pengiriman OTP habis")),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function mapAuthError(error: unknown): string {
  if (error instanceof TimeoutError) {
    return "Gagal memuat reCAPTCHA atau mengirim OTP. Periksa koneksi internet Anda dan coba lagi.";
  }
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case "auth/invalid-phone-number":
      return "Nomor HP tidak valid.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan dari perangkat ini. Coba lagi nanti.";
    case "auth/quota-exceeded":
      return "Kuota pengiriman OTP klinik sudah habis untuk saat ini. Coba lagi nanti.";
    case "auth/invalid-verification-code":
      return "Kode OTP salah. Periksa kembali kode yang dikirim.";
    case "auth/code-expired":
      return "Kode OTP sudah kedaluwarsa. Kirim ulang kode.";
    case "auth/network-request-failed":
      return "Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.";
    default:
      return "Terjadi kesalahan. Coba lagi.";
  }
}

// Dibaca saat dipakai, bukan lewat useSearchParams: hook itu memaksa halaman
// statis ini dibungkus Suspense.
function nextPath(): string {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

export default function LoginPage() {
  return (
    <AuthProvider>
      <LoginContent />
    </AuthProvider>
  );
}

function LoginContent() {
  const router = useRouter();
  const { status: authStatus } = useAuth();

  const [step, setStep] = useState<Step>("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [namaInput, setNamaInput] = useState("");
  const [actionStatus, setActionStatus] = useState<ActionStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [confirmedPhone, setConfirmedPhone] = useState<string | null>(null);

  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recaptchaVerifierRef.current?.clear();
      recaptchaVerifierRef.current = null;
    };
  }, []);

  const resetRecaptcha = useCallback(() => {
    recaptchaVerifierRef.current?.clear();
    recaptchaVerifierRef.current = null;
  }, []);

  // Dipakai untuk kirim pertama dan "Kirim ulang kode". Verifier yang sama
  // aman dipakai ulang setelah sukses: signInWithPhoneNumber me-reset
  // widget-nya sendiri. Mengembalikan true kalau SMS terkirim.
  const sendOtp = useCallback(
    async (normalized: string): Promise<boolean> => {
      setActionStatus("sending");
      try {
        if (!recaptchaVerifierRef.current) {
          recaptchaVerifierRef.current = new RecaptchaVerifier(
            auth,
            "recaptcha-container",
            { size: "invisible" }
          );
        }
        const result = await withTimeout(
          signInWithPhoneNumber(auth, normalized, recaptchaVerifierRef.current),
          OTP_SEND_TIMEOUT_MS
        );
        if (!mountedRef.current) return false;
        confirmationResultRef.current = result;
        setConfirmedPhone(normalized);
        setStep("otp");
        setActionStatus("idle");
        return true;
      } catch (error) {
        if (!mountedRef.current) return false;
        console.error("Gagal mengirim OTP:", error);
        setErrorMessage(mapAuthError(error));
        setActionStatus("idle");
        // Widget reCAPTCHA yang sudah dipakai butuh instance baru untuk retry.
        resetRecaptcha();
        return false;
      }
    },
    [resetRecaptcha]
  );

  const handleSendOtp = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      setErrorMessage(null);

      const normalized = normalizeIndonesianPhone(phoneInput);
      if (!normalized) {
        setErrorMessage(
          "Nomor HP tidak valid. Gunakan format 08xxxxxxxxxx atau +62xxxxxxxxxx."
        );
        return; // OTP tidak dikirim.
      }
      void sendOtp(normalized);
    },
    [phoneInput, sendOtp]
  );

  const handleResendOtp = useCallback(async () => {
    if (!confirmedPhone) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setOtpInput("");
    if (await sendOtp(confirmedPhone)) {
      setInfoMessage("Kode baru sudah dikirim.");
    }
  }, [confirmedPhone, sendOtp]);

  // Sesudah OTP benar: sesi sudah aktif. Pasien baru (belum punya nama di
  // users/{nomor}) diminta isi nama lengkap dulu (FR-06.2).
  const cekProfil = useCallback(async () => {
    setActionStatus("verifying");
    try {
      const user = auth.currentUser;
      const token = user ? await user.getIdToken() : null;
      if (!token) {
        setErrorMessage("Sesi tidak valid. Silakan masuk ulang.");
        setStep("gagal");
        return;
      }
      const hasil = await ambilNamaPasien(token);
      if (!mountedRef.current) return;
      if (!hasil.ok) {
        setErrorMessage(hasil.pesan);
        setStep("gagal");
      } else if (hasil.nama) {
        router.replace(nextPath());
      } else {
        setStep("nama");
      }
    } catch (error) {
      if (!mountedRef.current) return;
      console.error("Gagal memuat profil:", error);
      setErrorMessage(
        "Gagal memuat profil. Periksa koneksi internet lalu coba lagi."
      );
      setStep("gagal");
    } finally {
      if (mountedRef.current) setActionStatus("idle");
    }
  }, [router]);

  // Sudah login (buka /login lewat back button, atau reload di tengah isian
  // nama) → tidak perlu OTP ulang; cek profil langsung. Reload saat langkah
  // nama juga tetap ditanya, jadi nama pasien tidak terlewat (FR-06.2).
  useEffect(() => {
    if (authStatus === "authenticated" && step === "phone") {
      void cekProfil();
    }
  }, [authStatus, step, cekProfil]);

  const handleVerifyOtp = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setErrorMessage(null);
      setInfoMessage(null);

      const code = otpInput.trim();
      if (!/^\d{6}$/.test(code)) {
        setErrorMessage("Kode OTP harus 6 digit angka.");
        return;
      }
      if (!confirmationResultRef.current) {
        setErrorMessage("Sesi verifikasi tidak ditemukan. Kirim ulang kode.");
        return;
      }

      setActionStatus("verifying");
      try {
        await confirmationResultRef.current.confirm(code);
      } catch (error) {
        if (!mountedRef.current) return;
        console.error("Verifikasi OTP gagal:", error);
        setErrorMessage(mapAuthError(error));
        setActionStatus("idle");
        return;
      }
      if (!mountedRef.current) return;
      // Kode sudah terpakai; sisa alur (nama / redirect) diurus cekProfil.
      await cekProfil();
    },
    [otpInput, cekProfil]
  );

  const handleSaveName = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setErrorMessage(null);

      const nama = namaInput.trim();
      if (!nama) {
        setErrorMessage("Nama lengkap wajib diisi.");
        return;
      }

      setActionStatus("saving");
      try {
        const user = auth.currentUser;
        const token = user ? await user.getIdToken() : null;
        if (!token) {
          setErrorMessage("Sesi tidak valid. Silakan masuk ulang.");
          setStep("gagal");
          return;
        }
        const hasil = await simpanNamaPasien(token, nama);
        if (!mountedRef.current) return;
        if (!hasil.ok) {
          setErrorMessage(hasil.pesan);
          return;
        }
        router.replace(nextPath());
      } catch (error) {
        if (!mountedRef.current) return;
        console.error("Gagal menyimpan nama:", error);
        setErrorMessage(
          "Gagal menyimpan nama. Periksa koneksi internet lalu coba lagi."
        );
      } finally {
        if (mountedRef.current) setActionStatus("idle");
      }
    },
    [namaInput, router]
  );

  const handleGantiNomor = useCallback(() => {
    setStep("phone");
    setOtpInput("");
    setErrorMessage(null);
    setInfoMessage(null);
    confirmationResultRef.current = null;
    resetRecaptcha();
  }, [resetRecaptcha]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 lg:max-w-3xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Masuk
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Verifikasi nomor HP Anda untuk mendaftar kunjungan dan melihat status
          pendaftaran.
        </p>
      </header>

      {step === "phone" && (
        <form
          onSubmit={handleSendOtp}
          className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="phone"
              className="text-sm font-medium text-foreground"
            >
              Nomor HP
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="08xxxxxxxxxx"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              disabled={actionStatus !== "idle"}
              // text-base (16px): below that, iOS Safari zooms in on focus
              className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
            <p className="text-xs text-foreground/60">
              Format: 08xxxxxxxxxx atau +62xxxxxxxxxx
            </p>
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={actionStatus !== "idle"}
            className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {actionStatus === "sending" ? "Mengirim..." : "Kirim Kode OTP"}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form
          onSubmit={handleVerifyOtp}
          className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="otp" className="text-sm font-medium text-foreground">
              Kode OTP
            </label>
            <p className="text-xs text-foreground/60">
              Kode 6 digit dikirim via SMS ke {confirmedPhone}.
            </p>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={otpInput}
              onChange={(e) =>
                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              disabled={actionStatus !== "idle"}
              className="rounded-xl border border-foreground/50 px-3 py-2.5 text-center text-lg tracking-[0.5em] text-foreground outline-none focus:border-primary"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          {infoMessage && (
            <p role="status" className="text-sm text-primary">
              {infoMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={actionStatus !== "idle"}
            className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {actionStatus === "verifying" ? "Memverifikasi..." : "Verifikasi"}
          </button>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={actionStatus !== "idle"}
              className="text-sm font-medium text-foreground/60 hover:text-primary"
            >
              {actionStatus === "sending" ? "Mengirim..." : "Kirim ulang kode"}
            </button>
            <button
              type="button"
              onClick={handleGantiNomor}
              disabled={actionStatus !== "idle"}
              className="text-sm font-medium text-foreground/60 hover:text-primary"
            >
              Ganti nomor HP
            </button>
          </div>
        </form>
      )}

      {step === "nama" && (
        <form
          onSubmit={handleSaveName}
          className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="nama" className="text-sm font-medium text-foreground">
              Nama Lengkap
            </label>
            <p className="text-xs text-foreground/60">
              Nomor {auth.currentUser?.phoneNumber ?? "HP"} sudah terverifikasi.
              Isi nama lengkap untuk pendaftaran kunjungan.
            </p>
            <input
              id="nama"
              type="text"
              autoComplete="name"
              maxLength={100}
              placeholder="Nama sesuai KTP"
              value={namaInput}
              onChange={(e) => setNamaInput(e.target.value)}
              disabled={actionStatus !== "idle"}
              className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={actionStatus !== "idle"}
            className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {actionStatus === "saving" ? "Menyimpan..." : "Simpan & Lanjutkan"}
          </button>
        </form>
      )}

      {step === "gagal" && (
        <div className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}
          <button
            type="button"
            onClick={() => void cekProfil()}
            disabled={actionStatus !== "idle"}
            className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {actionStatus === "verifying" ? "Memuat..." : "Coba lagi"}
          </button>
        </div>
      )}

      {/* Container reCAPTCHA (invisible) — jangan diubah jadi display:none,
          badge-nya dirender otomatis oleh script Google di pojok layar. */}
      <div id="recaptcha-container" />
    </main>
  );
}
