"use client";

import { useEffect, useState } from "react";
import {
  HARI_LABEL,
  HARI_URUTAN,
  hariIniKey,
  labelTanggal,
  statusHariIni,
  type Hari,
} from "@/lib/hari";
import {
  groupJadwalByHari,
  kalenderPraktik,
  type HariKalender,
  type JadwalEntry,
  type StatusTanggal,
} from "@/lib/jadwal";

// Halaman publik di-cache (ISR) dan bisa saja pertama dibuka keesokan
// harinya, jadi bagian yang bergantung pada "hari ini" dihitung ulang dengan
// jam perangkat setelah hydration. Nilai awal dari server menjaga HTML tetap
// berisi dan hydration tetap cocok.

export function StatusHariIni({
  jamOperasional,
  awal,
}: {
  jamOperasional: Record<string, string> | undefined;
  awal: string | null;
}) {
  const [status, setStatus] = useState(awal);
  useEffect(() => setStatus(statusHariIni(jamOperasional)), [jamOperasional]);

  return (
    <p
      className={`mt-1 text-sm ${
        status ? "font-medium text-foreground" : "text-foreground/60"
      }`}
    >
      {status ?? "Jam buka, alamat, dan kontak klinik."}
    </p>
  );
}

// Mulai lg baris hari ini berlatar hijau muda dan bertulisan "Hari ini"
// (tidak hanya dibedakan lewat warna).
const BARIS_HARI_INI =
  "lg:-mx-3 lg:rounded-lg lg:border-transparent lg:bg-primary/10 lg:px-3";

function TandaHariIni() {
  return (
    <span className="ml-2 hidden text-xs font-medium text-primary lg:inline">
      Hari ini
    </span>
  );
}

// Jam operasional di Beranda.
export function DaftarJam({
  entries,
  awal,
}: {
  entries: { hari: Hari; label: string; jam: string }[];
  awal: Hari;
}) {
  const [hariIni, setHariIni] = useState(awal);
  useEffect(() => setHariIni(hariIniKey()), []);

  return (
    <ul className="flex flex-col divide-y divide-foreground/10 lg:divide-y-0">
      {entries.map(({ hari, label, jam }) => {
        const aktif = hari === hariIni;
        return (
          <li
            key={hari}
            aria-current={aktif ? "date" : undefined}
            className={`flex items-center justify-between py-2 text-sm lg:py-1.5 ${
              aktif ? BARIS_HARI_INI : ""
            }`}
          >
            <span
              className={`text-foreground/70 ${aktif ? "lg:font-semibold lg:text-primary" : ""}`}
            >
              {label}
              {aktif && <TandaHariIni />}
            </span>
            <span
              aria-hidden="true"
              className="mx-3 hidden flex-1 border-b border-dotted border-foreground/30 lg:block"
            />
            <span
              className={`font-medium text-foreground lg:tabular-nums ${
                aktif ? "lg:font-semibold lg:text-primary" : "lg:font-normal"
              }`}
            >
              {jam}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// FR-03: status per tanggal untuk 14 hari ke depan (K5), dihitung ulang dengan
// jam perangkat. Elemen pertama = hari ini, dipakai juga oleh badge di kartu
// dokter. `awal` dihitung server dari data yang sama.
interface KalenderProps {
  jadwal: JadwalEntry[] | undefined;
  berhalangan: string[] | undefined;
  awal: HariKalender[];
}

function useKalender({ jadwal, berhalangan, awal }: KalenderProps): HariKalender[] {
  const [hari, setHari] = useState(awal);
  useEffect(
    () => setHari(kalenderPraktik(groupJadwalByHari(jadwal), berhalangan, new Date())),
    [jadwal, berhalangan]
  );
  return hari;
}

const LABEL_STATUS: Record<StatusTanggal, string> = {
  tersedia: "Tersedia",
  tutup: "Tutup",
  berhalangan: "Berhalangan",
};

export function BadgeHariIni(props: KalenderProps) {
  const [hariIni] = useKalender(props);
  return (
    <AvailabilityBadge
      available={hariIni.status === "tersedia"}
      label={`${LABEL_STATUS[hariIni.status]} Hari Ini`}
    />
  );
}

// FR-03: jadwal rutin per hari. Mulai lg baris hari ini disorot dan memakai
// status sebenarnya, supaya tidak tertulis "Tersedia" saat dokter berhalangan.
export function DaftarMingguan(props: KalenderProps) {
  const [hariIni] = useKalender(props);
  const jadwalByHari = groupJadwalByHari(props.jadwal);

  return (
    <ul className="grid gap-x-6 divide-y divide-foreground/10 md:grid-cols-2 md:divide-y-0 lg:grid-cols-1">
      {HARI_URUTAN.map((hari, index) => {
        const sesi = jadwalByHari.get(hari);
        const aktif = hari === hariIni.hari;
        return (
          <li
            key={hari}
            aria-current={aktif ? "date" : undefined}
            className={`flex items-center justify-between gap-2 py-2 text-sm ${garisBaris(index)} ${
              aktif ? BARIS_HARI_INI : ""
            }`}
          >
            <span
              className={`text-foreground/70 ${aktif ? "lg:font-semibold lg:text-primary" : ""}`}
            >
              {HARI_LABEL[hari]}
              {aktif && <TandaHariIni />}
            </span>
            <div className="flex items-center gap-2">
              {sesi && <JamSesi sesi={sesi} />}
              <span className={`inline-flex ${aktif ? "lg:hidden" : ""}`}>
                <AvailabilityBadge
                  available={Boolean(sesi)}
                  label={sesi ? "Tersedia" : "Tutup"}
                />
              </span>
              {aktif && (
                <span className="hidden lg:inline-flex">
                  <AvailabilityBadge
                    available={hariIni.status === "tersedia"}
                    label={LABEL_STATUS[hariIni.status]}
                  />
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// Dua kolom di md, satu kolom mulai lg (baris kedua ikut bergaris).
function garisBaris(index: number): string {
  if (index === 0) return "";
  return `border-foreground/10 ${index === 1 ? "lg:border-t" : "md:border-t"}`;
}

function JamSesi({ sesi }: { sesi: HariKalender["sesi"] }) {
  return (
    <span className="flex flex-col text-right font-medium text-foreground">
      {sesi.map(({ jam_mulai, jam_selesai }, i) => (
        <span key={i}>
          {jam_mulai} - {jam_selesai}
        </span>
      ))}
    </span>
  );
}

export function DaftarTanggal(props: KalenderProps) {
  const hari = useKalender(props);
  return (
    <ul className="grid gap-x-6 divide-y divide-foreground/10 md:grid-cols-2 md:divide-y-0 lg:grid-cols-1">
      {hari.map(({ tanggal, sesi, status }, index) => (
        <li
          key={tanggal}
          className={`flex items-center justify-between gap-2 py-2 text-sm ${
            index === 0 ? BARIS_HARI_INI : garisBaris(index)
          }`}
        >
          <span
            className={`text-foreground/70 ${index === 0 ? "lg:font-semibold lg:text-primary" : ""}`}
          >
            {labelTanggal(tanggal)}
            {index === 0 && <TandaHariIni />}
          </span>
          <div className="flex items-center gap-2">
            {status === "tersedia" && <JamSesi sesi={sesi} />}
            <AvailabilityBadge
              available={status === "tersedia"}
              label={LABEL_STATUS[status]}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AvailabilityBadge({
  available,
  label,
}: {
  available: boolean;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        available
          ? "bg-primary/10 text-primary"
          : "bg-foreground/5 text-foreground/70"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          available ? "bg-primary" : "bg-foreground/30"
        }`}
      />
      {label}
    </span>
  );
}
