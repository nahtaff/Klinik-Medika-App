import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // Diinjeksi oleh Serwist saat build — daftar aset statis untuk precache.
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Firestore tidak perlu dikecualikan: Firestore Lite selalu mengirim POST,
// sedangkan Serwist hanya menangani GET, jadi request-nya langsung ke jaringan.

// Rute yang TIDAK boleh pernah masuk cache (data pribadi pasien, panel admin,
// gerbang otentikasi). Selalu ambil dari jaringan, tidak pernah disimpan.
const SENSITIVE_ROUTES = ["/login", "/daftar", "/status", "/akun", "/admin"];

function isSensitiveRoute(pathname: string): boolean {
  return SENSITIVE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

// Endpoint auth/FCM (request-response biasa, bukan streaming) → network-only
// supaya token selalu segar tanpa mengganggu koneksi apa pun.
const NETWORK_ONLY_HOSTS = [
  "firebaseinstallations.googleapis.com",
  "fcmregistrations.googleapis.com",
  "identitytoolkit.googleapis.com",
  "securetoken.googleapis.com",
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // 1. Rute sensitif → network-only, urutan paling atas agar menang.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && isSensitiveRoute(url.pathname),
      handler: new NetworkOnly(),
    },
    // 2. Endpoint auth/FCM → network-only (selalu terbaru).
    {
      matcher: ({ url }) => NETWORK_ONLY_HOSTS.includes(url.hostname),
      handler: new NetworkOnly(),
    },
    // 3. Sisanya pakai strategi default Next.js dari Serwist (NetworkFirst
    //    untuk navigasi & RSC → halaman utama tetap terbuka saat offline
    //    setelah dikunjungi sekali, tanpa over-cache).
    ...defaultCache,
  ],
});

serwist.addEventListeners();
