// Skrip seed sekali-jalan. Pakai Admin SDK karena security rules Firestore
// mengunci semua write dari client SDK (allow write: if false) — lihat CLAUDE.md.
//
// Cara pakai:
//   1. Firebase Console > Project Settings > Service accounts >
//      Generate new private key, simpan sebagai serviceAccountKey.json
//      di root project (sudah di-gitignore).
//   2. node scripts/seed.mjs
//      (atau set FIREBASE_SERVICE_ACCOUNT_PATH ke lokasi lain)

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ??
  path.resolve(__dirname, "../serviceAccountKey.json");

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf8"));
} catch {
  console.error(
    `Service account key tidak ditemukan di: ${serviceAccountPath}\n\n` +
      "Unduh dari Firebase Console > Project Settings > Service accounts > " +
      "Generate new private key, simpan sebagai serviceAccountKey.json di root project,\n" +
      "atau set env FIREBASE_SERVICE_ACCOUNT_PATH ke lokasi file tersebut."
  );
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

async function seedContactInfo() {
  await db.collection("contact_info").doc("main").set({
    nama_klinik: "Klinik Metro Medika",
    alamat:
      "Ruko PTM I No. 42, JL Raya Alternatif Transyogi, Cileungsi, Perum Metland Transyogi, Bogor, Jawa Barat, Indonesia",
    link_maps: "https://maps.app.goo.gl/vwMayovP7h6qKtjS9",
    nomor_whatsapp: "6281234567890",
    nomor_telepon: "021-82492703",
    jam_operasional: {
      senin: "08:00 - 17:00",
      selasa: "08:00 - 17:00",
      rabu: "08:00 - 17:00",
      kamis: "08:00 - 17:00",
      jumat: "08:00 - 17:00",
      sabtu: "08:00 - 17:00",
      minggu: "Tutup",
    },
  });
  console.log("✓ contact_info seeded");
}

async function seedDoctor() {
  const hariPraktik = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  await db.collection("doctors").doc("dr-ahmad-fauzi").set({
    nama: "dr. Ahmad Fauzi",
    spesialisasi: "Dokter Umum",
    foto_url: "",
    jadwal_praktik: hariPraktik.map((hari) => ({
      hari,
      jam_mulai: "08:00",
      jam_selesai: "17:00",
    })),
    tanggal_berhalangan: [],
  });
  console.log("✓ doctors seeded");
}

// Data uji layanan (tanpa tarif). Satu nonaktif untuk menguji FR-02.
async function seedServices() {
  const services = [
    ["Konsultasi Dokter Umum", "Pemeriksaan dan konsultasi keluhan kesehatan umum dengan dokter.", "Bawa kartu identitas dan obat yang sedang dikonsumsi, bila ada."],
    ["Pemeriksaan Kesehatan Umum", "Pemeriksaan fisik dasar untuk mengetahui kondisi kesehatan secara umum.", ""],
    ["Surat Keterangan Sehat", "Pembuatan surat keterangan sehat untuk keperluan sekolah, kerja, atau lainnya.", "Bawa kartu identitas."],
    ["Pemeriksaan Tekanan Darah", "Pengukuran tekanan darah.", ""],
    ["Pengobatan Penyakit Ringan", "Penanganan penyakit ringan seperti demam, batuk, dan pilek.", ""],
    ["Vaksinasi & Imunisasi", "Layanan vaksinasi dan imunisasi.", "Sementara tidak tersedia."],
  ];

  const batch = db.batch();
  services.forEach(([nama, deskripsi, keterangan], i) => {
    batch.set(db.collection("services").doc(`layanan-${i + 1}`), {
      nama,
      deskripsi,
      keterangan,
      aktif: i < services.length - 1,
      urutan: i + 1,
    });
  });
  await batch.commit();
  console.log(`✓ services seeded (${services.length} dokumen)`);
}

async function seedFaq() {
  const faqs = [
    {
      pertanyaan: "Bagaimana cara mendaftar kunjungan?",
      jawaban:
        "Buka menu Daftar, masuk dengan nomor HP dan kode OTP, lalu pilih dokter, tanggal, dan isi keluhan singkat. Pendaftaran akan dikonfirmasi admin klinik, dan statusnya bisa dilihat di menu Status.",
      kategori: "Pendaftaran",
      urutan: 1,
    },
    {
      pertanyaan: "Apa saja jam operasional klinik?",
      jawaban:
        "Klinik buka Senin-Sabtu pukul 08.00-17.00 WIB, tutup pada hari Minggu.",
      kategori: "Layanan",
      urutan: 2,
    },
    {
      pertanyaan: "Apakah klinik menerima BPJS?",
      jawaban:
        "Saat ini klinik belum menerima BPJS. Pembayaran dilakukan secara mandiri di tempat.",
      kategori: "Pembayaran",
      urutan: 4,
    },
    {
      pertanyaan: "Apakah saya bisa memilih dokter tertentu?",
      jawaban:
        "Klinik ini memiliki satu dokter umum tetap, sehingga tidak ada pemilihan dokter.",
      kategori: "Layanan",
      urutan: 5,
    },
  ];

  const batch = db.batch();
  faqs.forEach((faq, i) => {
    const ref = db.collection("config_faq").doc(`faq-${i + 1}`);
    batch.set(ref, faq);
  });
  await batch.commit();
  console.log(`✓ config_faq seeded (${faqs.length} dokumen)`);
}

async function main() {
  await seedContactInfo();
  await seedDoctor();
  await seedServices();
  await seedFaq();
  console.log("\nSeed selesai.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
