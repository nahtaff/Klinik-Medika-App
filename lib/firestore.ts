// Firestore sengaja dipisah dari lib/firebase.ts: file itu hanya memegang
// `firebase/app`. Kalau `getFirestore` ikut di sana, setiap import `db` ikut
// menarik `firebase/auth` (yang berat) ke initial load halaman yang tidak
// butuh login — lihat lib/auth.ts untuk sisi Auth.
// Pakai entrypoint `firebase/firestore/lite`: aplikasi ini hanya membaca
// (getDoc/getDocs satu kali, tanpa onSnapshot, tanpa persistence, tanpa
// transaksi), jadi tidak perlu memuat query engine + IndexedDB persistence
// milik SDK penuh. Halaman publik membaca Firestore di server (ISR), jadi saat
// offline (F6) halaman yang disimpan service worker sudah berisi data.
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  where,
} from "firebase/firestore/lite";
import type { Faq } from "@/lib/faq";
import { app } from "@/lib/firebase";
import type { JadwalEntry } from "@/lib/jadwal";
import { isFilled } from "@/lib/text";

export const db = getFirestore(app);

export interface ContactInfo {
  nama_klinik?: string;
  alamat?: string;
  // opsional: link "Bagikan" pin klinik dari Google Maps
  link_maps?: string;
  nomor_whatsapp?: string;
  nomor_telepon?: string;
  jam_operasional?: Record<string, string>;
}

// Dipakai di server: layout pasien (tombol WhatsApp) dan Beranda.
export async function loadContactInfo(): Promise<ContactInfo | null> {
  const snapshot = await getDocs(
    query(collection(db, "contact_info"), limit(1))
  );
  return snapshot.empty ? null : (snapshot.docs[0].data() as ContactInfo);
}

export interface Service {
  id: string;
  nama?: string;
  deskripsi?: string;
  keterangan?: string;
  aktif?: boolean;
  urutan?: number;
}

// FR-02: hanya layanan aktif, urut `urutan` (yang kosong di akhir). Diurutkan
// di sini, bukan orderBy, supaya tidak butuh composite index aktif+urutan.
export async function loadServices(): Promise<Service[]> {
  const snapshot = await getDocs(
    query(collection(db, "services"), where("aktif", "==", true))
  );
  return snapshot.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Service, "id">) }))
    .filter((s) => isFilled(s.nama))
    .toSorted(
      (a, b) =>
        (a.urutan ?? Number.MAX_SAFE_INTEGER) -
        (b.urutan ?? Number.MAX_SAFE_INTEGER)
    );
}

// null = tidak ada atau nonaktif (layanan nonaktif tidak tampil, FR-12).
export async function loadService(id: string): Promise<Service | null> {
  const snap = await getDoc(doc(db, "services", id));
  if (!snap.exists()) return null;
  const service = { id: snap.id, ...(snap.data() as Omit<Service, "id">) };
  return service.aktif === true && isFilled(service.nama) ? service : null;
}

// FR-04: dipakai halaman FAQ dan ringkasan di Beranda.
export async function loadFaqs(): Promise<Faq[]> {
  const snapshot = await getDocs(collection(db, "config_faq"));
  return snapshot.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Faq, "id">) }))
    .filter((faq) => isFilled(faq.pertanyaan) && isFilled(faq.jawaban));
}

export interface Doctor {
  id: string;
  nama?: string;
  spesialisasi?: string;
  foto_url?: string;
  jadwal_praktik?: JadwalEntry[];
  tanggal_berhalangan?: string[];
}

export async function loadDoctors(): Promise<Doctor[]> {
  const snapshot = await getDocs(collection(db, "doctors"));
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Doctor, "id">),
  }));
}

export type StatusPendaftaran =
  | "menunggu"
  | "dikonfirmasi"
  | "ditolak"
  | "selesai";

export interface Pendaftaran {
  id: string;
  nomor_telepon?: string;
  nama_pasien?: string;
  dokter_id?: string;
  tanggal?: string;
  keluhan?: string;
  status?: StatusPendaftaran;
  nomor_antrean?: number;
  alasan_penolakan?: string;
  sumber?: "aplikasi" | "langsung";
}

// FR-08. Dibaca di browser dengan sesi pasien (CLAUDE.md: data pribadi lewat
// client SDK + rules). Rules mewajibkan query difilter nomor sendiri; urutan
// dihitung di pemanggil supaya tidak butuh composite index.
export async function loadPendaftaran(nomor: string): Promise<Pendaftaran[]> {
  const snapshot = await getDocs(
    query(collection(db, "registrations"), where("nomor_telepon", "==", nomor))
  );
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Pendaftaran, "id">),
  }));
}
