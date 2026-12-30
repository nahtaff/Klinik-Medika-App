"use client";

import { useCallback, useMemo, useState } from "react";
import {
  loadDoctors,
  type StatusPendaftaran,
} from "@/lib/firestore";
import { loadSemuaPendaftaran } from "@/lib/firestore-admin";
import { labelTanggal } from "@/lib/hari";
import { isFilled } from "@/lib/text";
import { urutkanPendaftaran } from "@/lib/urutan";
import { useLoad } from "@/lib/useLoad";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";
import { KartuPendaftaran } from "./kartu-pendaftaran";
import { PasienLangsung } from "./pasien-langsung";
import { TabelPendaftaran } from "./tabel-pendaftaran";

const TABS: { status: StatusPendaftaran; label: string }[] = [
  { status: "menunggu", label: "Menunggu" },
  { status: "dikonfirmasi", label: "Dikonfirmasi" },
  { status: "selesai", label: "Selesai" },
  { status: "ditolak", label: "Ditolak" },
];

const KOSONG: Record<StatusPendaftaran, string> = {
  menunggu: "Tidak ada pendaftaran yang menunggu konfirmasi.",
  dikonfirmasi: "Tidak ada pendaftaran yang sudah dikonfirmasi.",
  selesai: "Belum ada pendaftaran yang selesai.",
  ditolak: "Tidak ada pendaftaran yang ditolak.",
};

// FR-10: satu halaman untuk seluruh alur pendaftaran. Filter tanggal & dokter
// hanya penyaring tampilan; aksi tetap divalidasi di Server Action.
export default function AdminPendaftaranPage() {
  const [tab, setTab] = useState<StatusPendaftaran>("menunggu");
  const [tanggalFilter, setTanggalFilter] = useState("");
  const [dokterFilter, setDokterFilter] = useState("");
  const [pesan, setPesan] = useState<string | null>(null);
  const [formLangsung, setFormLangsung] = useState(false);

  const load = useCallback(async () => {
    const [pendaftaran, doctors] = await Promise.all([
      loadSemuaPendaftaran(),
      loadDoctors(),
    ]);
    return { pendaftaran, doctors };
  }, []);

  const { status, data, retry } = useLoad(load);

  const selesaiAksi = useCallback(
    (teks: string) => {
      setPesan(teks);
      retry();
    },
    [retry]
  );

  const suksesLangsung = useCallback(
    (teks: string) => {
      setFormLangsung(false);
      setTab("dikonfirmasi");
      setPesan(teks);
      retry();
    },
    [retry]
  );

  const daftar = useMemo(() => data?.pendaftaran ?? [], [data]);
  const doctors = useMemo(() => data?.doctors ?? [], [data]);

  const tanggalAda = useMemo(
    () =>
      [...new Set(daftar.map((p) => p.tanggal).filter(isFilled))].sort((a, b) =>
        a.localeCompare(b)
      ),
    [daftar]
  );

  const namaDokter = useMemo(
    () => new Map(doctors.map((d) => [d.id, d.nama ?? "Dokter"])),
    [doctors]
  );

  const tersaring = useMemo(
    () =>
      urutkanPendaftaran(
        daftar.filter(
          (p) =>
            (!tanggalFilter || p.tanggal === tanggalFilter) &&
            (!dokterFilter || p.dokter_id === dokterFilter)
        )
      ),
    [daftar, tanggalFilter, dokterFilter]
  );
  const terlihat = tersaring.filter((p) => p.status === tab);

  const ringkasan = `${tanggalFilter ? labelTanggal(tanggalFilter) : "Semua tanggal"} - ${
    dokterFilter ? namaDokter.get(dokterFilter) ?? "Dokter" : "Semua dokter"
  }`;

  const siap = status === "success" || status === "empty";
  const bukaFormLangsung = () => {
    setPesan(null);
    setFormLangsung(true);
  };
  // Mulai lg form menggantikan tabel, supaya tidak terbuka jauh di bawahnya.
  const daftarKelas = formLangsung ? "lg:hidden" : "";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-none">
      <header className="lg:flex lg:items-center lg:justify-between lg:gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Pendaftaran
          </h1>
          <p className="mt-1 text-sm text-foreground/60">{ringkasan}</p>
        </div>
        {siap && !formLangsung && (
          <button
            type="button"
            onClick={bukaFormLangsung}
            className="hidden rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary lg:block"
          >
            + Pasien Datang Langsung
          </button>
        )}
      </header>

      {pesan && (
        <p
          role="status"
          className="rounded-xl bg-primary/10 p-3 text-sm font-medium text-primary"
        >
          {pesan}
        </p>
      )}

      <div
        className={`contents lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 ${
          formLangsung ? "lg:hidden" : "lg:flex"
        }`}
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
          <select
            aria-label="Filter tanggal"
            value={tanggalFilter}
            onChange={(e) => setTanggalFilter(e.target.value)}
            className="rounded-xl border border-foreground/20 bg-white px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">Semua tanggal</option>
            {tanggalAda.map((t) => (
              <option key={t} value={t}>
                {labelTanggal(t)}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter dokter"
            value={dokterFilter}
            onChange={(e) => setDokterFilter(e.target.value)}
            className="rounded-xl border border-foreground/20 bg-white px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">Semua dokter</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nama ?? "Dokter"}
              </option>
            ))}
          </select>
        </div>

        <div
          role="tablist"
          aria-label="Status pendaftaran"
          className="flex flex-wrap gap-2"
        >
          {TABS.map((t) => {
            const aktif = tab === t.status;
            return (
              <button
                key={t.status}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => setTab(t.status)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  aktif
                    ? "border-foreground/15 bg-foreground text-white"
                    : "border-foreground/20 text-foreground/70 hover:border-primary/40"
                }`}
              >
                {t.label}
                {siap && (
                  <span className="ml-1.5 hidden tabular-nums opacity-70 lg:inline">
                    {tersaring.filter((p) => p.status === t.status).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {status === "loading" && <Skeleton label="Memuat pendaftaran" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {siap && (
        <>
          <div className={daftarKelas}>
            {terlihat.length > 0 ? (
              <>
                <ul className="flex flex-col gap-3 lg:hidden">
                  {terlihat.map((p) => (
                    <li key={p.id}>
                      <KartuPendaftaran
                        pendaftaran={p}
                        dokterNama={namaDokter.get(p.dokter_id ?? "")}
                        onBerhasil={selesaiAksi}
                      />
                    </li>
                  ))}
                </ul>
                <TabelPendaftaran
                  daftar={terlihat}
                  namaDokter={namaDokter}
                  denganAntrean={tab === "dikonfirmasi" || tab === "selesai"}
                  onBerhasil={selesaiAksi}
                />
              </>
            ) : (
              <EmptyState message={KOSONG[tab]} />
            )}
          </div>

          {formLangsung ? (
            <div className="lg:max-w-2xl">
              <PasienLangsung
                doctors={doctors}
                onSukses={suksesLangsung}
                onBatal={() => setFormLangsung(false)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={bukaFormLangsung}
              className="rounded-full border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary lg:hidden"
            >
              + Pasien Datang Langsung
            </button>
          )}
        </>
      )}
    </main>
  );
}
