"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { MessagingResult } from "@/lib/messaging";
import { AvailabilityBadge } from "@/components/HariIni";
import { isIosBrowserTab, isStandaloneDisplay } from "@/lib/platform";
import { simpanTokenNotifikasi } from "@/lib/profil";

type UiState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "enabled" }
  | { kind: "info"; message: string };

function resultToState(result: MessagingResult): UiState {
  switch (result.status) {
    case "ok":
      return { kind: "enabled" };
    case "unsupported":
      return {
        kind: "info",
        // "tidak mendukung" menyesatkan di iPhone: notifikasi bisa, asal
        // app dibuka dari Layar Utama. Hanya dipanggil di browser.
        message: isIosBrowserTab(
          navigator.userAgent,
          navigator.maxTouchPoints,
          isStandaloneDisplay()
        )
          ? "Di iPhone/iPad, notifikasi baru bisa diaktifkan setelah aplikasi ditambahkan ke Layar Utama (ketuk Bagikan, lalu Tambah ke Layar Utama). Buka aplikasi dari ikon tersebut, lalu aktifkan notifikasi."
          : "Perangkat/browser ini tidak mendukung notifikasi.",
      };
    case "no-vapid-key":
      return {
        kind: "info",
        message: "Notifikasi belum dikonfigurasi (VAPID key belum diset).",
      };
    case "denied":
      return {
        kind: "info",
        message: "Izin notifikasi ditolak. Aktifkan lewat pengaturan browser.",
      };
    case "error":
      return { kind: "info", message: "Gagal mengaktifkan notifikasi." };
  }
}

export function NotificationSetup() {
  const [state, setState] = useState<UiState>({ kind: "idle" });
  // tracked separately from `Notification.permission` because that is not
  // reactive: a visitor who grants mid-session via handleEnable() would never
  // get their token saved if the effect below only read it on mount.
  // `Notification` is undefined in iOS Safari tabs (only home-screen web
  // apps get it) and on the server, so check it rather than `window`.
  const [granted, setGranted] = useState(
    () =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const { user } = useAuth();

  // FR-08: setiap halaman Akun dibuka dengan izin aktif, token FCM perangkat
  // ini disimpan ke profil pasien (users/{+62…}.fcm_tokens) lewat server.
  // Juga menangkap perangkat yang izinnya sudah diberikan sebelum token mulai
  // disimpan. getToken memakai token yang sama selama masih berlaku.
  useEffect(() => {
    if (!granted || !user) return;

    // Izin sudah ada (app dibuka ulang): tampilkan "aktif", bukan tombol yang
    // seolah notifikasi belum pernah diaktifkan.
    // shortcut: dilihat dari izin browser, bukan dari token FCM; kalau
    // getToken pernah gagal, status tetap tampil aktif.
    setState((current) =>
      current.kind === "idle" ? { kind: "enabled" } : current
    );

    void (async () => {
      try {
        const { requestMessagingToken } = await import("@/lib/messaging");
        const result = await requestMessagingToken();
        if (result.status !== "ok") return;
        const hasil = await simpanTokenNotifikasi(
          await user.getIdToken(),
          result.token
        );
        if (!hasil.ok) console.error("Gagal menyimpan token:", hasil.pesan);
      } catch (error) {
        console.error("Gagal menyimpan token notifikasi:", error);
      }
    })();
  }, [granted, user]);

  const handleEnable = useCallback(async () => {
    setState({ kind: "loading" });
    const { requestMessagingToken } = await import("@/lib/messaging");
    const result = await requestMessagingToken();
    if (!mountedRef.current) return;
    setState(resultToState(result));
    // Izin baru diberikan → efek di atas menyimpan token ke profil.
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      setGranted(true);
    }
  }, []);

  return (
    // Mulai lg kartunya menjadi baris di panel Akun: teks di kiri, aksi di kanan.
    <section className="rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-8 lg:rounded-none lg:border-x-0 lg:border-t-0 lg:bg-transparent lg:px-0 lg:py-6 lg:shadow-none">
      <div>
        <h2 className="font-heading text-sm font-semibold text-foreground lg:text-base">
          Notifikasi
        </h2>
        <p className="mt-1 text-sm text-foreground/60">
          Aktifkan notifikasi untuk menerima kabar saat status pendaftaran Anda
          berubah.
        </p>
      </div>

      {state.kind === "enabled" ? (
        <>
          <p className="mt-3 text-sm font-medium text-primary lg:hidden">
            Notifikasi aktif di perangkat ini.
          </p>
          <span className="hidden lg:inline-flex">
            <AvailabilityBadge available label="Aktif di perangkat ini" />
          </span>
        </>
      ) : (
        <button
          type="button"
          onClick={handleEnable}
          disabled={state.kind === "loading"}
          className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60 lg:mt-0"
        >
          {state.kind === "loading" ? "Memproses..." : "Aktifkan Notifikasi"}
        </button>
      )}

      {state.kind === "info" && (
        <p className="mt-2 text-xs text-foreground/60 lg:col-span-2 lg:text-sm">{state.message}</p>
      )}
    </section>
  );
}

// Scope bawaan SDK untuk /firebase-messaging-sw.js (lihat lib/messaging.ts).
const FCM_SCOPE = "/firebase-cloud-messaging-push-scope";

// FR-08: selama aplikasi terlihat, FCM tidak menampilkan notifikasi sistem;
// pesannya diteruskan ke halaman yang terbuka. Komponen ini dipasang di layout
// Daftar/Status/Akun supaya pasien yang sedang membuka Status tetap melihat
// notifikasi. Tidak dipasang di halaman publik karena firebase/messaging berat.
// Ditampilkan lewat registrasi SW milik FCM karena `new Notification()`
// ditolak di Chrome Android.
export function NotifikasiLatarDepan() {
  useEffect(() => {
    // iPhone di tab Safari (bukan dari Layar Utama): tidak ada notifikasi.
    if (typeof Notification === "undefined") return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      const { onForegroundMessage } = await import("@/lib/messaging");
      const unsub = await onForegroundMessage((payload) => {
        if (Notification.permission !== "granted") return;
        navigator.serviceWorker
          .getRegistration(FCM_SCOPE)
          .then((reg) =>
            reg?.showNotification(
              payload.notification?.title ?? "Klinik Metro Medika",
              { body: payload.notification?.body, icon: "/icons/icon-192.png" }
            )
          )
          .catch((error) =>
            console.error("Gagal menampilkan notifikasi:", error)
          );
      });
      if (cancelled) unsub();
      else unsubscribe = unsub;
    })().catch((error) =>
      console.error("Gagal memasang notifikasi latar depan:", error)
    );

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return null;
}
