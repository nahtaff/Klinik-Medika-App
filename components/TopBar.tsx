// Header global: logo + nama klinik. `aksi` mengisi sisi kanan: navigasi
// desktop di halaman pasien, tombol keluar di panel admin.
export function TopBar({ aksi }: { aksi?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-foreground/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full items-center gap-2.5 px-4 py-3 sm:px-6 md:max-w-2xl lg:max-w-7xl">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-primary-foreground"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <rect x="10" y="4" width="4" height="16" rx="1" />
            <rect x="4" y="10" width="16" height="4" rx="1" />
          </svg>
        </span>
        <span className="font-heading text-base font-bold text-foreground">
          Klinik Metro Medika
        </span>
        {aksi && <div className="ml-auto">{aksi}</div>}
      </div>
    </header>
  );
}
