// Admin SDK hanya untuk server (Server Action/Route Handler). Jangan import
// dari komponen client: kunci service account tidak boleh sampai ke browser.
import { readFileSync } from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";

function serviceAccount() {
  // Vercel: isi JSON service account utuh di env server.
  const fromEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (fromEnv) return JSON.parse(fromEnv);
  // Dev lokal: file yang sama dengan scripts/seed.mjs (gitignored).
  return JSON.parse(
    readFileSync(path.join(process.cwd(), "serviceAccountKey.json"), "utf8")
  );
}

let cached: App | null = null;

// Dibuat saat dipanggil, bukan saat modul di-import: `next build` di Vercel
// tidak perlu kunci service account, hanya request yang benar-benar memakainya.
export function adminApp(): App {
  if (!cached) {
    // getApps() mencegah "app already exists" saat hot reload di dev.
    cached = getApps()[0] ?? initializeApp({ credential: cert(serviceAccount()) });
  }
  return cached;
}
