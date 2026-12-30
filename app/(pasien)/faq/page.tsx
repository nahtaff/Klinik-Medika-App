import { groupByKategori } from "@/lib/faq";
import { loadFaqs } from "@/lib/firestore";
import { Card } from "@/components/Card";
import { FaqItem } from "@/components/FaqItem";
import { EmptyState } from "@/components/StatusStates";
import { QuestionMarkIcon } from "@/components/icons";

export default async function FaqPage() {
  const faqs = await loadFaqs();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-3xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">FAQ</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Pertanyaan yang sering ditanyakan pasien.
        </p>
      </header>

      {faqs.length > 0 ? (
        <div className="flex flex-col gap-4">
          {groupByKategori(faqs).map((group) => (
            <Card
              key={group.kategori}
              title={group.kategori}
              icon={<QuestionMarkIcon />}
              headingLevel={2}
            >
              <div className="flex flex-col divide-y divide-foreground/10">
                {group.items.map((faq) => (
                  <FaqItem key={faq.id} faq={faq} />
                ))}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState message="Belum ada FAQ tersedia." />
      )}
    </main>
  );
}
