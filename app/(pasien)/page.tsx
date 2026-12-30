import Image from "next/image";
import Link from "next/link";
import {
  loadContactInfo,
  loadServices,
  type ContactInfo,
  type Service,
} from "@/lib/firestore";
import { HARI_LABEL, HARI_URUTAN, mapByHari, statusHariIni } from "@/lib/hari";
import { buildMapsLink } from "@/lib/maps";
import { isFilled } from "@/lib/text";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Card } from "@/components/Card";
import { StatusHariIni } from "@/components/HariIni";
import { EmptyState } from "@/components/StatusStates";
import { InstallAppCard } from "@/components/InstallAppCard";
import { KreditFoto } from "@/components/KreditFoto";
import fotoMeja from "@/app/_foto/meja-dokter.webp";
import {
  CalendarIcon,
  CheckIcon,
  ClipboardPlusIcon,
  ClockIcon,
  ContactBookIcon,
  MapPinIcon,
  PhoneIcon,
  QuestionMarkIcon,
  StethoscopeIcon,
  WhatsAppIcon,
} from "@/components/icons";

// FR-01: Beranda hanya ringkasan; daftar lengkap di /layanan.
// Mulai lg kartunya sejajar dengan Jam Operasional yang tinggi, jadi muat 6.
const RINGKASAN_LAYANAN = 4;
const RINGKASAN_LAYANAN_LG = 6;

// Gambar 4.3. Daftar tanpa prefetch: chunk-nya memuat firebase/auth.
const AKSES_CEPAT = [
  { href: "/jadwal", label: "Jadwal Dokter", icon: CalendarIcon },
  {
    href: "/daftar",
    label: "Daftar Kunjungan",
    icon: ClipboardPlusIcon,
    prefetch: false as const,
    note: "Perlu masuk",
  },
  { href: "/faq", label: "FAQ Klinik", icon: QuestionMarkIcon },
  { href: "/layanan", label: "Layanan", icon: StethoscopeIcon },
];

// Server Component; revalidasi ISR diatur sekali di app/layout.tsx.
export default async function Home() {
  const [info, services] = await Promise.all([
    loadContactInfo(),
    loadServices(),
  ]);
  const namaKlinik = isFilled(info?.nama_klinik)
    ? info.nama_klinik
    : "Informasi Klinik";

  // Lebar konten (NFR-02): mobile <640px tetap ramping seperti semula
  // (max-w-md / sm:max-w-lg), melebar di tablet (md:max-w-2xl). Di desktop
  // halaman berkolom dan TopBar memakai lg:max-w-7xl; halaman satu kolom
  // (Masuk, FAQ, detail layanan) berhenti di lg:max-w-3xl supaya baris tidak
  // terlalu panjang.
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary lg:text-4xl">
            {namaKlinik}
          </h1>
          <StatusHariIni
            jamOperasional={info?.jam_operasional}
            awal={statusHariIni(info?.jam_operasional)}
          />
          <div className="mt-6 hidden gap-3 lg:flex">
            <Link
              href="/daftar"
              prefetch={false}
              className="rounded-full border border-primary bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Daftar Kunjungan
            </Link>
            <Link
              href="/jadwal"
              className="rounded-full border border-primary/40 px-5 py-2.5 text-sm font-semibold text-primary hover:border-primary"
            >
              Lihat Jadwal
            </Link>
          </div>
        </div>
        {/* Lazy + display:none: di ponsel fotonya tidak ikut diunduh. */}
        <figure className="hidden lg:block">
          <Image
            src={fotoMeja}
            alt=""
            sizes="600px"
            className="h-72 w-full rounded-2xl object-cover"
          />
          <figcaption>
            <KreditFoto />
          </figcaption>
        </figure>
      </header>

      {info || services.length > 0 ? (
        <InfoContent info={info ?? {}} services={services} />
      ) : (
        <EmptyState message="Informasi klinik belum tersedia." />
      )}

      <section aria-labelledby="akses-cepat">
        <h2
          id="akses-cepat"
          className="mb-3 font-heading text-sm font-semibold text-foreground"
        >
          Akses Cepat
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {AKSES_CEPAT.map(({ href, label, icon: Icon, prefetch, note }) => (
            <li key={href}>
              <Link
                href={href}
                prefetch={prefetch}
                className="flex h-full flex-col gap-2 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm hover:border-primary/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {label}
                </span>
                {note && (
                  <span className="text-xs text-foreground/60">{note}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <InstallAppCard />
    </main>
  );
}

function InfoContent({
  info,
  services,
}: {
  info: ContactInfo;
  services: Service[];
}) {
  const jamByHari = mapByHari(info.jam_operasional);
  const jamEntries = HARI_URUTAN.filter((hari) => jamByHari.has(hari)).map(
    (hari) => ({ hari, label: HARI_LABEL[hari], jam: jamByHari.get(hari)! })
  );

  const hasAlamat = isFilled(info.alamat);
  const mapsLink = buildMapsLink(info);
  const hasLokasi = hasAlamat || mapsLink !== null;
  const hasTelepon = isFilled(info.nomor_telepon);
  const hasWhatsapp = isFilled(info.nomor_whatsapp);
  const hasKontak = hasTelepon || hasWhatsapp;
  const hasJadwal = jamEntries.length > 0;
  const hasLayanan = services.length > 0;

  if (!hasLokasi && !hasKontak && !hasJadwal && !hasLayanan) {
    return <EmptyState message="Detail klinik belum dilengkapi." />;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))]">
      {/* Mulai lg: Alamat dan Kontak yang pendek berbagi satu kolom. */}
      {(hasLokasi || hasKontak) && (
        <div className="contents lg:flex lg:flex-col lg:gap-4 lg:[&>:last-child]:flex-1">
          {hasLokasi && (
            <Card title="Alamat" icon={<MapPinIcon />} headingLevel={2}>
              {hasAlamat && (
                <p className="text-sm leading-6 text-foreground/80">
                  {info.alamat}
                </p>
              )}
              {mapsLink && (
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Buka di Google Maps
                </a>
              )}
            </Card>
          )}

          {hasKontak && (
            <Card title="Kontak" icon={<ContactBookIcon />} headingLevel={2}>
              <div className="flex flex-col gap-3 lg:gap-1">
                {hasTelepon && (
                  <a
                    href={`tel:${info.nomor_telepon!.replace(/[^\d+]/g, "")}`}
                    className="flex min-h-11 items-center gap-2 text-sm text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <PhoneIcon />
                    </span>
                    {info.nomor_telepon}
                  </a>
                )}
                {hasWhatsapp && (
                  <a
                    href={buildWhatsAppLink(info.nomor_whatsapp!)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center gap-2 text-sm text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-whatsapp/10 text-whatsapp">
                      <WhatsAppIcon />
                    </span>
                    {info.nomor_whatsapp} (WhatsApp)
                  </a>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {hasJadwal && (
        <Card title="Jam Operasional" icon={<ClockIcon />} headingLevel={2}>
          <ul className="flex flex-col divide-y divide-foreground/10">
            {jamEntries.map(({ hari, label, jam }) => (
              <li
                key={hari}
                className="flex items-center justify-between py-2 text-sm"
              >
                <span className="text-foreground/70">{label}</span>
                <span className="font-medium text-foreground">{jam}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {hasLayanan && (
        <Card title="Layanan" icon={<StethoscopeIcon />} headingLevel={2}>
          <ul className="flex flex-col gap-2.5 lg:gap-0 lg:divide-y lg:divide-foreground/10">
            {services.slice(0, RINGKASAN_LAYANAN_LG).map((service, index) => (
              <li
                key={service.id}
                className={`lg:py-2 ${index < RINGKASAN_LAYANAN ? "" : "hidden lg:block"}`}
              >
                <Link
                  href={`/layanan/${service.id}`}
                  className="flex items-start gap-2 text-sm text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
                >
                  <span className="mt-0.5 text-primary">
                    <CheckIcon className="h-4 w-4" />
                  </span>
                  {service.nama}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/layanan"
            className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Lihat semua layanan
          </Link>
        </Card>
      )}
    </div>
  );
}

