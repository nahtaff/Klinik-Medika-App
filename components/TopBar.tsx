import Image from "next/image";
import logo from "@/app/_foto/logo-simbol.svg";

// Header global: logo + nama klinik. `aksi` mengisi sisi kanan: navigasi
// desktop di halaman pasien, tombol keluar di panel admin.
export function TopBar({ aksi }: { aksi?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-foreground/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full items-center gap-2.5 px-4 py-3 sm:px-6 md:max-w-2xl lg:max-w-7xl">
        {/* alt kosong: nama klinik sudah tertulis di sebelahnya. */}
        <Image src={logo} alt="" loading="eager" className="h-8 w-auto shrink-0" />
        <span className="font-heading text-base font-bold text-foreground">
          Klinik Metro Medika
        </span>
        {aksi && <div className="ml-auto">{aksi}</div>}
      </div>
    </header>
  );
}
