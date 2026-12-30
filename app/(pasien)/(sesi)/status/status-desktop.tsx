import { StatusBadge } from "@/components/StatusBadge";
import type { Doctor, Pendaftaran } from "@/lib/firestore";
import { labelTanggal, tanggalWib } from "@/lib/hari";
import { groupJadwalByHari, kalenderPraktik, labelSesi } from "@/lib/jadwal";
import { isFilled } from "@/lib/text";

// Tampilan mulai lg: kunjungan aktif terdekat jadi panel utama, sisanya baris
// ringkas. `daftar` sudah urut tanggal terdekat.
export function StatusDesktop({
  daftar,
  doctors,
}: {
  daftar: Pendaftaran[];
  doctors: Doctor[];
}) {
  const hariIni = tanggalWib(new Date());
  const berikutnya = daftar.find(
    (p) =>
      (p.tanggal ?? "") >= hariIni &&
      (p.status === "menunggu" || p.status === "dikonfirmasi")
  );
  const lainnya = daftar.filter((p) => p !== berikutnya);
  const dokterDari = (p: Pendaftaran) =>
    doctors.find((d) => d.id === p.dokter_id);

  return (
    <div className="hidden flex-col gap-6 lg:flex">
      {berikutnya && (
        <KunjunganBerikutnya
          pendaftaran={berikutnya}
          dokter={dokterDari(berikutnya)}
        />
      )}

      {lainnya.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            {berikutnya ? "Pendaftaran lainnya" : "Riwayat pendaftaran"}
          </h2>
          <ul className="divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-white px-6 shadow-sm">
            {lainnya.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[7rem_12rem_1fr_auto] items-baseline gap-4 py-3.5 text-sm"
              >
                <span className="font-semibold text-foreground">
                  {p.tanggal && labelTanggal(p.tanggal)}
                </span>
                <span className="text-foreground">{dokterDari(p)?.nama}</span>
                <span className="min-w-0 wrap-anywhere text-foreground/70">
                  {rincian(p)}
                </span>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function KunjunganBerikutnya({
  pendaftaran: p,
  dokter,
}: {
  pendaftaran: Pendaftaran;
  dokter?: Doctor;
}) {
  const jam = jamPraktik(p.tanggal, dokter);
  const antrean = p.status === "dikonfirmasi" ? nomorAntrean(p) : null;

  return (
    <section
      aria-labelledby="kunjungan-berikutnya"
      className="flex items-stretch rounded-2xl border border-foreground/10 bg-white p-8 shadow-sm"
    >
      <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
        <div className="flex items-center gap-3">
          <h2
            id="kunjungan-berikutnya"
            className="text-sm font-medium text-foreground/70"
          >
            Kunjungan berikutnya
          </h2>
          <StatusBadge status={p.status} />
        </div>
        <div>
          <p className="font-heading text-3xl font-bold text-foreground">
            {p.tanggal && labelTanggal(p.tanggal)}
          </p>
          <p className="mt-1 text-base text-foreground/70">
            {[dokter?.nama, jam && `praktik ${jam}`].filter(Boolean).join(", ")}
          </p>
        </div>
        {isFilled(p.keluhan) && (
          <p className="max-w-prose text-sm wrap-anywhere text-foreground/70">
            Keluhan: {p.keluhan}
          </p>
        )}
      </div>

      <div className="ml-8 flex w-64 shrink-0 flex-col justify-center border-l border-foreground/10 pl-8">
        {antrean ? (
          <>
            <p className="text-sm text-foreground/70">Nomor antrean</p>
            <p className="font-heading text-6xl font-bold tabular-nums text-primary">
              {antrean}
            </p>
          </>
        ) : (
          <p className="text-sm text-foreground/70">
            Nomor antrean muncul di sini setelah pendaftaran dikonfirmasi admin
            klinik.
          </p>
        )}
      </div>
    </section>
  );
}

function rincian(p: Pendaftaran): string | null {
  if (p.status === "ditolak" && isFilled(p.alasan_penolakan)) {
    return `Alasan: ${p.alasan_penolakan}`;
  }
  if (p.status === "dikonfirmasi" && nomorAntrean(p)) {
    return `Nomor antrean ${nomorAntrean(p)}`;
  }
  return isFilled(p.keluhan) ? `Keluhan: ${p.keluhan}` : null;
}

function nomorAntrean(p: Pendaftaran): string | null {
  return p.nomor_antrean != null
    ? String(p.nomor_antrean).padStart(2, "0")
    : null;
}

// Jam praktik pada tanggal kunjungan; kosong kalau dokter tutup/berhalangan.
function jamPraktik(tanggal?: string, dokter?: Doctor): string {
  if (!tanggal || !dokter) return "";
  const [hari] = kalenderPraktik(
    groupJadwalByHari(dokter.jadwal_praktik),
    dokter.tanggal_berhalangan,
    new Date(`${tanggal}T00:00:00+07:00`),
    1
  );
  return hari.status === "tersedia" ? labelSesi(hari.sesi) : "";
}
