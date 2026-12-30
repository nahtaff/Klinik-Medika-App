import Image from "next/image";
import Link from "next/link";
import {
  loadContactInfo,
  loadFaqs,
  loadServices,
  type ContactInfo,
  type Service,
} from "@/lib/firestore";
import { ringkasFaq, type Faq } from "@/lib/faq";
import {
  HARI_LABEL,
  HARI_URUTAN,
  hariIniKey,
  mapByHari,
  statusHariIni,
} from "@/lib/hari";
import { buildMapsLink } from "@/lib/maps";
import { isFilled } from "@/lib/text";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Card } from "@/components/Card";
import { FaqItem } from "@/components/FaqItem";
import { DaftarJam, StatusHariIni } from "@/components/HariIni";
import { EmptyState } from "@/components/StatusStates";
import { InstallAppCard } from "@/components/InstallAppCard";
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
// Mulai lg kolomnya sejajar dengan Jam Operasional yang tinggi, jadi muat 6.
const RINGKASAN_LAYANAN = 4;
const RINGKASAN_LAYANAN_LG = 6;
const RINGKASAN_FAQ = 3; // cuplikan; selebihnya di /faq

// Gambar 4.3, hanya di bawah lg: di desktop semuanya sudah terjangkau dari
// header, banner, dan panel info. Daftar tanpa prefetch: chunk-nya memuat firebase/auth.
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
  const [info, services, faqs] = await Promise.all([
    loadContactInfo(),
    loadServices(),
    loadFaqs(),
  ]);
  const namaKlinik = isFilled(info?.nama_klinik)
    ? info.nama_klinik
    : "Informasi Klinik";

  // Lebar konten (NFR-02): mobile <640px tetap ramping seperti semula
  // (max-w-md / sm:max-w-lg), melebar di tablet (md:max-w-2xl). Di desktop
  // halaman berkolom dan TopBar memakai lg:max-w-7xl; halaman satu kolom
  // (Masuk, detail layanan) berhenti di lg:max-w-3xl supaya baris tidak
  // terlalu panjang.
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header className="relative overflow-hidden rounded-2xl border border-foreground/10 bg-white px-4 pt-36 pb-5 lg:bg-transparent lg:px-8 lg:py-20">
        {/* Di bawah lg foto ada di atas tulisan; mulai lg foto memenuhi banner
            dan lapisan putih di kiri menjaga kontras tulisan. */}
        <Image
          src={fotoMeja}
          alt=""
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1024px) 1232px, (min-width: 768px) 624px, 100vw"
          className="absolute inset-x-0 top-0 h-40 w-full object-cover object-right lg:inset-0 lg:h-full lg:object-center"
        />
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-t from-white to-transparent to-50% lg:hidden" />
        <div className="absolute inset-0 hidden bg-linear-to-r from-white from-35% via-white/80 via-55% to-transparent to-80% lg:block" />
        <div className="relative">
          <h1 className="font-heading text-2xl font-bold text-primary lg:text-4xl">
            {namaKlinik}
          </h1>
          <StatusHariIni
            jamOperasional={info?.jam_operasional}
            awal={statusHariIni(info?.jam_operasional)}
          />
          <div className="mt-4 flex gap-3 lg:mt-6">
            <Link
              href="/daftar"
              prefetch={false}
              className="flex-1 rounded-full border border-primary bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-foreground lg:flex-none"
            >
              Daftar Kunjungan
            </Link>
            <Link
              href="/jadwal"
              className="hidden rounded-full border border-primary/40 px-5 py-2.5 text-sm font-semibold text-primary hover:border-primary lg:block"
            >
              Lihat Jadwal
            </Link>
          </div>
        </div>
      </header>

      {info || services.length > 0 ? (
        <InfoContent info={info ?? {}} services={services} />
      ) : (
        <EmptyState message="Informasi klinik belum tersedia." />
      )}

      <section aria-labelledby="akses-cepat" className="lg:hidden">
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

      {faqs.length > 0 && <FaqRingkas faqs={ringkasFaq(faqs, RINGKASAN_FAQ)} />}

      <InstallAppCard />
    </main>
  );
}

// Khusus desktop; di bawah lg FAQ dibuka dari Akses Cepat. Kolomnya mengikuti
// panel info di atasnya (1/3 dan 2/3).
function FaqRingkas({ faqs }: { faqs: Faq[] }) {
  return (
    <section
      aria-labelledby="faq-beranda"
      className="hidden rounded-2xl border border-foreground/10 bg-white py-8 lg:grid lg:grid-cols-3"
    >
      <div className="px-8">
        <h2
          id="faq-beranda"
          className="font-heading text-lg font-semibold text-foreground"
        >
          Pertanyaan yang sering diajukan
        </h2>
        <p className="mt-2 text-sm leading-6 text-foreground/70">
          Klik pertanyaan untuk melihat jawabannya.
        </p>
        <Link
          href="/faq"
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Lihat semua FAQ
        </Link>
      </div>
      <div className="col-span-2 -my-3 divide-y divide-foreground/10 px-8">
        {faqs.map((faq) => (
          <FaqItem key={faq.id} faq={faq} />
        ))}
      </div>
    </section>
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
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] lg:gap-0 lg:rounded-2xl lg:border lg:border-foreground/10 lg:bg-white lg:py-8 lg:[&>*]:px-8 lg:[&>*+*]:border-l!">
      {/* Mulai lg satu panel tiga kolom; Alamat dan Kontak berbagi kolom. */}
      {(hasLokasi || hasKontak) && (
        <div className="contents lg:flex lg:flex-col lg:gap-7">
          {hasLokasi && (
            <Card title="Alamat" icon={<MapPinIcon />} headingLevel={2} polosDiDesktop>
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
            <Card title="Kontak" icon={<ContactBookIcon />} headingLevel={2} polosDiDesktop>
              <div className="flex flex-col gap-3 lg:-my-2 lg:gap-0">
                {hasTelepon && (
                  <a
                    href={`tel:${info.nomor_telepon!.replace(/[^\d+]/g, "")}`}
                    className="flex min-h-11 items-center gap-2 text-sm text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary lg:w-4 lg:bg-transparent">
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
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-whatsapp/10 text-whatsapp lg:w-4 lg:bg-transparent">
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
        <Card title="Jam Operasional" icon={<ClockIcon />} headingLevel={2} polosDiDesktop>
          <DaftarJam entries={jamEntries} awal={hariIniKey()} />
        </Card>
      )}

      {hasLayanan && (
        <Card title="Layanan" icon={<StethoscopeIcon />} headingLevel={2} polosDiDesktop>
          <ul className="flex flex-col gap-2.5 lg:gap-0">
            {services.slice(0, RINGKASAN_LAYANAN_LG).map((service, index) => (
              <li
                key={service.id}
                className={`lg:py-1.5 ${index < RINGKASAN_LAYANAN ? "" : "hidden lg:block"}`}
              >
                <Link
                  href={`/layanan/${service.id}`}
                  className="flex items-start gap-2 text-sm text-foreground/80 underline-offset-4 lg:gap-3 hover:text-primary hover:underline"
                >
                  <span className="mt-0.5 text-primary lg:hidden">
                    <CheckIcon className="h-4 w-4" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-[7px] hidden h-1.5 w-1.5 shrink-0 rounded-full bg-primary lg:block"
                  />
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

