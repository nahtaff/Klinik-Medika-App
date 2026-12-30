import { expect, it } from "vitest";
import { urutkanPendaftaran } from "./urutan";

it("mengurutkan tanggal dulu, lalu nomor antrean, lalu nama", () => {
  const hasil = urutkanPendaftaran([
    { id: "16-02", tanggal: "2026-12-16", nomor_antrean: 2 },
    { id: "16-01", tanggal: "2026-12-16", nomor_antrean: 1 },
    { id: "17-budi", tanggal: "2026-12-17", nama_pasien: "Budi" },
    { id: "17-ani", tanggal: "2026-12-17", nama_pasien: "Ani" },
    { id: "15-01", tanggal: "2026-12-15", nomor_antrean: 1 },
  ]);
  expect(hasil.map((p) => p.id)).toEqual([
    "15-01",
    "16-01",
    "16-02",
    "17-ani",
    "17-budi",
  ]);
});
