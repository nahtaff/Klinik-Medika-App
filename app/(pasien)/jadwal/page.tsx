import Image from "next/image";
import Link from "next/link";
import { loadDoctors, type Doctor } from "@/lib/firestore";
import { HARI_LABEL, HARI_URUTAN } from "@/lib/hari";
import { groupJadwalByHari, kalenderPraktik } from "@/lib/jadwal";
import { isFilled } from "@/lib/text";
import { Card } from "@/components/Card";
import {
  AvailabilityBadge,
  BadgeHariIni,
  DaftarTanggal,
} from "@/components/HariIni";
import { EmptyState } from "@/components/StatusStates";
import { CalendarIcon, ClockIcon } from "@/components/icons";
import { KreditFoto } from "@/components/KreditFoto";
import fotoStetoskop from "@/app/_foto/stetoskop.webp";

function daySeparatorClass(index: number): string {
  // Dua kolom di md, satu kolom mulai lg (baris kedua ikut bergaris).
  if (index === 0) return "";
  return `border-foreground/10 ${index === 1 ? "lg:border-t" : "md:border-t"}`;
}

// FR-03. Server Component; revalidasi ISR diatur sekali di app/layout.tsx.
export default async function JadwalDokter() {
  const doctors = await loadDoctors();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Jadwal Dokter
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Jadwal praktik dan ketersediaan dokter.
        </p>
      </header>

      {doctors.length > 0 ? (
        <>
          {doctors.map((doctor) => (
            <JadwalContent key={doctor.id} doctor={doctor} />
          ))}
          {/* K9: pendaftaran lewat aplikasi; tombol WA mengambang tetap ada.
              Mulai lg tombolnya ada di kartu profil dokter. */}
          <Link
            href="/daftar"
            prefetch={false}
            className="rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground lg:hidden"
          >
            Daftar Kunjungan
          </Link>
          {doctors.some((doctor) => !isFilled(doctor.foto_url)) && (
            <KreditFoto />
          )}
        </>
      ) : (
        <EmptyState message="Data dokter belum tersedia." />
      )}
    </main>
  );
}

function JadwalContent({ doctor }: { doctor: Doctor }) {
  const hasNama = isFilled(doctor.nama);
  const hasSpesialisasi = isFilled(doctor.spesialisasi);
  const hasFoto = isFilled(doctor.foto_url);

  const jadwalByHari = groupJadwalByHari(doctor.jadwal_praktik);
  const hasJadwalData = jadwalByHari.size > 0;
  // Nilai awal dari server; komponen klien menghitung ulang dengan jam perangkat.
  const kalender = {
    jadwal: doctor.jadwal_praktik,
    berhalangan: doctor.tanggal_berhalangan,
    awal: kalenderPraktik(jadwalByHari, doctor.tanggal_berhalangan, new Date()),
  };

  if (!hasNama && !hasSpesialisasi && !hasFoto && !hasJadwalData) {
    return <EmptyState message="Data dokter belum dilengkapi." />;
  }

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
      <div className="flex flex-col gap-4">
        <section className="rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-4">
            {hasFoto ? (
              // eslint-disable-next-line @next/next/no-img-element -- foto_url berasal dari Firebase Storage, domain tidak diketahui di build time
              <img
                src={doctor.foto_url}
                alt={hasNama ? doctor.nama : "Foto dokter"}
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
            ) : (
              // Ilustrasi tanpa wajah: jangan pasang wajah orang lain di atas
              // nama dokter. Hilang sendiri begitu foto_url diisi.
              <Image
                src={fotoStetoskop}
                alt=""
                sizes="64px"
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              {hasNama && (
                <h2 className="truncate font-heading text-lg font-bold text-foreground">
                  {doctor.nama}
                </h2>
              )}
              {hasSpesialisasi && (
                <p className="truncate text-sm text-foreground/60">
                  {doctor.spesialisasi}
                </p>
              )}
            </div>
          </div>

          {hasJadwalData && (
            <div className="mt-3 lg:flex lg:items-center lg:justify-between">
              <BadgeHariIni {...kalender} />
              <Link
                href="/daftar"
                prefetch={false}
                className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground lg:block"
              >
                Daftar Kunjungan
              </Link>
            </div>
          )}
        </section>

        <Card title="Jadwal Praktik" icon={<ClockIcon />}>
          {hasJadwalData ? (
            <ul className="grid gap-x-6 divide-y divide-foreground/10 md:grid-cols-2 md:divide-y-0 lg:grid-cols-1">
              {HARI_URUTAN.map((hari, index) => {
                const sesi = jadwalByHari.get(hari);
                return (
                  <li
                    key={hari}
                    className={`flex items-center justify-between gap-2 py-2 text-sm ${daySeparatorClass(index)}`}
                  >
                    <span className="text-foreground/70">
                      {HARI_LABEL[hari]}
                    </span>
                    <div className="flex items-center gap-2">
                      {sesi && (
                        <span className="flex flex-col text-right font-medium text-foreground">
                          {sesi.map(({ jam_mulai, jam_selesai }, i) => (
                            <span key={i}>
                              {jam_mulai} - {jam_selesai}
                            </span>
                          ))}
                        </span>
                      )}
                      <AvailabilityBadge
                        available={Boolean(sesi)}
                        label={sesi ? "Tersedia" : "Tutup"}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-2 text-center text-sm text-foreground/60">
              Jadwal praktik belum tersedia.
            </p>
          )}
        </Card>
      </div>

      {hasJadwalData && (
        <Card title="14 Hari ke Depan" icon={<CalendarIcon />}>
          <DaftarTanggal {...kalender} />
        </Card>
      )}
    </div>
  );
}
