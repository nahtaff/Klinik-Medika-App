"use server";

// Profil pasien users/{+62...} (FR-06.2). Semua penulisan lewat Admin SDK
// karena rules mengunci write dari client (K1), dan nomor HP diambil dari ID
// token yang sudah diverifikasi — bukan dari input — supaya pasien tidak bisa
// menulis profil nomor orang lain.
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { adminApp } from "@/lib/firebase-admin";
import { PESAN_SESI, nomorDariToken } from "@/lib/server-auth";

export type HasilProfil =
  | { ok: true; nama: string | null }
  | { ok: false; pesan: string };

// Dipanggil tiap selesai OTP: menentukan perlu isi nama atau tidak.
export async function ambilNamaPasien(idToken: string): Promise<HasilProfil> {
  const nomor = await nomorDariToken(idToken);
  if (!nomor) return { ok: false, pesan: PESAN_SESI };

  const snap = await getFirestore(adminApp()).collection("users").doc(nomor).get();
  const nama = snap.data()?.nama;
  return {
    ok: true,
    nama: typeof nama === "string" && nama.trim().length > 0 ? nama : null,
  };
}

export async function simpanNamaPasien(
  idToken: string,
  input: string
): Promise<HasilProfil> {
  const nomor = await nomorDariToken(idToken);
  if (!nomor) return { ok: false, pesan: PESAN_SESI };

  const nama = input.trim();
  if (!nama) return { ok: false, pesan: "Nama lengkap wajib diisi." };
  if (nama.length > 100)
    return { ok: false, pesan: "Nama lengkap maksimal 100 karakter." };

  const ref = getFirestore(adminApp()).collection("users").doc(nomor);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      nama,
      nomor_telepon: nomor,
      created_at: FieldValue.serverTimestamp(),
    });
  } else if (!snap.data()?.nama) {
    // Profil sudah ada (mis. dibuat admin) tapi belum punya nama.
    await ref.update({ nama });
  }
  return { ok: true, nama };
}

// FR-08: token FCM perangkat ini, supaya server bisa mengirim notifikasi saat
// status pendaftaran berubah. arrayUnion: token yang sama tidak dobel.
// ponytail: token lama tidak pernah dibersihkan (Keluar / kedaluwarsa); cukup
// untuk demo, tambahkan arrayRemove bila perangkat dipakai bergantian.
export async function simpanTokenNotifikasi(
  idToken: string,
  token: string
): Promise<{ ok: true } | { ok: false; pesan: string }> {
  const nomor = await nomorDariToken(idToken);
  if (!nomor) return { ok: false, pesan: PESAN_SESI };
  if (typeof token !== "string" || !token || token.length > 1000) {
    return { ok: false, pesan: "Token notifikasi tidak valid." };
  }

  await getFirestore(adminApp())
    .collection("users")
    .doc(nomor)
    .update({ fcm_tokens: FieldValue.arrayUnion(token) });
  return { ok: true };
}
