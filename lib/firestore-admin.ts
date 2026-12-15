"use client";

// Firestore khusus panel admin. Wajib memakai instance Firebase "admin":
// Firestore mengirim token Auth dari app yang sama, jadi kalau memakai `db`
// pasien (lib/firestore.ts) request membawa sesi OTP pasien atau anonim dan
// rules menolak membaca users/{uid} admin — gejalanya "Akun ini tidak punya
// akses admin" walau dokumen perannya benar.
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
} from "firebase/firestore/lite";
import { appAdmin } from "@/lib/auth-admin";
import type { Pendaftaran } from "@/lib/firestore";

const dbAdmin = getFirestore(appAdmin);

export interface ProfilAdmin {
  peran?: string;
}

// FR-09. Dokumen milik admin yang sedang masuk; rules mengizinkan pemilik
// membaca dokumennya sendiri. Null = dokumen belum dibuat (bukan admin).
export async function loadProfilAdmin(uid: string): Promise<ProfilAdmin | null> {
  const snap = await getDoc(doc(dbAdmin, "users", uid));
  return snap.exists() ? (snap.data() as ProfilAdmin) : null;
}

// FR-10. Tanpa filter: rules mengizinkan admin membaca semua. Pasien yang
// memanggil ini akan ditolak server (permission-denied).
export async function loadSemuaPendaftaran(): Promise<Pendaftaran[]> {
  const snapshot = await getDocs(collection(dbAdmin, "registrations"));
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Pendaftaran, "id">),
  }));
}
