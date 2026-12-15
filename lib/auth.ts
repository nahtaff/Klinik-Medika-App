// Auth dipisah dari lib/firebase.ts supaya halaman yang hanya butuh Firestore
// tidak ikut memuat `firebase/auth`. Hanya /login dan halaman sesi
// (Daftar/Status/Akun, lewat AuthProvider) yang meng-import modul ini.
//
// Catatan: jangan import modul ini dari komponen di root layout atau halaman
// publik, karena itu menarik `firebase/auth` kembali ke semua halaman.
import { browserLocalPersistence, initializeAuth } from "firebase/auth";
import { app } from "@/lib/firebase";

// initializeAuth, bukan getAuth: getAuth ikut memasang login popup/redirect,
// yang di browser HP lebih dulu memuat apis.google.com + iframe firebaseapp.com
// (~1 detik) sebelum status login diketahui. App ini hanya memakai OTP
// dan email/kata sandi.
//
// Sesi pasien bertahan sampai Keluar (localStorage): pasien tidak perlu OTP
// ulang tiap membuka app untuk mengecek status. Rekam medis tidak lagi
// tampil ke pasien, jadi alasan sesi pendek yang dulu sudah tidak berlaku.
export const auth = initializeAuth(app, {
  persistence: browserLocalPersistence,
});
