"use client";

import { adminAuth } from "@/lib/auth-admin";

// ID token sesi admin untuk Server Action. Null = sesi berakhir (tab ditutup
// atau Keluar), pemanggil menampilkan pesan "masuk ulang".
export async function tokenAdmin(): Promise<string | null> {
  const sesi = adminAuth.currentUser;
  return sesi ? sesi.getIdToken() : null;
}
