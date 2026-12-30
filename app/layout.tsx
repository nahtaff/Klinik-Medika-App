import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "Klinik Metro Medika",
  title: "Klinik Metro Medika",
  description:
    "Informasi klinik, jadwal dokter, dan pendaftaran kunjungan Klinik Metro Medika.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Metro Medika",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0EA5A4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Semua halaman dirender di server dan di-cache (ISR): data Firestore sudah
// ada di HTML, jadi tidak menunggu JS + request dari browser (LCP), dan
// halaman yang disimpan service worker tetap berisi saat offline. Dibuat
// ulang di latar belakang paling cepat tiap 60 detik: pengunjung pertama
// setelah data diubah di Console masih melihat versi lama, berikutnya yang baru.
export const revalidate = 60;

// Bingkai halaman (TopBar, navigasi, tombol WA) ada di app/(pasien)/layout.tsx;
// panel admin punya bingkainya sendiri.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
