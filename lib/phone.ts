// Firebase Phone Auth butuh format E.164 (+62...). Pasien biasanya
// mengetik format lokal (08xx) — normalisasi & validasi di sini supaya
// nomor yang jelas-jelas salah tidak sampai memicu pengiriman OTP.
export function normalizeIndonesianPhone(input: string): string | null {
  const trimmed = input.trim();
  // FR-06.1: huruf/karakter asing berarti nomor salah ketik → tolak, jangan
  // dibuang diam-diam (dulu "08123456789a0" lolos jadi nomor lain).
  if (/[^\d\s()+.-]/.test(trimmed)) return null;
  const digitsOnly = trimmed.replace(/[^\d+]/g, "");

  let national: string;
  if (digitsOnly.startsWith("+62")) {
    national = digitsOnly.slice(3);
  } else if (digitsOnly.startsWith("62")) {
    national = digitsOnly.slice(2);
  } else if (digitsOnly.startsWith("0")) {
    national = digitsOnly.slice(1);
  } else {
    return null;
  }

  // Nomor seluler Indonesia: diawali 8, total 9-13 digit signifikan.
  if (!/^8\d{7,11}$/.test(national)) {
    return null;
  }

  return `+62${national}`;
}

// "+6281234567890" -> "0812-3456-7890", untuk ditampilkan saja.
export function formatNomorLokal(e164: string): string {
  return e164
    .replace(/^\+62/, "0")
    .replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}
