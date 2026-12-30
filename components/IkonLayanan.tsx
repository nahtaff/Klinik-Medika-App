import {
  ClipboardPlusIcon,
  DocumentIcon,
  DropletIcon,
  PillIcon,
  PulseIcon,
  StethoscopeIcon,
} from "@/components/icons";

// Ikon ditebak dari nama karena layanan tidak menyimpan ikon. Yang pertama
// cocok dipakai; layanan baru yang tidak dikenali mendapat stetoskop.
const IKON_LAYANAN = [
  { pola: /tekanan darah|tensi|jantung/i, icon: PulseIcon },
  { pola: /gula|darah|kolesterol/i, icon: DropletIcon },
  { pola: /surat/i, icon: DocumentIcon },
  { pola: /obat/i, icon: PillIcon },
  { pola: /pemeriksaan/i, icon: ClipboardPlusIcon },
];

// Hanya tampil mulai lg.
export function IkonLayanan({ nama = "" }: { nama?: string }) {
  const Icon =
    IKON_LAYANAN.find(({ pola }) => pola.test(nama))?.icon ?? StethoscopeIcon;
  return (
    <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary lg:flex">
      <Icon className="h-5 w-5" />
    </span>
  );
}
