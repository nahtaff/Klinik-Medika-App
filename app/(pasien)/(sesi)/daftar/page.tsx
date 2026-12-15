import { loadDoctors } from "@/lib/firestore";
import { EmptyState } from "@/components/StatusStates";
import { FormDaftar } from "./form-daftar";

// FR-07. Daftar dokter dibaca di server (ISR); form-nya Client Component
// karena butuh sesi OTP dan tanggal dihitung dengan jam perangkat.
export default async function DaftarPage() {
  const doctors = await loadDoctors();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Daftar Kunjungan
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Pilih dokter dan tanggal
        </p>
      </header>

      {doctors.length > 0 ? (
        <FormDaftar doctors={doctors} />
      ) : (
        <EmptyState message="Data dokter belum tersedia." />
      )}
    </main>
  );
}
