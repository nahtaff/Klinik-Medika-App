"use client";

import Link from "next/link";
import { useCallback } from "react";
import { useAuth } from "@/components/AuthProvider";
import { EmptyState, ErrorState, Skeleton } from "@/components/StatusStates";
import {
  loadDoctors,
  loadPendaftaran,
  type Doctor,
  type Pendaftaran,
} from "@/lib/firestore";
import { tanggalWib } from "@/lib/hari";
import { useLoad } from "@/lib/useLoad";
import { DaftarStatus } from "./daftar-status";

// FR-08: pendaftaran milik pasien yang login, tanggal terdekat dulu. Dibaca di
// browser dengan sesi pasien; rules mewajibkan filter nomor_telepon sendiri.
export default function StatusPage() {
  const { user } = useAuth();
  const nomor = user?.phoneNumber ?? null;

  const load = useCallback(async () => {
    if (!nomor) return null;
    const [pendaftaran, doctors] = await Promise.all([
      loadPendaftaran(nomor),
      loadDoctors(),
    ]);
    return { pendaftaran, doctors };
  }, [nomor]);

  const { status, data, retry } = useLoad(load);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6 sm:max-w-lg sm:px-6 md:max-w-2xl lg:max-w-7xl">
      <header className="lg:flex lg:items-center lg:justify-between lg:gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Status Pendaftaran
          </h1>
          <p className="mt-1 text-sm text-foreground/60">Pendaftaran Anda</p>
        </div>
        {data && data.pendaftaran.length > 0 && (
          <Link
            href="/daftar"
            prefetch={false}
            className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground lg:block"
          >
            Daftar Kunjungan
          </Link>
        )}
      </header>

      {status === "loading" && <Skeleton label="Memuat pendaftaran" />}
      {status === "error" && <ErrorState onRetry={retry} />}
      {(status === "success" || status === "empty") && data && (
        <IsiStatus pendaftaran={data.pendaftaran} doctors={data.doctors} />
      )}
    </main>
  );
}

function IsiStatus({
  pendaftaran,
  doctors,
}: {
  pendaftaran: Pendaftaran[];
  doctors: Doctor[];
}) {
  if (pendaftaran.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <EmptyState message="Belum ada pendaftaran kunjungan." />
        <Link
          href="/daftar"
          prefetch={false}
          className="rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground lg:self-start lg:px-8"
        >
          Daftar Kunjungan
        </Link>
      </div>
    );
  }

  return <DaftarStatus daftar={urutTerdekat(pendaftaran)} doctors={doctors} />;
}

// "Terdekat" = tanggal hari ini/berikutnya naik; yang sudah lewat di bawah,
// terbaru dulu. Tanggal tersimpan "YYYY-MM-DD" jadi bisa dibandingkan langsung.
function urutTerdekat(list: Pendaftaran[]): Pendaftaran[] {
  const hariIni = tanggalWib(new Date());
  const tanggal = (p: Pendaftaran) => p.tanggal ?? "";
  const depan = list
    .filter((p) => tanggal(p) >= hariIni)
    .sort((a, b) => tanggal(a).localeCompare(tanggal(b)));
  const lewat = list
    .filter((p) => tanggal(p) < hariIni)
    .sort((a, b) => tanggal(b).localeCompare(tanggal(a)));
  return [...depan, ...lewat];
}
