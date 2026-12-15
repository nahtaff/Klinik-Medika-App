// Tujuan setelah OTP dari ?next=. Hanya path di aplikasi ini: "//evil.com"
// atau "/\evil.com" dibaca browser sebagai domain lain (open redirect).
export function safeNextPath(next: string | null, fallback = "/status"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
