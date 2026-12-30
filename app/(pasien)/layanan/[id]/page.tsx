import Link from "next/link";
import { notFound } from "next/navigation";
import {
  loadContactInfo,
  loadDoctors,
  loadService,
  loadServices,
  type ContactInfo,
  type Doctor,
  type Service,
} from "@/lib/firestore";
import { statusHariIni } from "@/lib/hari";
import { groupJadwalByHari, kalenderPraktik } from "@/lib/jadwal";
import { isFilled } from "@/lib/text";
import { BadgeHariIni, StatusHariIni } from "@/components/HariIni";
import { IkonLayanan } from "@/components/IkonLayanan";
import { ChevronDownIcon } from "@/components/icons";

// Array kosong = tiap detail dibuat saat pertama dibuka lalu di-cache (ISR),
// jadi layanan baru dari admin langsung punya halaman tanpa build ulang.
export async function generateStaticParams() {
  return [];
}

export default async function DetailLayananPage(
  props: PageProps<"/layanan/[id]">
) {
  const { id } = await props.params;
  const [service, services, doctors, contact] = await Promise.all([
    loadService(id),
    loadServices(),
    loadDoctors(),
    loadContactInfo(),
  ]);
  if (!service) notFound();

  const hasDeskripsi = isFilled(service.deskripsi);
  const hasKeterangan = isFilled(service.keterangan);
  const lainnya = services.filter((s) => s.id !== id);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header className="lg:flex lg:flex-col-reverse lg:items-start">
        <div className="flex items-center gap-3">
          <IkonLayanan nama={service.nama} />
          <h1 className="font-heading text-2xl font-bold text-primary">
            {service.nama}
          </h1>
        </div>
        <Link
          href="/layanan"
          className="mt-1 inline-flex min-h-11 lg:mt-0 items-center text-sm text-foreground/60 underline-offset-4 hover:text-primary hover:underline"
        >
          ← Kembali ke daftar layanan
        </Link>
      </header>

      {/* Mulai lg: isi layanan di kiri, info kunjungan di kanan. */}
      <div className="contents lg:grid lg:grid-cols-[3fr_2fr] lg:gap-6">
        {hasDeskripsi || hasKeterangan ? (
          <dl className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:gap-6 lg:p-8">
            {hasDeskripsi && (
              <div className="flex flex-col gap-0.5">
                <dt className="text-sm font-medium text-foreground/60">
                  Deskripsi
                </dt>
                <dd className="whitespace-pre-line text-sm leading-6 text-foreground/85 lg:max-w-prose lg:text-base lg:leading-7">
                  {service.deskripsi}
                </dd>
              </div>
            )}
            {hasKeterangan && (
              <div className="flex flex-col gap-0.5">
                <dt className="text-sm font-medium text-foreground/60">
                  Keterangan
                </dt>
                <dd className="whitespace-pre-line text-sm leading-6 text-foreground/85 lg:max-w-prose lg:text-base lg:leading-7">
                  {service.keterangan}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="rounded-2xl border border-foreground/10 bg-white p-4 text-sm text-foreground/70 shadow-sm lg:p-8 lg:text-base">
            Penjelasan layanan ini belum tersedia.
          </p>
        )}

        <PanelKunjungan doctors={doctors} contact={contact} />
      </div>

      {lainnya.length > 0 && <LayananLainnya services={lainnya} />}
    </main>
  );
}

function PanelKunjungan({
  doctors,
  contact,
}: {
  doctors: Doctor[];
  contact: ContactInfo | null;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:gap-5 lg:p-8">
      <div>
        <h2 className="font-heading text-sm font-semibold text-foreground lg:text-lg">
          Kunjungan
        </h2>
        <StatusHariIni
          jamOperasional={contact?.jam_operasional}
          awal={statusHariIni(contact?.jam_operasional)}
        />
      </div>

      {doctors.length > 0 && (
        <ul className="flex flex-col gap-3">
          {doctors.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm text-foreground"
            >
              {d.nama ?? "Dokter"}
              <BadgeHariIni
                jadwal={d.jadwal_praktik}
                berhalangan={d.tanggal_berhalangan}
                awal={kalenderPraktik(
                  groupJadwalByHari(d.jadwal_praktik),
                  d.tanggal_berhalangan,
                  new Date()
                )}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap gap-3">
        <Link
          href="/daftar"
          prefetch={false}
          className="flex-1 rounded-full border border-primary bg-primary px-5 py-2.5 text-center text-sm font-semibold whitespace-nowrap text-primary-foreground lg:flex-none"
        >
          Daftar Kunjungan
        </Link>
        <Link
          href="/jadwal"
          className="flex-1 rounded-full border border-primary/40 px-5 py-2.5 text-center text-sm font-semibold whitespace-nowrap text-primary lg:flex-none"
        >
          Lihat Jadwal
        </Link>
      </div>
    </section>
  );
}

function LayananLainnya({ services }: { services: Service[] }) {
  return (
    <section className="mt-3 hidden lg:block">
      <h2 className="font-heading text-lg font-semibold text-foreground">
        Layanan lainnya
      </h2>
      <ul className="mt-2 grid grid-cols-2 gap-x-12 xl:grid-cols-3">
        {services.map((s) => (
          <li key={s.id} className="border-b border-foreground/10">
            <Link
              href={`/layanan/${s.id}`}
              className="flex items-center justify-between gap-3 py-3.5 text-sm font-medium text-foreground hover:text-primary"
            >
              {s.nama}
              <ChevronDownIcon className="-rotate-90 text-foreground/50" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
