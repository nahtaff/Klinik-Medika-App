import Link from "next/link";
import { notFound } from "next/navigation";
import { loadService } from "@/lib/firestore";
import { isFilled } from "@/lib/text";

// Array kosong = tiap detail dibuat saat pertama dibuka lalu di-cache (ISR),
// jadi layanan baru dari admin langsung punya halaman tanpa build ulang.
export async function generateStaticParams() {
  return [];
}

export default async function DetailLayananPage(
  props: PageProps<"/layanan/[id]">
) {
  const { id } = await props.params;
  const service = await loadService(id);
  if (!service) notFound();

  const hasDeskripsi = isFilled(service.deskripsi);
  const hasKeterangan = isFilled(service.keterangan);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          {service.nama}
        </h1>
        <Link
          href="/layanan"
          className="mt-1 inline-flex min-h-11 items-center text-sm text-foreground/60 underline-offset-4 hover:text-primary hover:underline"
        >
          ← Kembali ke daftar layanan
        </Link>
      </header>

      {(hasDeskripsi || hasKeterangan) && (
        <dl className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
          {hasDeskripsi && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-foreground/60">
                Deskripsi
              </dt>
              <dd className="whitespace-pre-line text-sm leading-6 text-foreground/85">
                {service.deskripsi}
              </dd>
            </div>
          )}
          {hasKeterangan && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-foreground/60">
                Keterangan
              </dt>
              <dd className="whitespace-pre-line text-sm leading-6 text-foreground/85">
                {service.keterangan}
              </dd>
            </div>
          )}
        </dl>
      )}

      <Link
        href="/daftar"
        prefetch={false}
        className="rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground"
      >
        Daftar Kunjungan
      </Link>
    </main>
  );
}
