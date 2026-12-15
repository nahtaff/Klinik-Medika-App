// Instance Firebase terpisah untuk admin. Alasannya dua:
// 1. Sesi admin hanya selama tab terbuka (K7), sedangkan sesi pasien bertahan
//    sampai Keluar — persistence diatur per instance Auth.
// 2. Sesi pasien dan admin tidak saling menendang (mis. admin menguji aplikasi
//    di tab lain dengan nomor HP).
// 3. Firestore admin harus memakai instance ini juga (lib/firestore-admin.ts):
//    Firestore mengirim token dari Auth milik app yang sama, jadi kalau panel
//    memakai `db` pasien, request membawa token pasien dan rules menolak.
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  browserSessionPersistence,
  getAuth,
  initializeAuth,
} from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase";

const NAMA = "admin";
const sudahAda = getApps().some((app) => app.name === NAMA);
export const appAdmin = sudahAda
  ? getApp(NAMA)
  : initializeApp(firebaseConfig, NAMA);

// initializeAuth harus dipanggil sekali per app; kalau modul dievaluasi ulang
// (hot reload), instance auth yang sudah ada dipakai lagi.
export const adminAuth = sudahAda
  ? getAuth(appAdmin)
  : initializeAuth(appAdmin, { persistence: browserSessionPersistence });
