import type { Pendaftaran } from "@/lib/firestore";

// Tanggal dulu, baru nomor antrean: antrean mulai lagi dari 01 tiap tanggal.
// Yang belum bernomor (menunggu, ditolak) jatuh ke urutan nama.
export function urutkanPendaftaran(list: Pendaftaran[]): Pendaftaran[] {
  return [...list].sort(
    (a, b) =>
      (a.tanggal ?? "").localeCompare(b.tanggal ?? "") ||
      (a.nomor_antrean ?? 0) - (b.nomor_antrean ?? 0) ||
      (a.nama_pasien ?? "").localeCompare(b.nama_pasien ?? "")
  );
}
