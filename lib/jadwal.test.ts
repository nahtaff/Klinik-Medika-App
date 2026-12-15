import { describe, expect, it } from "vitest";
import {
  groupJadwalByHari,
  kalenderPraktik,
  validasiJadwalPraktik,
  validasiTanggalPraktik,
} from "./jadwal";
import { labelTanggal } from "./hari";

describe("groupJadwalByHari", () => {
  it("menyimpan dua sesi praktik di hari yang sama", () => {
    const jadwal = groupJadwalByHari([
      { hari: "Senin", jam_mulai: "08:00", jam_selesai: "12:00" },
      { hari: "Senin", jam_mulai: "17:00", jam_selesai: "20:00" },
    ]);
    expect(jadwal.get("senin")).toEqual([
      { jam_mulai: "08:00", jam_selesai: "12:00" },
      { jam_mulai: "17:00", jam_selesai: "20:00" },
    ]);
  });

  it("mengenali variasi penulisan nama hari", () => {
    const jadwal = groupJadwalByHari([
      { hari: "Jum'at", jam_mulai: "08:00", jam_selesai: "11:00" },
    ]);
    expect(jadwal.get("jumat")).toEqual([
      { jam_mulai: "08:00", jam_selesai: "11:00" },
    ]);
  });

  it("melewati entri yang tidak lengkap atau harinya tidak dikenal", () => {
    const jadwal = groupJadwalByHari([
      { hari: "Selasa", jam_mulai: "08:00" },
      { hari: "Rabu", jam_mulai: " ", jam_selesai: "12:00" },
      { hari: "Ahad", jam_mulai: "08:00", jam_selesai: "12:00" },
      null,
    ]);
    expect(jadwal.size).toBe(0);
  });

  it("mengembalikan jadwal kosong kalau data tidak ada", () => {
    expect(groupJadwalByHari(undefined).size).toBe(0);
  });
});

// FR-03: status per tanggal dihitung di WIB, juga saat server berjalan di UTC.
describe("kalenderPraktik", () => {
  const jadwal = groupJadwalByHari([
    { hari: "Selasa", jam_mulai: "08:00", jam_selesai: "17:00" },
    { hari: "Kamis", jam_mulai: "08:00", jam_selesai: "17:00" },
  ]);
  // 14 Des 2026 17:30 UTC = Selasa 15 Des 2026 00:30 WIB
  const mulai = new Date("2026-12-14T17:30:00Z");

  it("mulai dari tanggal WIB, bukan tanggal UTC", () => {
    const [pertama] = kalenderPraktik(jadwal, [], mulai);
    expect(pertama).toMatchObject({ tanggal: "2026-12-15", hari: "selasa", status: "tersedia" });
  });

  it("hari tanpa jadwal Tutup, tanggal yang ditandai Berhalangan", () => {
    const hari = kalenderPraktik(jadwal, ["2026-12-17"], mulai, 3);
    expect(hari.map((h) => [h.tanggal, h.status])).toEqual([
      ["2026-12-15", "tersedia"],
      ["2026-12-16", "tutup"],
      ["2026-12-17", "berhalangan"],
    ]);
  });

  it("jadwal kosong: semua Tutup tanpa galat", () => {
    const hari = kalenderPraktik(groupJadwalByHari(undefined), undefined, mulai);
    expect(hari).toHaveLength(14);
    expect(hari.every((h) => h.status === "tutup")).toBe(true);
  });

  it("label tanggal Indonesia", () => {
    expect(labelTanggal("2026-12-15")).toBe("Sel, 15 Des");
  });
});

// FR-07: server hanya menerima tanggal yang benar-benar hari praktik.
describe("validasiTanggalPraktik", () => {
  const jadwal = groupJadwalByHari([
    { hari: "Selasa", jam_mulai: "08:00", jam_selesai: "17:00" },
    { hari: "Kamis", jam_mulai: "08:00", jam_selesai: "17:00" },
  ]);
  const mulai = new Date("2026-12-14T17:30:00Z");
  const kalender = kalenderPraktik(jadwal, ["2026-12-17"], mulai, 7);

  it("menerima hari praktik", () => {
    expect(validasiTanggalPraktik(kalender, "2026-12-15")).toEqual({ ok: true });
  });

  it("menolak hari tutup", () => {
    expect(validasiTanggalPraktik(kalender, "2026-12-16")).toMatchObject({
      ok: false,
      pesan: "Dokter tidak praktik pada tanggal itu.",
    });
  });

  it("menolak tanggal berhalangan", () => {
    expect(validasiTanggalPraktik(kalender, "2026-12-17")).toMatchObject({
      ok: false,
      pesan: "Dokter berhalangan pada tanggal itu.",
    });
  });

  it("menolak tanggal lampau atau di luar rentang", () => {
    expect(validasiTanggalPraktik(kalender, "2026-12-14")).toMatchObject({
      ok: false,
    });
    expect(validasiTanggalPraktik(kalender, "2027-01-05")).toMatchObject({
      ok: false,
    });
  });
});

describe("validasiJadwalPraktik", () => {
  it("merapikan nama hari dan menerima jadwal kosong", () => {
    expect(
      validasiJadwalPraktik([
        { hari: "jum'at", jam_mulai: "08:00", jam_selesai: "11:00" },
      ])
    ).toEqual({
      ok: true,
      jadwal: [{ hari: "Jumat", jam_mulai: "08:00", jam_selesai: "11:00" }],
    });
    expect(validasiJadwalPraktik([])).toEqual({ ok: true, jadwal: [] });
  });

  it("menolak jam selesai yang tidak setelah jam mulai", () => {
    const hasil = validasiJadwalPraktik([
      { hari: "Senin", jam_mulai: "12:00", jam_selesai: "12:00" },
    ]);
    expect(hasil).toMatchObject({ ok: false });
  });

  it("menolak hari atau format jam yang salah", () => {
    expect(
      validasiJadwalPraktik([
        { hari: "Libur", jam_mulai: "08:00", jam_selesai: "12:00" },
      ])
    ).toMatchObject({ ok: false });
    expect(
      validasiJadwalPraktik([
        { hari: "Senin", jam_mulai: "8:00", jam_selesai: "24:00" },
      ])
    ).toMatchObject({ ok: false });
  });
});
