"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { simpanJadwalPraktik, ubahTanggalBerhalangan } from "@/lib/admin-konten";
import { tokenAdmin } from "@/lib/admin-token";
import { loadDoctors } from "@/lib/firestore";
import {
  HARI_LABEL,
  HARI_URUTAN,
  hariIniKey,
  labelTanggal,
  normalizeHari,
  tanggalWib,
} from "@/lib/hari";
import type { JadwalEntry } from "@/lib/jadwal";
import { useLoad } from "@/lib/useLoad";
import { BARIS_PANEL, PANEL } from "@/components/admin/panel";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";

type FormJadwal = { hari: string; jam_mulai: string; jam_selesai: string };

// Urut tampilan: Senin–Minggu, lalu jam mulai. Data dari Console bisa acak.
function urutkan(entries: JadwalEntry[]): JadwalEntry[] {
  const posisi = (entry: JadwalEntry) => {
    const hari = normalizeHari(entry.hari ?? "");
    return hari ? HARI_URUTAN.indexOf(hari) : HARI_URUTAN.length;
  };
  return [...entries].sort(
    (a, b) =>
      posisi(a) - posisi(b) ||
      (a.jam_mulai ?? "").localeCompare(b.jam_mulai ?? "")
  );
}

const FORM_KOSONG: FormJadwal = {
  hari: "Senin",
  jam_mulai: "08:00",
  jam_selesai: "12:00",
};

// FR-11. Satu dokter dipilih dulu; seluruh jadwalnya disimpan sekaligus
// (Server Action memvalidasi jam dan nama hari).
export default function AdminJadwalPage() {
  const load = useCallback(async () => loadDoctors(), []);
  const { status, data, retry } = useLoad(load);
  const doctors = useMemo(() => data ?? [], [data]);

  const [dokterId, setDokterId] = useState("");
  const dokter = useMemo(
    () => doctors.find((d) => d.id === dokterId),
    [doctors, dokterId]
  );

  const [jadwal, setJadwal] = useState<JadwalEntry[]>([]);
  const [berhalangan, setBerhalangan] = useState<string[]>([]);
  const [form, setForm] = useState<FormJadwal | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [tanggalBaru, setTanggalBaru] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  // Satu dokter di klinik ini: langsung dipilih.
  useEffect(() => {
    if (!dokterId && doctors.length === 1) setDokterId(doctors[0].id);
  }, [doctors, dokterId]);

  // Ganti dokter = mulai dari data dokter itu, tutup form yang terbuka.
  useEffect(() => {
    setJadwal(urutkan(dokter?.jadwal_praktik ?? []));
    setBerhalangan([...(dokter?.tanggal_berhalangan ?? [])].sort());
    setForm(null);
    setEditIndex(null);
    setTanggalBaru("");
    setPesan(null);
    setGalat(null);
  }, [dokter]);

  const jalankan = useCallback(
    async (aksi: (token: string) => Promise<{ ok: boolean; pesan?: string }>) => {
      setGalat(null);
      setPesan(null);
      setMengirim(true);
      try {
        const token = await tokenAdmin();
        if (!token) {
          setGalat("Sesi admin berakhir. Masuk ulang.");
          return false;
        }
        const hasil = await aksi(token);
        if (!hasil.ok) {
          setGalat(hasil.pesan ?? "Gagal menyimpan.");
          return false;
        }
        return true;
      } catch (error) {
        console.error("Gagal menyimpan jadwal:", error);
        setGalat("Gagal menyimpan. Periksa koneksi internet lalu coba lagi.");
        return false;
      } finally {
        setMengirim(false);
      }
    },
    []
  );

  const simpanDaftar = useCallback(
    async (next: JadwalEntry[], teks: string) => {
      if (!dokterId) return;
      const berhasil = await jalankan((token) =>
        simpanJadwalPraktik(token, dokterId, next)
      );
      if (berhasil) {
        setJadwal(next);
        setForm(null);
        setEditIndex(null);
        setPesan(teks);
      }
    },
    [dokterId, jalankan]
  );

  const simpanForm = useCallback(() => {
    if (!form) return;
    const entries = [...jadwal];
    if (editIndex === null) entries.push(form);
    else entries[editIndex] = form;
    void simpanDaftar(entries, "Jadwal praktik disimpan.");
  }, [form, jadwal, editIndex, simpanDaftar]);

  const hapusJadwal = useCallback(
    (index: number) => {
      const entries = jadwal.filter((_, i) => i !== index);
      void simpanDaftar(entries, "Jadwal dihapus.");
    },
    [jadwal, simpanDaftar]
  );

  const tambahBerhalangan = useCallback(async () => {
    if (!dokterId) return;
    if (!tanggalBaru) {
      setGalat("Pilih tanggal dulu.");
      return;
    }
    const berhasil = await jalankan((token) =>
      ubahTanggalBerhalangan(token, dokterId, tanggalBaru, true)
    );
    if (berhasil) {
      setBerhalangan((lama) =>
        [...new Set([...lama, tanggalBaru])].sort()
      );
      setTanggalBaru("");
      setPesan(`Tanggal ${labelTanggal(tanggalBaru)} ditandai berhalangan.`);
    }
  }, [dokterId, tanggalBaru, jalankan]);

  const hapusBerhalangan = useCallback(
    async (tanggal: string) => {
      if (!dokterId) return;
      const berhasil = await jalankan((token) =>
        ubahTanggalBerhalangan(token, dokterId, tanggal, false)
      );
      if (berhasil) {
        setBerhalangan((lama) => lama.filter((t) => t !== tanggal));
        setPesan(`Tanggal ${labelTanggal(tanggal)} tidak lagi berhalangan.`);
      }
    },
    [dokterId, jalankan]
  );

  const hariIni = hariIniKey();
  const berhalanganHariIni = berhalangan.includes(tanggalWib(new Date()));

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-none">
      <header>
        <h1 className="font-heading text-2xl font-bold text-primary">
          Jadwal Dokter
        </h1>
        <p className="mt-1 text-sm text-foreground/60">Kelola jadwal praktik</p>
      </header>

      {status === "loading" && <Skeleton label="Memuat jadwal" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {(status === "success" || status === "empty") && doctors.length === 0 && (
        <EmptyState message="Data dokter belum tersedia." />
      )}

      {(status === "success" || status === "empty") && doctors.length > 0 && (
        <>
          <div className="flex flex-col gap-1.5 lg:max-w-sm">
            <label htmlFor="dokter" className="text-sm font-medium text-foreground">
              Dokter
            </label>
            <select
              id="dokter"
              value={dokterId}
              onChange={(e) => setDokterId(e.target.value)}
              className="rounded-xl border border-foreground/30 bg-white px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
            >
              <option value="" disabled>
                Pilih dokter
              </option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama ?? "Dokter"}
                </option>
              ))}
            </select>
          </div>

          {pesan && (
            <p role="status" className="rounded-xl bg-primary/10 p-3 text-sm font-medium text-primary">
              {pesan}
            </p>
          )}
          {galat && (
            <p role="alert" className="text-sm text-red-600">
              {galat}
            </p>
          )}

          {dokterId ? (
            <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
              <div className="contents lg:flex lg:flex-col lg:gap-4">
                <h2 className="hidden font-heading text-base font-semibold text-foreground lg:block">
                  Jadwal Praktik
                </h2>
                <ul className={`flex flex-col gap-2 ${PANEL}`}>
                  {jadwal.length === 0 && (
                    <li
                      className={`rounded-2xl border border-foreground/10 bg-white p-4 text-sm text-foreground/60 ${BARIS_PANEL}`}
                    >
                      Belum ada jadwal praktik.
                    </li>
                  )}
                  {jadwal.map((entry, index) => {
                    const aktif = normalizeHari(entry.hari ?? "") === hariIni;
                    return (
                      <li
                        key={`${entry.hari}-${entry.jam_mulai}-${index}`}
                        aria-current={aktif ? "date" : undefined}
                        className={`flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm ${BARIS_PANEL} ${
                          aktif ? "lg:bg-primary/10" : ""
                        }`}
                      >
                        <span className="text-sm text-foreground lg:flex lg:flex-1 lg:items-baseline lg:justify-between lg:gap-3">
                          <span className={aktif ? "lg:font-semibold lg:text-primary" : ""}>
                            {entry.hari}
                            {aktif && (
                              <span className="ml-2 hidden text-xs font-medium lg:inline">
                                {berhalanganHariIni
                                  ? "Hari ini, berhalangan"
                                  : "Hari ini"}
                              </span>
                            )}
                          </span>{" "}
                          <span className="font-medium lg:hidden">
                            [{entry.jam_mulai}-{entry.jam_selesai}]
                          </span>
                          <span className="hidden font-medium tabular-nums lg:inline">
                            {entry.jam_mulai} - {entry.jam_selesai}
                          </span>
                        </span>
                        <span className="flex shrink-0 gap-3 text-xs font-medium lg:ml-5 lg:gap-4 lg:text-sm">
                          <button
                            type="button"
                            disabled={mengirim}
                            onClick={() => {
                              setForm({
                                hari: entry.hari ?? "Senin",
                                jam_mulai: entry.jam_mulai ?? "08:00",
                                jam_selesai: entry.jam_selesai ?? "12:00",
                              });
                              setEditIndex(index);
                            }}
                            className="text-primary disabled:opacity-60"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            disabled={mengirim}
                            onClick={() => hapusJadwal(index)}
                            className="text-red-600 disabled:opacity-60"
                          >
                            Hapus
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {form ? (
                  <FormJadwal
                    form={form}
                    ubah={editIndex !== null}
                    mengirim={mengirim}
                    onUbah={setForm}
                    onSimpan={simpanForm}
                    onBatal={() => {
                      setForm(null);
                      setEditIndex(null);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditIndex(null);
                      setForm(FORM_KOSONG);
                      setGalat(null);
                    }}
                    className="rounded-full border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary lg:self-start lg:py-2"
                  >
                    + Tambah Jadwal
                  </button>
                )}
              </div>

              <div className="contents lg:flex lg:flex-col lg:gap-4">
                <h2 className="mt-2 text-xs font-semibold uppercase tracking-wide text-foreground/50 lg:mt-0 lg:font-heading lg:text-base lg:normal-case lg:tracking-normal lg:text-foreground">
                  Tanggal Berhalangan
                </h2>
                <ul className={`flex flex-col gap-2 ${PANEL}`}>
                  {berhalangan.length === 0 && (
                    <li
                      className={`rounded-2xl border border-foreground/10 bg-white p-4 text-sm text-foreground/60 ${BARIS_PANEL}`}
                    >
                      Belum ada tanggal berhalangan.
                    </li>
                  )}
                  {berhalangan.map((tanggal) => (
                    <li
                      key={tanggal}
                      className={`flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm ${BARIS_PANEL}`}
                    >
                      <span className="text-sm text-foreground">
                        {labelTanggal(tanggal)}
                      </span>
                      <button
                        type="button"
                        disabled={mengirim}
                        onClick={() => void hapusBerhalangan(tanggal)}
                        className="text-xs font-medium text-red-600 disabled:opacity-60 lg:text-sm"
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-2 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
                  <label htmlFor="tanggal" className="text-sm font-medium text-foreground">
                    Tanggal berhalangan baru
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="tanggal"
                      type="date"
                      value={tanggalBaru}
                      onChange={(e) => setTanggalBaru(e.target.value)}
                      disabled={mengirim}
                      className="min-w-0 flex-1 rounded-xl border border-foreground/30 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      disabled={mengirim || !tanggalBaru}
                      onClick={() => void tambahBerhalangan()}
                      className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                    >
                      Tandai
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-foreground/60">
              Pilih dokter untuk melihat jadwalnya.
            </p>
          )}
        </>
      )}
    </main>
  );
}

function FormJadwal({
  form,
  ubah,
  mengirim,
  onUbah,
  onSimpan,
  onBatal,
}: {
  form: FormJadwal;
  ubah: boolean;
  mengirim: boolean;
  onUbah: (form: FormJadwal) => void;
  onSimpan: () => void;
  onBatal: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm">
      <h2 className="font-heading text-sm font-semibold text-foreground">
        {ubah ? "Ubah Jadwal" : "Tambah Jadwal"}
      </h2>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Hari</span>
          <select
            value={form.hari}
            onChange={(e) => onUbah({ ...form, hari: e.target.value })}
            disabled={mengirim}
            className="rounded-xl border border-foreground/30 bg-white px-3 py-2 text-base text-foreground outline-none focus:border-primary"
          >
            {HARI_URUTAN.map((hari) => (
              <option key={hari} value={HARI_LABEL[hari]}>
                {HARI_LABEL[hari]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Jam mulai</span>
          <input
            type="time"
            value={form.jam_mulai}
            onChange={(e) => onUbah({ ...form, jam_mulai: e.target.value })}
            disabled={mengirim}
            className="rounded-xl border border-foreground/30 px-3 py-2 text-base text-foreground outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Jam selesai</span>
          <input
            type="time"
            value={form.jam_selesai}
            onChange={(e) => onUbah({ ...form, jam_selesai: e.target.value })}
            disabled={mengirim}
            className="rounded-xl border border-foreground/30 px-3 py-2 text-base text-foreground outline-none focus:border-primary"
          />
        </label>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={mengirim}
          onClick={onSimpan}
          className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {mengirim ? "Menyimpan..." : "Simpan"}
        </button>
        <button
          type="button"
          disabled={mengirim}
          onClick={onBatal}
          className="rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
