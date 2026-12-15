"use server";

// Panel admin lanjutan: jadwal praktik (FR-11), layanan (FR-12), dan rekam
// medis (FR-13). Sama seperti lib/admin.ts: Server Action bisa dipanggil
// langsung lewat POST, jadi token + peran admin diperiksa ulang di server.
import { revalidatePath } from "next/cache";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { adminApp } from "@/lib/firebase-admin";
import { tanggalIsoValid } from "@/lib/hari";
import { validasiJadwalPraktik, type JadwalEntry } from "@/lib/jadwal";
import { PESAN_SESI_ADMIN, adminDariToken } from "@/lib/server-auth";

export type HasilKonten = { ok: true } | { ok: false; pesan: string };

// FR-11: seluruh daftar jadwal dikirim ulang (bukan per baris) supaya urutan
// dan sesi ganda dalam satu hari tidak perlu dihitung di client.
export async function simpanJadwalPraktik(
  idToken: string,
  dokterId: string,
  jadwal: JadwalEntry[]
): Promise<HasilKonten> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const cek = validasiJadwalPraktik(jadwal);
  if (!cek.ok) return cek;

  const db = getFirestore(adminApp());
  const ref = db.collection("doctors").doc(dokterId);
  if (!(await ref.get()).exists) {
    return { ok: false, pesan: "Dokter tidak ditemukan." };
  }
  await ref.update({ jadwal_praktik: cek.jadwal });
  // Halaman publik (Beranda, Jadwal, Layanan, Daftar) di-cache ISR 60 detik;
  // buang cache-nya supaya FR-11/FR-12 "tampil setelah dimuat ulang" berlaku
  // juga di produksi, bukan hanya di `next dev`.
  revalidatePath("/", "layout");
  return { ok: true };
}

// FR-11: tandai/lepas satu tanggal berhalangan. Dibaca lalu ditulis dalam
// transaksi supaya dua admin tidak saling menimpa daftar tanggal.
export async function ubahTanggalBerhalangan(
  idToken: string,
  dokterId: string,
  tanggal: string,
  aktif: boolean
): Promise<HasilKonten> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };
  if (!tanggalIsoValid(tanggal)) {
    return { ok: false, pesan: "Tanggal tidak valid." };
  }

  const db = getFirestore(adminApp());
  const ref = db.collection("doctors").doc(dokterId);
  let hasil: HasilKonten = { ok: false, pesan: "Dokter tidak ditemukan." };

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const lama = (snap.data()?.tanggal_berhalangan ?? []) as string[];
    const baru = aktif
      ? [...new Set([...lama, tanggal])].sort()
      : lama.filter((t) => t !== tanggal);
    tx.update(ref, { tanggal_berhalangan: baru });
    hasil = { ok: true };
  });

  if (hasil.ok) revalidatePath("/", "layout");
  return hasil;
}

export interface DataLayanan {
  nama: string;
  deskripsi: string;
  keterangan: string;
  aktif: boolean;
  urutan: number;
}

// FR-12: tambah (id null) atau ubah layanan. Layanan tidak pernah dihapus,
// hanya dinonaktifkan, supaya riwayatnya tetap ada.
export async function simpanLayanan(
  idToken: string,
  id: string | null,
  data: DataLayanan
): Promise<HasilKonten> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const nama = data.nama.trim();
  if (!nama) return { ok: false, pesan: "Nama layanan wajib diisi." };
  if (nama.length > 100)
    return { ok: false, pesan: "Nama layanan maksimal 100 karakter." };

  const deskripsi = data.deskripsi.trim();
  const keterangan = data.keterangan.trim();
  if (deskripsi.length > 1000 || keterangan.length > 1000) {
    return { ok: false, pesan: "Deskripsi/keterangan maksimal 1000 karakter." };
  }
  if (!Number.isInteger(data.urutan) || data.urutan < 0 || data.urutan > 999) {
    return { ok: false, pesan: "Urutan harus angka 0–999." };
  }

  const db = getFirestore(adminApp());
  const ref = id
    ? db.collection("services").doc(id)
    : db.collection("services").doc();
  await ref.set(
    { nama, deskripsi, keterangan, aktif: data.aktif, urutan: data.urutan },
    { merge: true }
  );
  revalidatePath("/", "layout");
  return { ok: true };
}

export interface DataRekamMedis {
  diagnosis: string;
  resep_obat: string;
  catatan: string;
}

// FR-13: satu rekam medis per kunjungan, ID dokumen = ID pendaftaran supaya
// menyimpan dua kali mengubah catatan yang sama (bukan membuat duplikat).
// Tanggal, dokter, dan keluhan disalin dari pendaftaran, bukan dari form.
export async function simpanRekamMedis(
  idToken: string,
  pendaftaranId: string,
  data: DataRekamMedis
): Promise<HasilKonten> {
  const uid = await adminDariToken(idToken);
  if (!uid) return { ok: false, pesan: PESAN_SESI_ADMIN };

  const diagnosis = data.diagnosis.trim();
  if (!diagnosis) return { ok: false, pesan: "Diagnosis wajib diisi." };
  if (diagnosis.length > 500)
    return { ok: false, pesan: "Diagnosis maksimal 500 karakter." };

  const resep_obat = data.resep_obat.trim();
  const catatan = data.catatan.trim();
  if (resep_obat.length > 1000 || catatan.length > 1000) {
    return { ok: false, pesan: "Resep/catatan maksimal 1000 karakter." };
  }

  const db = getFirestore(adminApp());
  const pendaftaran = await db
    .collection("registrations")
    .doc(pendaftaranId)
    .get();
  if (!pendaftaran.exists) {
    return { ok: false, pesan: "Pendaftaran tidak ditemukan." };
  }
  const p = pendaftaran.data()!;
  if (p.status !== "selesai") {
    return {
      ok: false,
      pesan: "Rekam medis hanya untuk pendaftaran berstatus Selesai.",
    };
  }

  await db.collection("medical_records").doc(pendaftaranId).set({
    pendaftaran_id: pendaftaranId,
    nomor_telepon: p.nomor_telepon ?? "",
    nama_pasien: p.nama_pasien ?? "",
    dokter_id: p.dokter_id ?? "",
    tanggal: p.tanggal ?? "",
    keluhan: p.keluhan ?? "",
    diagnosis,
    resep_obat,
    catatan,
    updated_by: uid,
    updated_at: FieldValue.serverTimestamp(),
  });
  return { ok: true };
}
