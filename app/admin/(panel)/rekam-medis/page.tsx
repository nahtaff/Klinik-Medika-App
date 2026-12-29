"use client";

import { useCallback, useMemo, useState } from "react";
import { simpanRekamMedis } from "@/lib/admin-konten";
import { tokenAdmin } from "@/lib/admin-token";
import { loadDoctors, type Pendaftaran } from "@/lib/firestore";
import { loadRekamMedis, loadSemuaPendaftaran } from "@/lib/firestore-admin";
import { labelTanggal } from "@/lib/hari";
import { isFilled } from "@/lib/text";
import { useLoad } from "@/lib/useLoad";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";

type IsiForm = {
  diagnosis: string;
  resep_obat: string;
  catatan: string;
};

// FR-13. Rekam medis hanya untuk kunjungan selesai. Kunci dokumen = ID
// pendaftaran, jadi membuka kartu lagi mengisi ulang catatan yang sama.
export default function AdminRekamMedisPage() {
  const load = useCallback(async () => {
    const [pendaftaran, rekamMedis, doctors] = await Promise.all([
      loadSemuaPendaftaran(),
      loadRekamMedis(),
      loadDoctors(),
    ]);
    return { pendaftaran, rekamMedis, doctors };
  }, []);

  const { status, data, retry } = useLoad(load);
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<string | null>(null);
  const [form, setForm] = useState<IsiForm | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const doctors = useMemo(() => data?.doctors ?? [], [data]);
  const namaDokter = useMemo(
    () => new Map(doctors.map((d) => [d.id, d.nama ?? "Dokter"])),
    [doctors]
  );

  const rekamByPendaftaran = useMemo(
    () => new Map((data?.rekamMedis ?? []).map((r) => [r.pendaftaran_id, r])),
    [data]
  );

  const selesai = useMemo(
    () => (data?.pendaftaran ?? []).filter((p) => p.status === "selesai"),
    [data]
  );

  const kunci = cari.trim().toLowerCase();
  const terlihat = useMemo(
    () =>
      selesai
        .filter(
          (p) =>
            !kunci ||
            (p.nama_pasien ?? "").toLowerCase().includes(kunci) ||
            (p.nomor_telepon ?? "").toLowerCase().includes(kunci)
        )
        .toSorted((a, b) => (b.tanggal ?? "").localeCompare(a.tanggal ?? "")),
    [selesai, kunci]
  );

  const dipilih = useMemo(
    () => selesai.find((p) => p.id === terpilih),
    [selesai, terpilih]
  );

  const bukaForm = useCallback(
    (p: Pendaftaran) => {
      const ada = rekamByPendaftaran.get(p.id);
      setPesan(null);
      setGalat(null);
      setTerpilih(p.id);
      setForm({
        diagnosis: ada?.diagnosis ?? "",
        resep_obat: ada?.resep_obat ?? "",
        catatan: ada?.catatan ?? "",
      });
    },
    [rekamByPendaftaran]
  );

  const kirim = useCallback(async () => {
    if (!dipilih || !form) return;
    setGalat(null);
    setPesan(null);
    setMengirim(true);
    try {
      const token = await tokenAdmin();
      if (!token) {
        setGalat("Sesi admin berakhir. Masuk ulang.");
        return;
      }
      const hasil = await simpanRekamMedis(token, dipilih.id, form);
      if (!hasil.ok) {
        setGalat(hasil.pesan);
        return;
      }
      setPesan("Rekam medis disimpan.");
      setTerpilih(null);
      setForm(null);
      retry();
    } catch (error) {
      console.error("Gagal menyimpan rekam medis:", error);
      setGalat("Gagal menyimpan. Periksa koneksi internet lalu coba lagi.");
    } finally {
      setMengirim(false);
    }
  }, [dipilih, form, retry]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-none">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Rekam Medis
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Hanya dapat diakses admin
        </p>
      </header>

      {pesan && (
        <p
          role="status"
          className="rounded-xl bg-primary/10 p-3 text-sm font-medium text-primary"
        >
          {pesan}
        </p>
      )}

      {status === "loading" && <Skeleton label="Memuat rekam medis" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {(status === "success" || status === "empty") && (
        <>
          {/* Mulai lg form menggantikan daftar, supaya tidak terbuka jauh di
              bawah tabel. */}
          <div
            className={`flex flex-col gap-1.5 lg:max-w-sm ${dipilih && form ? "lg:hidden" : ""}`}
          >
            <label htmlFor="cari" className="sr-only">
              Cari nama atau nomor telepon
            </label>
            <input
              id="cari"
              type="search"
              placeholder="Cari nama atau no. telepon"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              className="rounded-xl border border-foreground/30 bg-white px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          {terlihat.length === 0 ? (
            <EmptyState message="Belum ada kunjungan selesai." />
          ) : (
            <div className={dipilih && form ? "lg:hidden" : ""}>
              <ul className="flex flex-col gap-2 lg:hidden">
                {terlihat.map((p) => {
                  const ada = rekamByPendaftaran.has(p.id);
                  const keterangan = [
                    p.tanggal ? labelTanggal(p.tanggal) : undefined,
                    namaDokter.get(p.dokter_id ?? ""),
                  ]
                    .filter(isFilled)
                    .join(" - ");
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => bukaForm(p)}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white p-4 text-left shadow-sm hover:border-primary/40"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {p.nama_pasien ?? "Pasien"}
                          </span>
                          {keterangan && (
                            <span className="mt-0.5 block truncate text-xs text-foreground/60">
                              {keterangan}
                            </span>
                          )}
                        </span>
                        <BadgeInput ada={ada} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden overflow-hidden rounded-2xl border border-foreground/10 bg-white shadow-sm lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-foreground/10 text-xs text-foreground/60 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
                    <tr>
                      <th scope="col">Pasien</th>
                      <th scope="col">No. HP</th>
                      <th scope="col">Tanggal</th>
                      <th scope="col">Dokter</th>
                      <th scope="col">Rekam medis</th>
                      <th scope="col">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/10 [&_td]:px-4 [&_td]:py-3">
                    {terlihat.map((p) => {
                      const ada = rekamByPendaftaran.has(p.id);
                      return (
                        <tr key={p.id}>
                          <td className="font-semibold text-foreground">
                            {p.nama_pasien ?? "Pasien"}
                          </td>
                          <td>{p.nomor_telepon?.replace(/^\+62/, "0")}</td>
                          <td className="whitespace-nowrap">
                            {p.tanggal && labelTanggal(p.tanggal)}
                          </td>
                          <td>{namaDokter.get(p.dokter_id ?? "")}</td>
                          <td>
                            <BadgeInput ada={ada} />
                          </td>
                          <td className="w-px whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => bukaForm(p)}
                              className="text-left font-medium text-primary underline-offset-4 hover:underline"
                            >
                              {ada ? "Ubah" : "Isi"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {dipilih && form && (
            <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:max-w-2xl">
              <h2 className="font-heading text-sm font-semibold text-foreground">
                {dipilih.nama_pasien ?? "Pasien"}
              </h2>
              <p className="text-xs text-foreground/60">
                {[
                  dipilih.tanggal ? labelTanggal(dipilih.tanggal) : undefined,
                  namaDokter.get(dipilih.dokter_id ?? ""),
                ]
                  .filter(isFilled)
                  .join(" - ")}
              </p>
              {isFilled(dipilih.keluhan) && (
                <p className="text-sm text-foreground/70">
                  Keluhan: {dipilih.keluhan}
                </p>
              )}

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Diagnosis</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Diagnosis"
                  value={form.diagnosis}
                  onChange={(e) =>
                    setForm((f) => (f ? { ...f, diagnosis: e.target.value } : f))
                  }
                  disabled={mengirim}
                  className="resize-y rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">
                  Resep Obat
                </span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Resep obat"
                  value={form.resep_obat}
                  onChange={(e) =>
                    setForm((f) =>
                      f ? { ...f, resep_obat: e.target.value } : f
                    )
                  }
                  disabled={mengirim}
                  className="resize-y rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Catatan</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Catatan"
                  value={form.catatan}
                  onChange={(e) =>
                    setForm((f) => (f ? { ...f, catatan: e.target.value } : f))
                  }
                  disabled={mengirim}
                  className="resize-y rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                />
              </label>

              {galat && (
                <p role="alert" className="text-sm text-red-600">
                  {galat}
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={mengirim || !form.diagnosis.trim()}
                  onClick={() => void kirim()}
                  className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {mengirim ? "Menyimpan..." : "Simpan"}
                </button>
                <button
                  type="button"
                  disabled={mengirim}
                  onClick={() => {
                    setTerpilih(null);
                    setForm(null);
                    setGalat(null);
                  }}
                  className="rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function BadgeInput({ ada }: { ada: boolean }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
        ada
          ? "bg-primary/10 text-primary"
          : "bg-foreground/5 text-foreground/50"
      }`}
    >
      {ada ? "Sudah diinput" : "Belum diinput"}
    </span>
  );
}
