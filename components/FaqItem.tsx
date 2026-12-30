import type { Faq } from "@/lib/faq";
import { ChevronDownIcon } from "@/components/icons";

// Native <details>: buka/tutup tanpa state React, jalan tanpa JavaScript, dan
// jawaban yang tertutup tetap bisa ditemukan lewat "Cari di halaman".
// Chevron di depan teks (bukan di ujung kanan) supaya mudah dikaitkan dengan
// pertanyaannya, terutama bagi pengguna kaca pembesar layar.
export function FaqItem({ faq }: { faq: Faq }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-start gap-2 py-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        <ChevronDownIcon className="mt-0.5 -rotate-90 text-foreground/50 group-open:rotate-0 motion-safe:transition-transform" />
        {faq.pertanyaan}
      </summary>
      <div className="whitespace-pre-line pb-3 pl-6 text-sm leading-6 text-foreground/70">
        {faq.jawaban}
      </div>
    </details>
  );
}
