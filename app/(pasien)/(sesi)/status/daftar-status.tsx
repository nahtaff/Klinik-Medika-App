import { StatusBadge } from "@/components/StatusBadge";
import type { Doctor, Pendaftaran } from "@/lib/firestore";
import { labelTanggal, tanggalWib } from "@/lib/hari";
import { groupJadwalByHari, kalenderPraktik, labelSesi } from "@/lib/jadwal";
import { isFilled } from "@/lib/text";

// Kunjungan aktif terdekat jadi panel utama, sisanya baris
// ringkas. `daftar` sudah urut tanggal terdekat.
export function DaftarStatus({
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
    <div className="flex flex-col gap-6">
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
          <ul className="divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-white px-4 shadow-sm lg:px-6">
            {lainnya.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 py-3.5 text-sm lg:grid-cols-[7rem_12rem_1fr_auto]"
              >
                <span className="font-semibold text-foreground">
                  {p.tanggal && labelTanggal(p.tanggal)}
                </span>
                <span className="col-span-2 text-foreground lg:col-span-1">
                  {dokterDari(p)?.nama}
                </span>
                <span className="col-span-2 min-w-0 wrap-anywhere text-foreground/70 lg:col-span-1">
                  {rincian(p)}
                </span>
                {/* Di bawah lg badge sebaris dengan tanggal. */}
                <span className="col-start-2 row-start-1 lg:contents">
                  <StatusBadge status={p.status} />
                </span>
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
      className="flex flex-col rounded-2xl border border-foreground/10 bg-white p-5 shadow-sm lg:flex-row lg:p-8"
    >
      <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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
          <p className="mt-1 text-sm text-foreground/70 lg:text-base">
            {[dokter?.nama, jam && `praktik ${jam}`].filter(Boolean).join(", ")}
          </p>
        </div>
        {isFilled(p.keluhan) && (
          <p className="max-w-prose text-sm wrap-anywhere text-foreground/70">
            Keluhan: {p.keluhan}
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-foreground/10 pt-4 lg:mt-0 lg:ml-8 lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-center lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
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
