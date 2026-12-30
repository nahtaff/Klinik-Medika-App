import Link from "next/link";
import { loadServices } from "@/lib/firestore";
import { isFilled } from "@/lib/text";
import { EmptyState } from "@/components/StatusStates";
import { IkonLayanan } from "@/components/IkonLayanan";
import { ChevronDownIcon } from "@/components/icons";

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
                className="flex h-full items-center gap-3 lg:items-start rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm hover:border-primary/40"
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
                  {isFilled(service.keterangan) && (
                    <p className="mt-2 hidden text-xs font-medium text-foreground/70 lg:line-clamp-2">
                      {service.keterangan}
                    </p>
                  )}
                </div>
                <ChevronDownIcon className="-rotate-90 text-foreground/50 lg:self-center" />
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
