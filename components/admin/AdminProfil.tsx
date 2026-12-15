"use client";

import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { adminAuth } from "@/lib/auth-admin";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import { PersonIcon } from "@/components/icons";

// Gambar 4.8: tombol profil di header admin. Satu tombol saja — aksi yang
// masuk akal adalah keluar (tidak ada pengaturan profil admin di skripsi ini).
export function AdminProfil() {
  const { user, status } = useAdminAuth();
  const router = useRouter();

  if (status !== "admin" || !user) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await signOut(adminAuth);
        router.replace("/admin/login");
      }}
      className="flex items-center gap-1.5 rounded-full border border-foreground/15 px-3 py-1.5 text-xs font-medium text-foreground/70 transition-colors hover:border-primary/40 hover:text-primary"
    >
      <PersonIcon className="h-4 w-4" />
      Keluar
    </button>
  );
}
