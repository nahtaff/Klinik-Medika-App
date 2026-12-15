"use server";

// Pendaftaran kunjungan (FR-07). Validasi dilakukan di server, bukan di form:
// hari praktik, bukan lampau, bukan berhalangan, keluhan wajib, dan tidak ada
// pendaftaran aktif ganda. Semua tulis lewat Admin SDK karena rules mengunci
// write dari client (K1).
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { adminApp } from "@/lib/firebase-admin";
import { PESAN_SESI, nomorDariToken } from "@/lib/server-auth";
import {
  groupJadwalByHari,
  kalenderPraktik,
  validasiTanggalPraktik,
  type JadwalEntry,
} from "@/lib/jadwal";

export type HasilPendaftaran = { ok: true } | { ok: false; pesan: string };

const STATUS_AKTIF = new Set(["menunggu", "dikonfirmasi"]);

export async function buatPendaftaran(
  idToken: string,
  dokterId: string,
  tanggal: string,
  keluhanInput: string
): Promise<HasilPendaftaran> {
  const nomor = await nomorDariToken(idToken);
  if (!nomor) return { ok: false, pesan: PESAN_SESI };

  const keluhan = keluhanInput.trim();
  if (!keluhan) return { ok: false, pesan: "Keluhan wajib diisi." };
  if (keluhan.length > 500)
    return { ok: false, pesan: "Keluhan maksimal 500 karakter." };

  const db = getFirestore(adminApp());

  const dokterSnap = await db.collection("doctors").doc(dokterId).get();
  if (!dokterSnap.exists) {
    return { ok: false, pesan: "Dokter tidak ditemukan." };
  }
  const dokter = dokterSnap.data() as {
    jadwal_praktik?: JadwalEntry[];
    tanggal_berhalangan?: string[];
  };

  // Kalender 14 hari dihitung dari jam server (WIB lewat lib/hari.ts), bukan
  // dari tanggal yang dikirim client — supaya tanggal lampau/berhalangan
  // tidak bisa diakali.
  const kalender = kalenderPraktik(
    groupJadwalByHari(dokter.jadwal_praktik),
    dokter.tanggal_berhalangan,
    new Date()
  );
  const cekTanggal = validasiTanggalPraktik(kalender, tanggal);
  if (!cekTanggal.ok) return cekTanggal;

  const userSnap = await db.collection("users").doc(nomor).get();
  const nama = userSnap.data()?.nama;
  if (typeof nama !== "string" || !nama.trim()) {
    return {
      ok: false,
      pesan: "Nama lengkap belum diisi. Keluar lalu masuk kembali.",
    };
  }

  // Cek ganda dan penulisan dalam satu transaksi: dua tap cepat tidak
  // menghasilkan dua pendaftaran aktif.
  const pendaftaran = db.collection("registrations");
  let duplikat = false;
  await db.runTransaction(async (tx) => {
    const ada = await tx.get(
      pendaftaran
        .where("nomor_telepon", "==", nomor)
        .where("dokter_id", "==", dokterId)
        .where("tanggal", "==", tanggal)
    );
    if (ada.docs.some((d) => STATUS_AKTIF.has(d.data().status))) {
      duplikat = true;
      return;
    }
    tx.set(pendaftaran.doc(), {
      nomor_telepon: nomor,
      nama_pasien: nama.trim(),
      dokter_id: dokterId,
      tanggal,
      keluhan,
      status: "menunggu",
      sumber: "aplikasi",
      created_at: FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
    });
  });

  if (duplikat) {
    return {
      ok: false,
      pesan:
        "Anda sudah punya pendaftaran aktif untuk dokter dan tanggal ini.",
    };
  }
  return { ok: true };
}
