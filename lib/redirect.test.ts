import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

// FR-06.2: setelah OTP kembali ke halaman yang dipilih, tapi tidak ke situs lain.
describe("safeNextPath", () => {
  it.each(["/daftar", "/status", "/akun"])("menerima %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it("ke /status tanpa next", () => {
    expect(safeNextPath(null)).toBe("/status");
  });

  it.each([
    ["", "kosong"],
    ["https://evil.com", "URL lengkap"],
    ["//evil.com", "protocol-relative"],
    ["/\\evil.com", "backslash"],
    ["daftar", "tanpa garis miring"],
  ])("menolak %s (%s)", (next) => {
    expect(safeNextPath(next)).toBe("/status");
  });
});
