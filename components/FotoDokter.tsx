import type { Doctor } from "@/lib/firestore";
import { isFilled } from "@/lib/text";
import { SiluetDokter } from "@/components/icons";

// Foto dokter, atau siluet selama `foto_url` masih kosong.
export function FotoDokter({ doctor }: { doctor: Doctor }) {
  if (isFilled(doctor.foto_url)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- foto_url berasal dari Firebase Storage, domain tidak diketahui di build time
      <img
        src={doctor.foto_url}
        alt={isFilled(doctor.nama) ? doctor.nama : "Foto dokter"}
        className="h-16 w-16 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-primary/10 text-primary">
      <SiluetDokter />
    </span>
  );
}
