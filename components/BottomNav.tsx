"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarIcon,
  ClipboardPlusIcon,
  DocumentIcon,
  HomeIcon,
  PersonIcon,
} from "@/components/icons";

type NavIcon = (props: { className?: string }) => React.ReactNode;

interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  prefetch?: false;
}

// Gambar 4.3. FAQ dan Layanan dibuka dari Akses Cepat di Beranda.
// Daftar/Status/Akun tanpa prefetch: chunk-nya memuat firebase/auth, yang
// tidak perlu diunduh di setiap halaman publik. Kalau belum masuk,
// RequireAuth mengalihkan ke /login.
const ITEMS: NavItem[] = [
  { label: "Beranda", href: "/", icon: HomeIcon },
  { label: "Jadwal", href: "/jadwal", icon: CalendarIcon },
  { label: "Daftar", href: "/daftar", icon: ClipboardPlusIcon, prefetch: false },
  { label: "Status", href: "/status", icon: DocumentIcon, prefetch: false },
  { label: "Akun", href: "/akun", icon: PersonIcon, prefetch: false },
];

// Layanan dan FAQ dibuka dari Beranda, jadi Beranda tetap aktif (Gambar 4.4).
// Di Vercel, HTML Beranda (ISR) dirender dengan pathname "/index".
function isActive(href: string, pathname: string): boolean {
  if (href !== "/") return pathname.startsWith(href);
  return (
    pathname === "/" ||
    pathname === "/index" ||
    pathname.startsWith("/layanan") ||
    pathname.startsWith("/faq")
  );
}

// Mulai lg navigasi pindah ke header (slot `aksi` di TopBar). Yang tidak
// dipakai display:none, jadi pembaca layar hanya menemukan satu navigasi.
export function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {ITEMS.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                prefetch={item.prefetch}
                aria-current={active ? "page" : undefined}
                className={`flex items-center rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground/70 hover:text-primary"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around">
        {ITEMS.map((item) => {
          const active = isActive(item.href, pathname);
          const Icon = item.icon;
          return (
            <li key={item.label} className="flex-1">
              <Link
                href={item.href}
                prefetch={item.prefetch}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-primary"
                    : "text-foreground/60 hover:text-foreground/80"
                }`}
              >
                <Icon className="h-6 w-6" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
