"use client";

import { useCallback, useMemo, useState } from "react";
import { adminAuth } from "@/lib/auth-admin";
import {
  konfirmasiPendaftaran,
  selesaikanPendaftaran,
  tolakPendaftaran,
  type HasilAksi,
} from "@/lib/admin";
import {
  loadDoctors,
  type Pendaftaran,
  type StatusPendaftaran,
} from "@/lib/firestore";
import { loadSemuaPendaftaran } from "@/lib/firestore-admin";
import { labelTanggal } from "@/lib/hari";
import { isFilled } from "@/lib/text";
import { useLoad } from "@/lib/useLoad";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";
import { StatusBadge } from "@/components/StatusBadge";
import { PasienLangsung } from "./pasien-langsung";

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

  const terlihat = useMemo(
    () =>
      urutkan(
        daftar.filter(
          (p) =>
            p.status === tab &&
            (!tanggalFilter || p.tanggal === tanggalFilter) &&
            (!dokterFilter || p.dokter_id === dokterFilter)
        ),
        tab
      ),
    [daftar, tab, tanggalFilter, dokterFilter]
  );

  const ringkasan = `${tanggalFilter ? labelTanggal(tanggalFilter) : "Semua tanggal"} - ${
    dokterFilter ? namaDokter.get(dokterFilter) ?? "Dokter" : "Semua dokter"
  }`;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Pendaftaran
        </h1>
        <p className="mt-1 text-sm text-foreground/60">{ringkasan}</p>
      </header>

      {pesan && (
        <p
          role="status"
          className="rounded-xl bg-primary/10 p-3 text-sm font-medium text-primary"
        >
          {pesan}
        </p>
      )}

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
            </button>
          );
        })}
      </div>

      {status === "loading" && <Skeleton label="Memuat pendaftaran" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {(status === "success" || status === "empty") && (
        <>
          {terlihat.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {terlihat.map((p) => (
                <li key={p.id}>
                  <Kartu
                    pendaftaran={p}
                    dokterNama={namaDokter.get(p.dokter_id ?? "")}
                    onBerhasil={selesaiAksi}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message={KOSONG[tab]} />
          )}

          {formLangsung ? (
            <PasienLangsung
              doctors={doctors}
              onSukses={suksesLangsung}
              onBatal={() => setFormLangsung(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setPesan(null);
                setFormLangsung(true);
              }}
              className="rounded-full border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary"
            >
              + Pasien Datang Langsung
            </button>
          )}
        </>
      )}
    </main>
  );
}

// Kartu satu pendaftaran: tombol aksi menyesuaikan status. Penolakan butuh
// alasan, jadi tombol Tolak membuka isian singkat dulu.
function Kartu({
  pendaftaran,
  dokterNama,
  onBerhasil,
}: {
  pendaftaran: Pendaftaran;
  dokterNama?: string;
  onBerhasil: (teks: string) => void;
}) {
  const [mengirim, setMengirim] = useState(false);
  const [modeTolak, setModeTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const jalankan = useCallback(
    async (aksi: (token: string) => Promise<HasilAksi>, teksSukses: string) => {
      setGalat(null);
      setMengirim(true);
      try {
        const sesi = adminAuth.currentUser;
        const token = sesi ? await sesi.getIdToken() : null;
        if (!token) {
          setGalat("Sesi admin berakhir. Masuk ulang.");
          return;
        }
        const hasil = await aksi(token);
        if (!hasil.ok) {
          setGalat(hasil.pesan);
          return;
        }
        setModeTolak(false);
        setAlasan("");
        onBerhasil(teksSukses);
      } catch (error) {
        console.error("Gagal memproses pendaftaran:", error);
        setGalat("Gagal memproses. Periksa koneksi internet lalu coba lagi.");
      } finally {
        setMengirim(false);
      }
    },
    [onBerhasil]
  );

  const p = pendaftaran;
  const nama = p.nama_pasien ?? "Pasien";
  const telepon = p.nomor_telepon?.replace(/^\+62/, "0");
  const keterangan = [
    dokterNama,
    p.tanggal ? labelTanggal(p.tanggal) : undefined,
    telepon,
  ]
    .filter(isFilled)
    .join(" · ");

  const wa = p.nomor_telepon
    ? buildWhatsAppLink(
        p.nomor_telepon,
        `Halo ${nama}, mengenai pendaftaran Anda di Klinik Metro Medika${
          p.tanggal ? ` tanggal ${labelTanggal(p.tanggal)}` : ""
        }.`
      )
    : null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-semibold text-foreground">
            {nama}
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

      {(p.status === "dikonfirmasi" || p.status === "selesai") &&
        p.nomor_antrean != null && (
          <div className="flex items-center justify-between gap-2 border-t border-foreground/10 pt-3">
            <span className="text-xs uppercase tracking-wide text-foreground/50">
              Nomor Antrean
            </span>
            <span className="font-heading text-lg font-bold text-primary">
              {String(p.nomor_antrean).padStart(2, "0")}
            </span>
          </div>
        )}

      {p.status === "ditolak" && isFilled(p.alasan_penolakan) && (
        <p className="text-sm text-foreground/70">
          Alasan: {p.alasan_penolakan}
        </p>
      )}

      {modeTolak && (
        <div className="flex flex-col gap-2 rounded-xl bg-foreground/5 p-3">
          <label
            htmlFor={`alasan-${p.id}`}
            className="text-xs font-medium text-foreground"
          >
            Alasan penolakan
          </label>
          <textarea
            id={`alasan-${p.id}`}
            rows={2}
            maxLength={200}
            placeholder="Mis. dokter berhalangan"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            disabled={mengirim}
            className="resize-y rounded-lg border border-foreground/30 bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={mengirim || !alasan.trim()}
              onClick={() =>
                void jalankan(
                  (token) => tolakPendaftaran(token, p.id, alasan),
                  `Pendaftaran ${nama} ditolak.`
                )
              }
              className="flex-1 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {mengirim ? "Mengirim..." : "Kirim Penolakan"}
            </button>
            <button
              type="button"
              disabled={mengirim}
              onClick={() => {
                setModeTolak(false);
                setAlasan("");
                setGalat(null);
              }}
              className="rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium text-foreground disabled:opacity-60"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {galat && (
        <p role="alert" className="text-sm text-red-600">
          {galat}
        </p>
      )}

      {!modeTolak && (
        <div className="flex gap-2">
          {p.status === "menunggu" && (
            <>
              <button
                type="button"
                disabled={mengirim}
                onClick={() =>
                  void jalankan(
                    (token) => konfirmasiPendaftaran(token, p.id),
                    `Pendaftaran ${nama} dikonfirmasi.`
                  )
                }
                className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                Konfirmasi
              </button>
              <button
                type="button"
                disabled={mengirim}
                onClick={() => setModeTolak(true)}
                className="flex-1 rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-60"
              >
                Tolak
              </button>
            </>
          )}

          {p.status === "dikonfirmasi" && (
            <button
              type="button"
              disabled={mengirim}
              onClick={() =>
                void jalankan(
                  (token) => selesaikanPendaftaran(token, p.id),
                  `Pendaftaran ${nama} ditandai selesai.`
                )
              }
              className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {mengirim ? "Memproses..." : "Selesai"}
            </button>
          )}

          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium text-foreground hover:border-primary/40"
            >
              WA
            </a>
          )}
        </div>
      )}
    </div>
  );
}

// Dikonfirmasi: sesuai urutan antrean. Status lain: tanggal lalu nama.
function urutkan(
  list: Pendaftaran[],
  status: StatusPendaftaran
): Pendaftaran[] {
  if (status === "dikonfirmasi" || status === "selesai") {
    return [...list].sort(
      (a, b) => (a.nomor_antrean ?? 0) - (b.nomor_antrean ?? 0)
    );
  }
  return [...list].sort(
    (a, b) =>
      (a.tanggal ?? "").localeCompare(b.tanggal ?? "") ||
      (a.nama_pasien ?? "").localeCompare(b.nama_pasien ?? "")
  );
}
