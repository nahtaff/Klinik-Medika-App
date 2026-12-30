"use client";

import { useCallback, useMemo, useState } from "react";
import { simpanLayanan } from "@/lib/admin-konten";
import { tokenAdmin } from "@/lib/admin-token";
import { loadSemuaLayanan } from "@/lib/firestore-admin";
import type { Service } from "@/lib/firestore";
import { useLoad } from "@/lib/useLoad";
import { BARIS_PANEL, PANEL } from "@/components/admin/panel";
import { AvailabilityBadge } from "@/components/HariIni";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";

type FormLayanan = {
  id: string | null;
  nama: string;
  deskripsi: string;
  keterangan: string;
  aktif: boolean;
};

const FORM_KOSONG: FormLayanan = {
  id: null,
  nama: "",
  deskripsi: "",
  keterangan: "",
  aktif: true,
};

// FR-12. Layanan tidak dihapus, hanya dinonaktifkan, supaya data lama tetap
// utuh. Urutan diisi otomatis (tambahan baru di akhir) dan tidak ditampilkan.
export default function AdminLayananPage() {
  const load = useCallback(async () => loadSemuaLayanan(), []);
  const { status, data, retry } = useLoad(load);
  const layanan = useMemo(() => data ?? [], [data]);

  const [form, setForm] = useState<FormLayanan | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const urutanBerikut = useMemo(
    () => Math.max(0, ...layanan.map((s) => s.urutan ?? 0)) + 1,
    [layanan]
  );

  const bukaUbah = useCallback((s: Service) => {
    setPesan(null);
    setForm({
      id: s.id,
      nama: s.nama ?? "",
      deskripsi: s.deskripsi ?? "",
      keterangan: s.keterangan ?? "",
      aktif: s.aktif !== false,
    });
  }, []);

  const bukaTambah = () => {
    setPesan(null);
    setGalat(null);
    setForm(FORM_KOSONG);
  };

  const kirim = useCallback(async () => {
    if (!form) return;
    setGalat(null);
    setPesan(null);
    setMengirim(true);
    try {
      const token = await tokenAdmin();
      if (!token) {
        setGalat("Sesi admin berakhir. Masuk ulang.");
        return;
      }
      const lama = layanan.find((s) => s.id === form.id);
      const hasil = await simpanLayanan(token, form.id, {
        nama: form.nama,
        deskripsi: form.deskripsi,
        keterangan: form.keterangan,
        aktif: form.aktif,
        urutan: lama?.urutan ?? urutanBerikut,
      });
      if (!hasil.ok) {
        setGalat(hasil.pesan);
        return;
      }
      setPesan(
        form.id ? "Layanan diperbarui." : "Layanan baru ditambahkan."
      );
      setForm(null);
      retry();
    } catch (error) {
      console.error("Gagal menyimpan layanan:", error);
      setGalat("Gagal menyimpan. Periksa koneksi internet lalu coba lagi.");
    } finally {
      setMengirim(false);
    }
  }, [form, layanan, urutanBerikut, retry]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-none">
      <header className="lg:flex lg:items-center lg:justify-between lg:gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Layanan
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Kelola layanan klinik
          </p>
        </div>
        {(status === "success" || status === "empty") && !form && (
          <button
            type="button"
            onClick={bukaTambah}
            className="hidden rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary lg:block"
          >
            + Tambah Layanan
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

      {status === "loading" && <Skeleton label="Memuat layanan" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {(status === "success" || status === "empty") && (
        <>
          <div
            className={`contents ${
              form
                ? "lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-6"
                : "lg:block"
            }`}
          >
            {layanan.length === 0 ? (
              <EmptyState message="Belum ada layanan." />
            ) : (
              <ul className={`flex flex-col gap-2 ${PANEL}`}>
                {layanan.map((s) => (
                  <li
                    key={s.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm ${BARIS_PANEL}`}
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-foreground">
                      {s.nama ?? "Layanan"}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs lg:gap-6 lg:text-sm">
                      <span className="hidden lg:inline-flex">
                        <AvailabilityBadge
                          available={s.aktif !== false}
                          label={s.aktif === false ? "Nonaktif" : "Aktif"}
                        />
                      </span>
                      <span
                        className={`lg:hidden ${
                          s.aktif === false
                            ? "text-foreground/40"
                            : "text-primary"
                        }`}
                      >
                        {s.aktif === false ? "Nonaktif" : "Aktif"}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-foreground/20 lg:hidden"
                      >
                        |
                      </span>
                      <button
                        type="button"
                        disabled={mengirim}
                        onClick={() => bukaUbah(s)}
                        className="font-medium text-primary disabled:opacity-60"
                      >
                        Ubah
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div
              className={`contents lg:sticky lg:top-20 lg:flex-col lg:gap-4 ${
                form ? "lg:flex" : "lg:hidden"
              }`}
            >
              <h2 className="mt-2 text-xs font-semibold uppercase tracking-wide text-foreground/50 lg:hidden">
                Tambah / Ubah Layanan
              </h2>

              {form ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
                  <h2 className="hidden font-heading text-base font-semibold text-foreground lg:block">
                    {form.id ? "Ubah Layanan" : "Tambah Layanan"}
                  </h2>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Nama Layanan
                    </span>
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="Nama layanan"
                      value={form.nama}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, nama: e.target.value } : f))
                      }
                      disabled={mengirim}
                      className="rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-foreground">Deskripsi</span>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      placeholder="Deskripsi"
                      value={form.deskripsi}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, deskripsi: e.target.value } : f
                        )
                      }
                      disabled={mengirim}
                      className="resize-y rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-foreground">Keterangan</span>
                    <input
                      type="text"
                      maxLength={1000}
                      placeholder="Keterangan"
                      value={form.keterangan}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, keterangan: e.target.value } : f
                        )
                      }
                      disabled={mengirim}
                      className="rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={form.aktif}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, aktif: e.target.checked } : f))
                      }
                      disabled={mengirim}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    Tampilkan di halaman Layanan pasien
                  </label>

                  {galat && (
                    <p role="alert" className="text-sm text-red-600">
                      {galat}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={mengirim || !form.nama.trim()}
                      onClick={() => void kirim()}
                      className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                    >
                      {mengirim ? "Menyimpan..." : "Simpan"}
                    </button>
                    <button
                      type="button"
                      disabled={mengirim}
                      onClick={() => {
                        setForm(null);
                        setGalat(null);
                      }}
                      className="rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={bukaTambah}
                  className="rounded-full border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary"
                >
                  + Tambah Layanan
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
