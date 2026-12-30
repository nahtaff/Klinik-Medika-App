import {
  HARI_LABEL,
  hariKey,
  normalizeHari,
  tanggalWib,
  type Hari,
} from "@/lib/hari";

export interface JadwalEntry {
  hari?: string;
  jam_mulai?: string;
  jam_selesai?: string;
}

export interface Sesi {
  jam_mulai: string;
  jam_selesai: string;
}

// Satu hari bisa punya beberapa sesi (mis. pagi & sore), jadi tiap hari
// menampung daftar sesi, urut sesuai data. Entri tidak lengkap atau dengan
// nama hari yang tidak dikenal dilewati, bukan bikin crash.
export function groupJadwalByHari(
  entries: (JadwalEntry | null | undefined)[] | undefined
): Map<Hari, Sesi[]> {
  const byHari = new Map<Hari, Sesi[]>();
  for (const entry of entries ?? []) {
    const hari = normalizeHari(entry?.hari ?? "");
    const jam_mulai = entry?.jam_mulai?.trim();
    const jam_selesai = entry?.jam_selesai?.trim();
    if (!hari || !jam_mulai || !jam_selesai) continue;

    const sesi = byHari.get(hari) ?? [];
    sesi.push({ jam_mulai, jam_selesai });
    byHari.set(hari, sesi);
  }
  return byHari;
}

// "08:00 - 12:00, 16:00 - 20:00"
export function labelSesi(sesi: Sesi[]): string {
  return sesi.map((s) => `${s.jam_mulai} - ${s.jam_selesai}`).join(", ");
}

export type StatusTanggal = "tersedia" | "tutup" | "berhalangan";

export interface HariKalender {
  tanggal: string; // "YYYY-MM-DD" WIB
  hari: Hari;
  sesi: Sesi[];
  status: StatusTanggal;
}

// FR-07: tanggal yang boleh dipilih hanya yang berstatus Tersedia. Dipakai
// pilihan tanggal di Daftar dan divalidasi ulang di server.
export function validasiTanggalPraktik(
  kalender: HariKalender[],
  tanggal: string
): { ok: true } | { ok: false; pesan: string } {
  const hari = kalender.find((k) => k.tanggal === tanggal);
  if (!hari) {
    return {
      ok: false,
      pesan: "Tanggal di luar 14 hari ke depan. Pilih tanggal praktik lain.",
    };
  }
  if (hari.status === "tutup") {
    return { ok: false, pesan: "Dokter tidak praktik pada tanggal itu." };
  }
  if (hari.status === "berhalangan") {
    return { ok: false, pesan: "Dokter berhalangan pada tanggal itu." };
  }
  return { ok: true };
}

// FR-11: jadwal diketik admin lewat panel, jadi bentuknya divalidasi di server
// sebelum disimpan. Hasilnya entri rapi {hari, jam_mulai, jam_selesai} dengan
// nama hari berhuruf kapital seperti data lama di Console.
const JAM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validasiJadwalPraktik(
  entries: JadwalEntry[] | undefined
): { ok: true; jadwal: Required<JadwalEntry>[] } | { ok: false; pesan: string } {
  const jadwal: Required<JadwalEntry>[] = [];
  for (const [index, entry] of (entries ?? []).entries()) {
    const nomor = index + 1;
    const hari = normalizeHari(entry?.hari ?? "");
    const jam_mulai = entry?.jam_mulai?.trim() ?? "";
    const jam_selesai = entry?.jam_selesai?.trim() ?? "";

    if (!hari) {
      return { ok: false, pesan: `Jadwal ke-${nomor}: pilih hari praktik.` };
    }
    if (!JAM.test(jam_mulai) || !JAM.test(jam_selesai)) {
      return {
        ok: false,
        pesan: `Jadwal ke-${nomor}: jam harus format HH:MM (00:00–23:59).`,
      };
    }
    if (jam_selesai <= jam_mulai) {
      return {
        ok: false,
        pesan: `Jadwal ke-${nomor}: jam selesai harus setelah jam mulai.`,
      };
    }
    jadwal.push({
      hari: HARI_LABEL[hari],
      jam_mulai,
      jam_selesai,
    });
  }
  return { ok: true, jadwal };
}

// FR-03: status tiap tanggal mulai `mulai` (WIB). Hari tanpa jadwal praktik =
// Tutup; hari praktik yang ditandai admin = Berhalangan. Dipakai halaman
// Jadwal, pilihan tanggal di Daftar, dan validasi pendaftaran di server.
export function kalenderPraktik(
  jadwalByHari: Map<Hari, Sesi[]>,
  berhalangan: string[] | undefined,
  mulai: Date,
  jumlahHari = 14
): HariKalender[] {
  const libur = new Set(berhalangan ?? []);
  return Array.from({ length: jumlahHari }, (_, i) => {
    // WIB tanpa DST: tiap hari tepat 24 jam.
    const date = new Date(mulai.getTime() + i * 86_400_000);
    const tanggal = tanggalWib(date);
    const hari = hariKey(date);
    const sesi = jadwalByHari.get(hari) ?? [];
    const status: StatusTanggal =
      sesi.length === 0 ? "tutup" : libur.has(tanggal) ? "berhalangan" : "tersedia";
    return { tanggal, hari, sesi, status };
  });
}
