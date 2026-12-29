"use client";

import { StatusBadge } from "@/components/StatusBadge";
import type { Pendaftaran } from "@/lib/firestore";
import { labelTanggal } from "@/lib/hari";
import { isFilled } from "@/lib/text";
import {
  FormTolak,
  nomorAntrean,
  teleponLokal,
  TombolAksi,
  useAksiPendaftaran,
} from "./aksi-pendaftaran";

// Tampilan di bawah lg; mulai lg memakai TabelPendaftaran.
export function KartuPendaftaran({
  pendaftaran: p,
  dokterNama,
  onBerhasil,
}: {
  pendaftaran: Pendaftaran;
  dokterNama?: string;
  onBerhasil: (teks: string) => void;
}) {
  const aksi = useAksiPendaftaran(p, onBerhasil);
  const antrean = nomorAntrean(p);
  const keterangan = [
    dokterNama,
    p.tanggal ? labelTanggal(p.tanggal) : undefined,
    teleponLokal(p),
  ]
    .filter(isFilled)
    .join(" · ");

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-semibold text-foreground">
            {p.nama_pasien ?? "Pasien"}
          </h2>
          {keterangan && (
            <p className="mt-0.5 text-xs text-foreground/60">{keterangan}</p>
          )}
        </div>
        <StatusBadge status={p.status} />
      </div>

      {isFilled(p.keluhan) && (
        <p className="text-sm text-foreground/70">Keluhan: {p.keluhan}</p>
      )}

      {(p.status === "dikonfirmasi" || p.status === "selesai") && antrean && (
        <div className="flex items-center justify-between gap-2 border-t border-foreground/10 pt-3">
          <span className="text-xs uppercase tracking-wide text-foreground/50">
            Nomor Antrean
          </span>
          <span className="font-heading text-lg font-bold text-primary">
            {antrean}
          </span>
        </div>
      )}

      {p.status === "ditolak" && isFilled(p.alasan_penolakan) && (
        <p className="text-sm text-foreground/70">
          Alasan: {p.alasan_penolakan}
        </p>
      )}

      {aksi.modeTolak && <FormTolak aksi={aksi} />}

      {aksi.galat && (
        <p role="alert" className="text-sm text-red-600">
          {aksi.galat}
        </p>
      )}

      {!aksi.modeTolak && <TombolAksi pendaftaran={p} aksi={aksi} />}
    </div>
  );
}
