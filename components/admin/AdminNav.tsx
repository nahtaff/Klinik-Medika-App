"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarIcon,
  ClipboardPlusIcon,
  DocumentIcon,
  StethoscopeIcon,
} from "@/components/icons";

type NavIcon = (props: { className?: string }) => React.ReactNode;

interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  // Jadwal, Layanan, Rekam Medis menyusul di Tahap 6; sengaja bukan tautan
  // supaya tidak 404 saat diuji.
  siap?: boolean;
}

const ITEMS: NavItem[] = [
  { label: "Pendaftaran", href: "/admin", icon: ClipboardPlusIcon, siap: true },
  { label: "Jadwal", href: "/admin/jadwal", icon: CalendarIcon },
  { label: "Layanan", href: "/admin/layanan", icon: StethoscopeIcon },
  { label: "Rekam Medis", href: "/admin/rekam-medis", icon: DocumentIcon },
];

// Gambar 4.8: navigasi bawah panel admin, terpisah dari navigasi pasien.
export function AdminNav() {
  const pathname = usePathname();

  // Halaman masuk tidak memakai navigasi bawah.
  if (pathname === "/admin/login") return null;

  return (
    <nav
      aria-label="Navigasi admin"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.siap && pathname === item.href;

          if (!item.siap) {
            return (
              <li key={item.label} className="flex-1">
                <span
                  aria-disabled="true"
                  title="Belum tersedia"
                  className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-foreground/25"
                >
                  <Icon className="h-6 w-6" />
                  {item.label}
                </span>
              </li>
            );
          }

          return (
            <li key={item.label} className="flex-1">
              <Link
                href={item.href}
                prefetch={false}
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
