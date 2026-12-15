import type { StatusPendaftaran } from "@/lib/firestore";

const LABEL: Record<StatusPendaftaran, string> = {
  menunggu: "Menunggu Konfirmasi",
  dikonfirmasi: "Dikonfirmasi",
  ditolak: "Ditolak",
  selesai: "Selesai",
};

const KELAS: Record<StatusPendaftaran, string> = {
  menunggu: "bg-amber-100 text-amber-800",
  dikonfirmasi: "bg-primary/10 text-primary",
  ditolak: "bg-red-100 text-red-700",
  selesai: "bg-foreground/5 text-foreground/70",
};

// Label status pendaftaran dipakai halaman Status pasien dan panel admin,
// supaya teks/ warnanya tidak berbeda antar halaman.
export function StatusBadge({ status }: { status?: StatusPendaftaran }) {
  if (!status) return null;
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${KELAS[status]}`}
    >
      {LABEL[status]}
    </span>
  );
}
