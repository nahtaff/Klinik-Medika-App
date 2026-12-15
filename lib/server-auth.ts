// Dipakai Server Action untuk memastikan pemanggil benar-benar pemilik sesi.
// Nomor HP selalu diambil dari ID token terverifikasi, bukan dari input client.
// Jangan import dari komponen client (menarik firebase-admin + kunci server).
import { getAuth } from "firebase-admin/auth";
import { adminApp } from "@/lib/firebase-admin";

export const PESAN_SESI = "Sesi tidak valid. Silakan masuk ulang.";

// null = token tidak sah, kedaluwarsa, atau akunnya bukan login OTP.
export async function nomorDariToken(
  idToken: string
): Promise<string | null> {
  if (!idToken) return null;
  try {
    const token = await getAuth(adminApp()).verifyIdToken(idToken);
    return token.phone_number ?? null;
  } catch {
    return null;
  }
}
