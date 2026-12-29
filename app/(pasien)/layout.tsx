import { loadContactInfo } from "@/lib/firestore";
import FloatingWhatsAppButton from "@/components/FloatingWhatsAppButton";
import { BottomNav, HeaderNav } from "@/components/BottomNav";
import { TopBar } from "@/components/TopBar";

// Bingkai halaman pengunjung & pasien. Tombol WA hanya di sini (FR-05),
// tidak di panel admin.
export default async function PasienLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Tombol WhatsApp hanya pelengkap: kalau gagal dimuat, sembunyikan saja.
  const contact = await loadContactInfo().catch((error) => {
    console.error("Gagal memuat nomor WhatsApp:", error);
    return null;
  });

  return (
    <>
      <TopBar aksi={<HeaderNav />} />
      <div className="flex flex-1 flex-col pb-32 lg:pb-24">{children}</div>
      <FloatingWhatsAppButton nomorWhatsapp={contact?.nomor_whatsapp} />
      <BottomNav />
    </>
  );
}
