"use server";

// Panel admin (FR-09, FR-10). Server Action bisa dipanggil langsung lewat POST,
// jadi setiap aksi memverifikasi ID token LALU memastikan
// users/{uid}.peran == "admin" — bukan hanya mengandalkan UI.
import { headers } from "next/headers";
import { after } from "next/server";
import { FieldValue, getFirestore, type Transaction } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { adminApp } from "@/lib/firebase-admin";
import { PESAN_SESI_ADMIN, adminDariToken } from "@/lib/server-auth";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { labelTanggal } from "@/lib/hari";
import {
  groupJadwalByHari,
  kalenderPraktik,
  validasiTanggalPraktik,
  type JadwalEntry,
} from "@/lib/jadwal";

export type HasilAksi =
  | { ok: true; nomorAntrean?: number }
  | { ok: false; pesan: string };

const STATUS_AKTIF = new Set(["menunggu", "dikonfirmasi"]);

type Kabar = { nomor: unknown; judul: string; isi: string };

// FR-08: notifikasi push ke perangkat pasien saat status berubah. Dikirim
// lewat after(), setelah respons ke admin selesai, jadi tombol admin tidak
// ikut menunggu FCM. Pelengkap saja: pasien tanpa token atau gagal kirim
// cukup dicatat di log server, aksi admin tetap tersimpan.
async function kabariPasien({ nomor, judul, isi }: Kabar) {
  if (typeof nomor !== "string" || !nomor) return;
  // fcmOptions.link wajib HTTPS: di localhost notifikasi tetap terkirim,
  // hanya tanpa tautan ke halaman Status.
  const origin = (await headers()).get("origin");
  const link = origin?.startsWith("https://") ? `${origin}/status` : null;

  after(async () => {
    try {
      const snap = await getFirestore(adminApp())
        .collection("users")
        .doc(nomor)
        .get();
      const tokens = snap.data()?.fcm_tokens;
      if (!Array.isArray(tokens) || tokens.length === 0) return;
      const hasil = await getMessaging(adminApp()).sendEachForMulticast({
        tokens,
        notification: { title: judul, body: isi },
        ...(link && { webpush: { fcmOptions: { link } } }),
      });
      if (hasil.failureCount > 0) {
        console.error(
          "Sebagian notifikasi gagal:",
          hasil.responses.map((r) => r.error?.code).filter(Boolean)
        );
      }
    } catch (error) {
      console.error("Gagal mengirim notifikasi:", error);
    }
  });
}

// K4: nomor antrean = nomor terbesar untuk dokter + tanggal itu + 1, dibaca di
// dalam transaksi supaya dua konfirmasi bersamaan tidak mendapat nomor sama.
async function antreanBerikutnya(
  tx: Transaction,
  dokterId: string,
  tanggal: string
): Promise<number> {
  const snap = await tx.get(
    getFirestore(adminApp())
      .collection("registrations")
      .where("dokter_id", "==", dokterId)
      .where("tanggal", "==", tanggal)
  );
  let maks = 0;
  snap.forEach((d) => {
    const nomor = d.data().nomor_antrean;
    if (typeof nomor === "number" && nomor > maks) maks = nomor;
  });
  return maks + 1;
}

// FR-10.1: menunggu → dikonfirmasi, sekaligus memberi nomor antrean.
export async function konfirmasiPendaftaran(
  idToken: string,
  id: string
): Promise<HasilAksi> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const db = getFirestore(adminApp());
  const ref = db.collection("registrations").doc(id);
  let hasil: HasilAksi = { ok: false, pesan: "Gagal mengonfirmasi." };
  // `as`: diisi di dalam callback transaksi, jangan dipersempit TS ke null.
  let kabar = null as Kabar | null;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      hasil = { ok: false, pesan: "Pendaftaran tidak ditemukan." };
      return;
    }
    const data = snap.data()!;
    if (data.status !== "menunggu") {
      hasil = { ok: false, pesan: "Pendaftaran ini sudah diproses." };
      return;
    }
    const nomor = await antreanBerikutnya(tx, data.dokter_id, data.tanggal);
    tx.update(ref, {
      status: "dikonfirmasi",
      nomor_antrean: nomor,
      updated_at: FieldValue.serverTimestamp(),
    });
    hasil = { ok: true, nomorAntrean: nomor };
    kabar = {
      nomor: data.nomor_telepon,
      judul: "Pendaftaran dikonfirmasi",
      isi: `Nomor antrean ${String(nomor).padStart(2, "0")} untuk ${labelTanggal(data.tanggal)}.`,
    };
  });

  if (kabar) await kabariPasien(kabar);
  return hasil;
}

// FR-10.2: menunggu → ditolak dengan alasan wajib.
export async function tolakPendaftaran(
  idToken: string,
  id: string,
  alasanInput: string
): Promise<HasilAksi> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const alasan = alasanInput.trim();
  if (!alasan) return { ok: false, pesan: "Alasan penolakan wajib diisi." };
  if (alasan.length > 200)
    return { ok: false, pesan: "Alasan maksimal 200 karakter." };

  const db = getFirestore(adminApp());
  const ref = db.collection("registrations").doc(id);
  let hasil: HasilAksi = { ok: false, pesan: "Gagal menolak pendaftaran." };
  let kabar = null as Kabar | null;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      hasil = { ok: false, pesan: "Pendaftaran tidak ditemukan." };
      return;
    }
    if (snap.data()!.status !== "menunggu") {
      hasil = { ok: false, pesan: "Pendaftaran ini sudah diproses." };
      return;
    }
    tx.update(ref, {
      status: "ditolak",
      alasan_penolakan: alasan,
      updated_at: FieldValue.serverTimestamp(),
    });
    hasil = { ok: true };
    kabar = {
      nomor: snap.data()!.nomor_telepon,
      judul: "Pendaftaran ditolak",
      isi: `Alasan: ${alasan}`,
    };
  });

  if (kabar) await kabariPasien(kabar);
  return hasil;
}

// FR-10.3: dikonfirmasi → selesai (hanya dari dikonfirmasi).
export async function selesaikanPendaftaran(
  idToken: string,
  id: string
): Promise<HasilAksi> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const db = getFirestore(adminApp());
  const ref = db.collection("registrations").doc(id);
  let hasil: HasilAksi = { ok: false, pesan: "Gagal menyelesaikan." };
  let kabar = null as Kabar | null;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      hasil = { ok: false, pesan: "Pendaftaran tidak ditemukan." };
      return;
    }
    if (snap.data()!.status !== "dikonfirmasi") {
      hasil = {
        ok: false,
        pesan: "Hanya pendaftaran dikonfirmasi yang bisa diselesaikan.",
      };
      return;
    }
    tx.update(ref, {
      status: "selesai",
      updated_at: FieldValue.serverTimestamp(),
    });
    hasil = { ok: true };
    kabar = {
      nomor: snap.data()!.nomor_telepon,
      judul: "Kunjungan selesai",
      isi: "Terima kasih telah berkunjung ke Klinik Metro Medika.",
    };
  });

  if (kabar) await kabariPasien(kabar);
  return hasil;
}

// FR-10.2: pasien datang langsung — dibuat admin, langsung dikonfirmasi dan
// dapat nomor antrean, tanpa data ganda. Nama & nomor HP wajib dari admin.
export async function tambahPasienLangsung(
  idToken: string,
  namaInput: string,
  nomorInput: string,
  dokterId: string,
  tanggal: string,
  keluhanInput: string
): Promise<HasilAksi> {
  if (!(await adminDariToken(idToken)))
    return { ok: false, pesan: PESAN_SESI_ADMIN };

  const nama = namaInput.trim();
  if (!nama) return { ok: false, pesan: "Nama pasien wajib diisi." };
  if (nama.length > 100)
    return { ok: false, pesan: "Nama pasien maksimal 100 karakter." };

  const nomor = normalizeIndonesianPhone(nomorInput);
  if (!nomor) {
    return {
      ok: false,
      pesan: "Nomor HP tidak valid. Gunakan format 08xxxxxxxxxx.",
    };
  }

  const keluhan = keluhanInput.trim();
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
  const cekTanggal = validasiTanggalPraktik(
    kalenderPraktik(
      groupJadwalByHari(dokter.jadwal_praktik),
      dokter.tanggal_berhalangan,
      new Date()
    ),
    tanggal
  );
  if (!cekTanggal.ok) return cekTanggal;

  const pendaftaran = db.collection("registrations");
  let hasil: HasilAksi = { ok: false, pesan: "Gagal menyimpan pendaftaran." };

  await db.runTransaction(async (tx) => {
    const ada = await tx.get(
      pendaftaran
        .where("nomor_telepon", "==", nomor)
        .where("dokter_id", "==", dokterId)
        .where("tanggal", "==", tanggal)
    );
    if (ada.docs.some((d) => STATUS_AKTIF.has(d.data().status))) {
      hasil = {
        ok: false,
        pesan:
          "Pasien ini sudah punya pendaftaran aktif untuk dokter dan tanggal tersebut.",
      };
      return;
    }
    const nomorAntrean = await antreanBerikutnya(tx, dokterId, tanggal);
    tx.set(pendaftaran.doc(), {
      nomor_telepon: nomor,
      nama_pasien: nama,
      dokter_id: dokterId,
      tanggal,
      keluhan,
      status: "dikonfirmasi",
      nomor_antrean: nomorAntrean,
      sumber: "langsung",
      created_at: FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
    });
    hasil = { ok: true, nomorAntrean };
  });

  return hasil;
}
