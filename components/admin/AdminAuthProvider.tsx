"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { adminAuth } from "@/lib/auth-admin";
import { loadProfilAdmin } from "@/lib/firestore-admin";

type AdminStatus = "loading" | "unauthenticated" | "admin" | "bukanAdmin";

interface AdminAuthValue {
  user: User | null;
  status: AdminStatus;
}

const AdminAuthContext = createContext<AdminAuthValue>({
  user: null,
  status: "loading",
});

// FR-09: login email + kata sandi, lalu dicek peran di users/{uid}.peran.
// Client tidak bisa menulis dokumen users (rules), jadi peran tidak bisa
// dieskalasi dari aplikasi. Aksi tulis tetap diverifikasi ulang di server.
export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AdminStatus>("loading");

  useEffect(
    () =>
      onAuthStateChanged(adminAuth, async (firebaseUser) => {
        setUser(firebaseUser);
        if (!firebaseUser) {
          setStatus("unauthenticated");
          return;
        }
        setStatus("loading");
        try {
          const profil = await loadProfilAdmin(firebaseUser.uid);
          setStatus(profil?.peran === "admin" ? "admin" : "bukanAdmin");
        } catch (error) {
          console.error("Gagal memeriksa peran admin:", error);
          setStatus("bukanAdmin");
        }
      }),
    []
  );

  return (
    <AdminAuthContext.Provider value={{ user, status }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
