"use client";

import { useCallback, useId, useState } from "react";
import {
  konfirmasiPendaftaran,
  selesaikanPendaftaran,
  tolakPendaftaran,
  type HasilAksi,
} from "@/lib/admin";
import { tokenAdmin } from "@/lib/admin-token";
import type { Pendaftaran } from "@/lib/firestore";
import { labelTanggal } from "@/lib/hari";
import { buildWhatsAppLink } from "@/lib/whatsapp";

// Aksi satu pendaftaran, dipakai kartu (< lg) dan baris tabel (lg ke atas).
export function useAksiPendaftaran(
  p: Pendaftaran,
  onBerhasil: (teks: string) => void
) {
  const [mengirim, setMengirim] = useState(false);
  const [modeTolak, setModeTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const jalankan = useCallback(
    async (aksi: (token: string) => Promise<HasilAksi>, teksSukses: string) => {
      setGalat(null);
      setMengirim(true);
      try {
        const token = await tokenAdmin();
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

  const nama = p.nama_pasien ?? "Pasien";

  return {
    mengirim,
    modeTolak,
    alasan,
    setAlasan,
    galat,
    bukaTolak: () => setModeTolak(true),
    batalTolak: () => {
      setModeTolak(false);
      setAlasan("");
      setGalat(null);
    },
    konfirmasi: () =>
      void jalankan(
        (token) => konfirmasiPendaftaran(token, p.id),
        `Pendaftaran ${nama} dikonfirmasi.`
      ),
    tolak: () =>
      void jalankan(
        (token) => tolakPendaftaran(token, p.id, alasan),
        `Pendaftaran ${nama} ditolak.`
      ),
    selesaikan: () =>
      void jalankan(
        (token) => selesaikanPendaftaran(token, p.id),
        `Pendaftaran ${nama} ditandai selesai.`
      ),
  };
}

type Aksi = ReturnType<typeof useAksiPendaftaran>;

// "+62812…" -> "0812…"
export function teleponLokal(p: Pendaftaran): string | undefined {
  return p.nomor_telepon?.replace(/^\+62/, "0");
}

export function nomorAntrean(p: Pendaftaran): string | null {
  return p.nomor_antrean != null
    ? String(p.nomor_antrean).padStart(2, "0")
    : null;
}

// Penolakan butuh alasan, jadi tombol Tolak membuka isian singkat ini dulu.
export function FormTolak({ aksi }: { aksi: Aksi }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-foreground/5 p-3">
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        Alasan penolakan
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={200}
        placeholder="Mis. dokter berhalangan"
        value={aksi.alasan}
        onChange={(e) => aksi.setAlasan(e.target.value)}
        disabled={aksi.mengirim}
        className="resize-y rounded-lg border border-foreground/30 bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={aksi.mengirim || !aksi.alasan.trim()}
          onClick={aksi.tolak}
          className="flex-1 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 lg:flex-none"
        >
          {aksi.mengirim ? "Mengirim..." : "Kirim Penolakan"}
        </button>
        <button
          type="button"
          disabled={aksi.mengirim}
          onClick={aksi.batalTolak}
          className="rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium text-foreground disabled:opacity-60"
        >
          Batal
        </button>
      </div>
    </div>
  );
}

// Tombol menyesuaikan status: memenuhi lebar kartu di ponsel, ringkas di tabel.
export function TombolAksi({
  pendaftaran: p,
  aksi,
}: {
  pendaftaran: Pendaftaran;
  aksi: Aksi;
}) {
  const wa = p.nomor_telepon
    ? buildWhatsAppLink(
        p.nomor_telepon,
        `Halo ${p.nama_pasien ?? "Pasien"}, mengenai pendaftaran Anda di Klinik Metro Medika${
          p.tanggal ? ` tanggal ${labelTanggal(p.tanggal)}` : ""
        }.`
      )
    : null;

  return (
    <div className="flex gap-2">
      {p.status === "menunggu" && (
        <>
          <button
            type="button"
            disabled={aksi.mengirim}
            onClick={aksi.konfirmasi}
            className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60 lg:flex-none lg:px-3 lg:py-1.5"
          >
            Konfirmasi
          </button>
          <button
            type="button"
            disabled={aksi.mengirim}
            onClick={aksi.bukaTolak}
            className="flex-1 rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-60 lg:flex-none lg:px-3 lg:py-1.5"
          >
            Tolak
          </button>
        </>
      )}

      {p.status === "dikonfirmasi" && (
        <button
          type="button"
          disabled={aksi.mengirim}
          onClick={aksi.selesaikan}
          className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60 lg:flex-none lg:px-3 lg:py-1.5"
        >
          {aksi.mengirim ? "Memproses..." : "Selesai"}
        </button>
      )}

      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium text-foreground hover:border-primary/40 lg:px-3 lg:py-1.5"
        >
          WA
        </a>
      )}
    </div>
  );
}
