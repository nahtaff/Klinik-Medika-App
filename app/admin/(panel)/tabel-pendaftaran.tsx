"use client";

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

// Tampilan mulai lg. Tanpa kolom status: tab yang aktif sudah menyebutkannya.
export function TabelPendaftaran({
  daftar,
  namaDokter,
  denganAntrean,
  onBerhasil,
}: {
  daftar: Pendaftaran[];
  namaDokter: Map<string, string>;
  denganAntrean: boolean;
  onBerhasil: (teks: string) => void;
}) {
  return (
    <div className="hidden overflow-hidden rounded-2xl border border-foreground/10 bg-white shadow-sm lg:block">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-foreground/10 text-xs text-foreground/60 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
          <tr>
            {denganAntrean && <th scope="col">Antrean</th>}
            <th scope="col">Pasien</th>
            <th scope="col">Tanggal</th>
            <th scope="col">Dokter</th>
            <th scope="col">Keluhan</th>
            <th scope="col">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-foreground/10 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">
          {daftar.map((p) => (
            <Baris
              key={p.id}
              pendaftaran={p}
              dokterNama={namaDokter.get(p.dokter_id ?? "")}
              denganAntrean={denganAntrean}
              onBerhasil={onBerhasil}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Baris({
  pendaftaran: p,
  dokterNama,
  denganAntrean,
  onBerhasil,
}: {
  pendaftaran: Pendaftaran;
  dokterNama?: string;
  denganAntrean: boolean;
  onBerhasil: (teks: string) => void;
}) {
  const aksi = useAksiPendaftaran(p, onBerhasil);

  return (
    <>
      <tr>
        {denganAntrean && (
          <td className="font-heading font-bold text-primary">
            {nomorAntrean(p)}
          </td>
        )}
        <td>
          <span className="block font-semibold text-foreground">
            {p.nama_pasien ?? "Pasien"}
          </span>
          <span className="block text-xs text-foreground/60">
            {teleponLokal(p)}
          </span>
        </td>
        <td className="whitespace-nowrap">
          {p.tanggal && labelTanggal(p.tanggal)}
        </td>
        <td className="min-w-28">{dokterNama}</td>
        <td className="wrap-anywhere text-foreground/70">
          {p.keluhan}
          {p.status === "ditolak" && isFilled(p.alasan_penolakan) && (
            <span className="block">Alasan: {p.alasan_penolakan}</span>
          )}
        </td>
        <td className="w-px whitespace-nowrap">
          {!aksi.modeTolak && <TombolAksi pendaftaran={p} aksi={aksi} />}
        </td>
      </tr>
      {(aksi.modeTolak || aksi.galat) && (
        <tr>
          <td colSpan={denganAntrean ? 6 : 5}>
            {aksi.modeTolak && <FormTolak aksi={aksi} />}
            {aksi.galat && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {aksi.galat}
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
