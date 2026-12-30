import Link from "next/link";
import { loadServices } from "@/lib/firestore";
import { isFilled } from "@/lib/text";
import { EmptyState } from "@/components/StatusStates";
import {
  ChevronDownIcon,
  ClipboardPlusIcon,
  DocumentIcon,
  DropletIcon,
  PillIcon,
  PulseIcon,
  StethoscopeIcon,
} from "@/components/icons";

// Ikon ditebak dari nama karena layanan tidak menyimpan ikon. Yang pertama
// cocok dipakai; layanan baru yang tidak dikenali mendapat stetoskop.
const IKON_LAYANAN = [
  { pola: /tekanan darah|tensi|jantung/i, icon: PulseIcon },
  { pola: /gula|darah|kolesterol/i, icon: DropletIcon },
  { pola: /surat/i, icon: DocumentIcon },
  { pola: /obat/i, icon: PillIcon },
  { pola: /pemeriksaan/i, icon: ClipboardPlusIcon },
];

function IkonLayanan({ nama = "" }: { nama?: string }) {
  const Icon =
    IKON_LAYANAN.find(({ pola }) => pola.test(nama))?.icon ?? StethoscopeIcon;
  return (
    <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary lg:flex">
      <Icon className="h-5 w-5" />
    </span>
  );
}

// FR-02. Server Component; revalidasi ISR diatur sekali di app/layout.tsx.
export default async function LayananPage() {
  const services = await loadServices();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Layanan Klinik
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Layanan yang tersedia di klinik ini.
        </p>
      </header>

      {services.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <li key={service.id}>
              <Link
                href={`/layanan/${service.id}`}
                className="flex h-full items-center gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm hover:border-primary/40"
              >
                <IkonLayanan nama={service.nama} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-sm font-semibold text-foreground">
                    {service.nama}
                  </h2>
                  {isFilled(service.deskripsi) && (
                    <p className="mt-1 line-clamp-2 text-sm text-foreground/60">
                      {service.deskripsi}
                    </p>
                  )}
                </div>
                <ChevronDownIcon className="-rotate-90 text-foreground/50" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState message="Belum ada layanan tersedia." />
      )}
    </main>
  );
}
