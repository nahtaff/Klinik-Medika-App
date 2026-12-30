import type { Faq } from "@/lib/faq";
import { ChevronDownIcon } from "@/components/icons";

// Native <details>: buka/tutup tanpa state React, jalan tanpa JavaScript, dan
// jawaban yang tertutup tetap bisa ditemukan lewat "Cari di halaman".
// Chevron di depan teks (bukan di ujung kanan) supaya mudah dikaitkan dengan
// pertanyaannya, terutama bagi pengguna kaca pembesar layar.
export function FaqItem({
  faq,
  besarDiDesktop = false,
}: {
  faq: Faq;
  // Halaman FAQ: ukuran baca 16px mulai lg; cuplikan di Beranda tetap 14px.
  besarDiDesktop?: boolean;
}) {
  const ukuran = besarDiDesktop ? "lg:text-base" : "";
  return (
    <details className="group">
      <summary
        className={`flex cursor-pointer list-none items-start gap-2 py-3 text-sm font-medium text-foreground lg:hover:text-primary [&::-webkit-details-marker]:hidden ${ukuran}`}
      >
        <ChevronDownIcon
          className={`mt-0.5 -rotate-90 text-foreground/50 group-open:rotate-0 motion-safe:transition-transform lg:group-open:text-primary ${
            besarDiDesktop ? "lg:mt-1" : ""
          }`}
        />
        {faq.pertanyaan}
      </summary>
      <div
        className={`whitespace-pre-line pb-3 pl-6 text-sm leading-6 text-foreground/70 lg:max-w-[65ch] ${
          besarDiDesktop ? "lg:pb-4 lg:text-base lg:leading-7" : ""
        }`}
      >
        {faq.jawaban}
      </div>
    </details>
  );
}
