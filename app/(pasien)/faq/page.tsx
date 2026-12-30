import { groupByKategori, type FaqGroup } from "@/lib/faq";
import { loadContactInfo, loadFaqs, type ContactInfo } from "@/lib/firestore";
import { isFilled } from "@/lib/text";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { FaqItem } from "@/components/FaqItem";
import { EmptyState } from "@/components/StatusStates";
import {
  ClipboardPlusIcon,
  PonselIcon,
  QuestionMarkIcon,
  StethoscopeIcon,
  WalletIcon,
} from "@/components/icons";

// Ditebak dari nama kategori karena config_faq tidak menyimpan ikon; kategori
// yang tidak dikenali tetap memakai tanda tanya.
const IKON_KATEGORI = [
  { pola: /daftar/i, icon: ClipboardPlusIcon },
  { pola: /layanan|dokter|jadwal/i, icon: StethoscopeIcon },
  { pola: /bayar|biaya|bpjs/i, icon: WalletIcon },
  { pola: /aplikasi/i, icon: PonselIcon },
];

// FR-04. Di bawah lg satu kartu per kategori; mulai lg satu panel dengan nama
// kategori di kiri dan pertanyaannya di kanan.
export default async function FaqPage() {
  const [faqs, info] = await Promise.all([loadFaqs(), loadContactInfo()]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">FAQ</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Pertanyaan yang sering ditanyakan pasien.
        </p>
      </header>

      {faqs.length > 0 ? (
        <div className="flex flex-col gap-4 lg:gap-0 lg:divide-y lg:divide-foreground/10 lg:rounded-2xl lg:border lg:border-foreground/10 lg:bg-white lg:px-8">
          {groupByKategori(faqs).map((group) => (
            <KelompokFaq key={group.kategori} group={group} />
          ))}
        </div>
      ) : (
        <EmptyState message="Belum ada FAQ tersedia." />
      )}

      {info && <TanyaKlinik info={info} />}
    </main>
  );
}

function KelompokFaq({ group }: { group: FaqGroup }) {
  const Icon =
    IKON_KATEGORI.find(({ pola }) => pola.test(group.kategori))?.icon ??
    QuestionMarkIcon;

  return (
    <section className="rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:grid lg:grid-cols-3 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:py-6 lg:shadow-none lg:first:border-t-0">
      <div className="mb-3 flex items-center gap-2 lg:mb-0 lg:items-start lg:gap-3 lg:pt-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary lg:hidden">
          <Icon className="h-4 w-4" />
        </span>
        <span className="mt-1 hidden text-primary lg:block">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="font-heading text-sm font-semibold text-foreground lg:text-lg">
          {group.kategori}
        </h2>
      </div>
      <div className="flex flex-col divide-y divide-foreground/10 lg:col-span-2">
        {group.items.map((faq) => (
          <FaqItem key={faq.id} faq={faq} besarDiDesktop />
        ))}
      </div>
    </section>
  );
}

// Jalan keluar kalau jawabannya tidak ada. Khusus desktop; di ponsel tombol
// WhatsApp mengambang sudah selalu terlihat.
function TanyaKlinik({ info }: { info: ContactInfo }) {
  const adaTelepon = isFilled(info.nomor_telepon);
  const adaWhatsapp = isFilled(info.nomor_whatsapp);
  if (!adaTelepon && !adaWhatsapp) return null;

  const kelasTautan =
    "rounded-full border border-primary/40 px-4 py-2 text-sm font-semibold text-primary hover:border-primary";
  return (
    <section className="hidden items-center justify-between gap-6 rounded-2xl border border-foreground/10 bg-white px-8 py-5 lg:flex">
      <div>
        <h2 className="font-heading text-sm font-semibold text-foreground">
          Tidak menemukan jawabannya?
        </h2>
        <p className="mt-1 text-sm text-foreground/60">
          Tanyakan langsung ke klinik pada jam operasional.
        </p>
      </div>
      <div className="flex shrink-0 gap-3">
        {adaTelepon && (
          <a
            href={`tel:${info.nomor_telepon!.replace(/[^\d+]/g, "")}`}
            className={kelasTautan}
          >
            Telepon {info.nomor_telepon}
          </a>
        )}
        {adaWhatsapp && (
          <a
            href={buildWhatsAppLink(info.nomor_whatsapp!)}
            target="_blank"
            rel="noopener noreferrer"
            className={kelasTautan}
          >
            Chat WhatsApp
          </a>
        )}
      </div>
    </section>
  );
}
