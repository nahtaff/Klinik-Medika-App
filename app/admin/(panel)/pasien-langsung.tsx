"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { adminAuth } from "@/lib/auth-admin";
import { tambahPasienLangsung } from "@/lib/admin";
import type { Doctor } from "@/lib/firestore";
import { labelTanggal } from "@/lib/hari";
import {
  groupJadwalByHari,
  kalenderPraktik,
  type HariKalender,
} from "@/lib/jadwal";

// FR-10.2: pasien datang langsung — admin mengisi nama + nomor HP, sistem
// langsung mengonfirmasi dan memberi nomor antrean. Tanggal default hari ini
// (atau hari praktik berikutnya kalau hari ini tutup).
export function PasienLangsung({
  doctors,
  onSukses,
  onBatal,
}: {
  doctors: Doctor[];
  onSukses: (teks: string) => void;
  onBatal: () => void;
}) {
  const [nama, setNama] = useState("");
  const [nomor, setNomor] = useState("");
  const [dokterId, setDokterId] = useState(
    doctors.length === 1 ? doctors[0].id : ""
  );
  const [tanggal, setTanggal] = useState("");
  const [keluhan, setKeluhan] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [hari, setHari] = useState<HariKalender[]>([]);

  const dokter = useMemo(
    () => doctors.find((d) => d.id === dokterId),
    [doctors, dokterId]
  );

  useEffect(() => {
    const kalender = dokter
      ? kalenderPraktik(
          groupJadwalByHari(dokter.jadwal_praktik),
          dokter.tanggal_berhalangan,
          new Date()
        )
      : [];
    setHari(kalender);
    setTanggal(kalender.find((h) => h.status === "tersedia")?.tanggal ?? "");
  }, [dokter]);

  const tersedia = hari.filter((h) => h.status === "tersedia");

  const kirim = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setGalat(null);

      if (!nama.trim()) {
        setGalat("Nama pasien wajib diisi.");
        return;
      }
      if (!nomor.trim()) {
        setGalat("Nomor HP wajib diisi.");
        return;
      }
      if (!dokterId || !tanggal) {
        setGalat("Pilih dokter dan tanggal praktik.");
        return;
      }

      setMengirim(true);
      try {
        const sesi = adminAuth.currentUser;
        const token = sesi ? await sesi.getIdToken() : null;
        if (!token) {
          setGalat("Sesi admin berakhir. Masuk ulang.");
          return;
        }
        const hasil = await tambahPasienLangsung(
          token,
          nama,
          nomor,
          dokterId,
          tanggal,
          keluhan
        );
        if (!hasil.ok) {
          setGalat(hasil.pesan);
          return;
        }
        onSukses(
          `Pendaftaran ${nama.trim()} dikonfirmasi. Nomor antrean ${hasil.nomorAntrean}.`
        );
        setNama("");
        setNomor("");
        setKeluhan("");
      } catch (error) {
        console.error("Gagal menambah pasien langsung:", error);
        setGalat("Gagal menyimpan. Periksa koneksi internet lalu coba lagi.");
      } finally {
        setMengirim(false);
      }
    },
    [nama, nomor, dokterId, tanggal, keluhan, onSukses]
  );

  return (
    <form
      onSubmit={kirim}
      className="flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm"
    >
      <h2 className="font-heading text-sm font-semibold text-foreground">
        Pasien Datang Langsung
      </h2>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nama" className="text-sm font-medium text-foreground">
          Nama Pasien
        </label>
        <input
          id="nama"
          type="text"
          maxLength={100}
          placeholder="Nama pasien"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          disabled={mengirim}
          className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nomor" className="text-sm font-medium text-foreground">
          Nomor HP
        </label>
        <input
          id="nomor"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="08xxxxxxxxxx"
          value={nomor}
          onChange={(e) => setNomor(e.target.value)}
          disabled={mengirim}
          className="rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
        <p className="text-xs text-foreground/60">
          Nomor ini yang nanti menyambungkan pendaftaran ke akun pasien saat
          masuk dengan OTP.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="dokter" className="text-sm font-medium text-foreground">
          Dokter
        </label>
        <select
          id="dokter"
          value={dokterId}
          onChange={(e) => setDokterId(e.target.value)}
          disabled={mengirim}
          className="rounded-xl border border-foreground/50 bg-white px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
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

      <div className="flex flex-col gap-1.5">
        <label htmlFor="tanggal" className="text-sm font-medium text-foreground">
          Tanggal Praktik
        </label>
        {tersedia.length > 0 ? (
          <select
            id="tanggal"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            disabled={mengirim}
            className="rounded-xl border border-foreground/50 bg-white px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
          >
            {tersedia.map((h) => (
              <option key={h.tanggal} value={h.tanggal}>
                {labelTanggal(h.tanggal)}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-foreground/60">
            Belum ada tanggal praktik dalam 14 hari ke depan.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="keluhan"
          className="text-sm font-medium text-foreground"
        >
          Keluhan (opsional)
        </label>
        <textarea
          id="keluhan"
          rows={3}
          maxLength={500}
          placeholder="Keluhan singkat"
          value={keluhan}
          onChange={(e) => setKeluhan(e.target.value)}
          disabled={mengirim}
          className="resize-y rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      {galat && (
        <p role="alert" className="text-sm text-red-600">
          {galat}
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={mengirim || tersedia.length === 0}
          className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {mengirim ? "Menyimpan..." : "Simpan & Konfirmasi"}
        </button>
        <button
          type="button"
          onClick={onBatal}
          disabled={mengirim}
          className="rounded-full border border-foreground/15 px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-60"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
