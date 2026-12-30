"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { auth } from "@/lib/auth";
import type { Doctor } from "@/lib/firestore";
import { labelTanggal } from "@/lib/hari";
import {
  groupJadwalByHari,
  kalenderPraktik,
  labelSesi,
  type HariKalender,
} from "@/lib/jadwal";
import { buatPendaftaran } from "@/lib/pendaftaran";
import { FotoDokter } from "@/components/FotoDokter";

type Pesan = { jenis: "galat" | "sukses"; teks: string };

export function FormDaftar({ doctors }: { doctors: Doctor[] }) {
  // Satu dokter: langsung terpilih, dropdown tidak perlu dibuka.
  const [dokterId, setDokterId] = useState(
    doctors.length === 1 ? doctors[0].id : ""
  );
  const [tanggal, setTanggal] = useState("");
  const [keluhan, setKeluhan] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<Pesan | null>(null);
  const [hari, setHari] = useState<HariKalender[]>([]);

  const dokter = useMemo(
    () => doctors.find((d) => d.id === dokterId),
    [doctors, dokterId]
  );

  // Tanggal bergantung pada "hari ini", jadi dihitung di browser (server
  // Vercel berjalan di UTC). Sebelum hydration daftar tanggal kosong.
  useEffect(() => {
    if (!dokter) {
      setHari([]);
    } else {
      setHari(
        kalenderPraktik(
          groupJadwalByHari(dokter.jadwal_praktik),
          dokter.tanggal_berhalangan,
          new Date()
        )
      );
    }
    setTanggal("");
  }, [dokter]);

  const tersedia = hari.filter((h) => h.status === "tersedia");
  const terpilih = tersedia.find((h) => h.tanggal === tanggal);

  const kirim = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setPesan(null);

      if (!dokterId) {
        setPesan({ jenis: "galat", teks: "Pilih dokter dulu." });
        return;
      }
      if (!tanggal) {
        setPesan({ jenis: "galat", teks: "Pilih tanggal praktik dulu." });
        return;
      }
      if (!keluhan.trim()) {
        setPesan({ jenis: "galat", teks: "Keluhan wajib diisi." });
        return;
      }

      setMengirim(true);
      try {
        const user = auth.currentUser;
        const token = user ? await user.getIdToken() : null;
        if (!token) {
          setPesan({
            jenis: "galat",
            teks: "Sesi tidak valid. Silakan masuk ulang.",
          });
          return;
        }
        const hasil = await buatPendaftaran(token, dokterId, tanggal, keluhan);
        if (!hasil.ok) {
          setPesan({ jenis: "galat", teks: hasil.pesan });
          return;
        }
        setPesan({
          jenis: "sukses",
          teks: "Pendaftaran terkirim. Tunggu konfirmasi admin klinik.",
        });
        setKeluhan("");
        setTanggal("");
      } catch (error) {
        console.error("Gagal mengirim pendaftaran:", error);
        setPesan({
          jenis: "galat",
          teks: "Gagal mengirim pendaftaran. Periksa koneksi internet lalu coba lagi.",
        });
      } finally {
        setMengirim(false);
      }
    },
    [dokterId, tanggal, keluhan]
  );

  return (
    <form
      onSubmit={kirim}
      className="flex flex-col gap-5 rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:p-6"
    >
      <div className="flex flex-col gap-5">
        {dokter && (
          <div className="hidden items-center gap-4 lg:flex">
            <FotoDokter doctor={dokter} />
            <div className="min-w-0">
              <p className="truncate font-heading text-lg font-bold text-foreground">
                {dokter.nama ?? "Dokter"}
              </p>
              <p className="truncate text-sm text-foreground/60">
                {dokter.spesialisasi}
              </p>
            </div>
          </div>
        )}

        {/* Mulai lg dropdown hanya perlu kalau ada lebih dari satu dokter. */}
        <div
          className={`flex flex-col gap-1.5 ${
            doctors.length === 1 ? "lg:hidden" : ""
          }`}
        >
          <label
            htmlFor="dokter"
            className="text-sm font-medium text-foreground"
          >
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
          <span className="text-sm font-medium text-foreground">
            Tanggal Praktik
          </span>
          {tersedia.length > 0 ? (
            <div
              role="group"
              aria-label="Pilih tanggal praktik"
              className="flex flex-wrap gap-2 lg:grid lg:grid-cols-6"
            >
              {tersedia.map((h) => {
                const aktif = h.tanggal === tanggal;
                const label = labelTanggal(h.tanggal);
                const [namaHari, tgl] = label.split(", ");
                return (
                  <button
                    key={h.tanggal}
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => setTanggal(h.tanggal)}
                    disabled={mengirim}
                    className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors lg:rounded-xl lg:px-1 lg:py-2 ${
                      aktif
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-foreground/20 text-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="lg:hidden">{label}</span>
                    <span className="hidden text-xs font-normal lg:block">
                      {namaHari}
                    </span>
                    <span className="hidden font-semibold whitespace-nowrap lg:block">
                      {tgl}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-foreground/60">
              {dokterId
                ? "Belum ada tanggal praktik dalam 14 hari ke depan."
                : "Pilih dokter untuk melihat tanggal praktik."}
            </p>
          )}
          <p className="text-xs text-foreground/60">
            Hanya hari praktik dokter yang tampil. Tanggal berhalangan tidak
            ditampilkan.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="keluhan"
            className="text-sm font-medium text-foreground"
          >
            Keluhan
          </label>
          <textarea
            id="keluhan"
            rows={4}
            maxLength={500}
            placeholder="Tulis keluhan singkat"
            value={keluhan}
            onChange={(e) => setKeluhan(e.target.value)}
            disabled={mengirim}
            className="resize-y rounded-xl border border-foreground/50 px-3 py-2.5 text-base text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="rounded-xl bg-foreground/5 p-3 text-xs text-foreground/70 lg:p-4">
          {pesan?.jenis !== "sukses" && (
            <p className="mb-1 hidden text-sm font-semibold text-foreground lg:block">
              {terpilih
                ? [
                    labelTanggal(terpilih.tanggal),
                    labelSesi(terpilih.sesi),
                    dokter?.nama,
                  ]
                    .filter(Boolean)
                    .join(", ")
                : "Tanggal belum dipilih"}
            </p>
          )}
          <p>Pendaftaran akan dikonfirmasi admin klinik.</p>
        </div>

        {pesan && (
          <p
            role={pesan.jenis === "galat" ? "alert" : "status"}
            className={`text-sm ${
              pesan.jenis === "galat" ? "text-red-600" : "text-primary"
            }`}
          >
            {pesan.teks}
          </p>
        )}

        {pesan?.jenis === "sukses" ? (
          <Link
            href="/status"
            prefetch={false}
            className="rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground"
          >
            Lihat Status Pendaftaran
          </Link>
        ) : (
          <button
            type="submit"
            disabled={mengirim}
            className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {mengirim ? "Mengirim..." : "Daftar"}
          </button>
        )}
      </div>
    </form>
  );
}
