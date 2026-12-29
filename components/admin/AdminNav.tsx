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
}

const ITEMS: NavItem[] = [
  { label: "Pendaftaran", href: "/admin", icon: ClipboardPlusIcon },
  { label: "Jadwal", href: "/admin/jadwal", icon: CalendarIcon },
  { label: "Layanan", href: "/admin/layanan", icon: StethoscopeIcon },
  { label: "Rekam Medis", href: "/admin/rekam-medis", icon: DocumentIcon },
];

// Mulai lg: menu di sisi kiri. Letaknya di DOM sebelum konten supaya urutan
// Tab sama dengan urutan yang terlihat.
export function AdminSidebar() {
  const pathname = usePathname();

  if (pathname === "/admin/login") return null;

  return (
    <nav
      aria-label="Navigasi admin"
      className="hidden w-56 shrink-0 border-r border-foreground/10 py-6 pr-4 pl-6 lg:block"
    >
      <ul className="sticky top-20 flex flex-col gap-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <li key={item.label}>
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground/70 hover:text-primary"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Gambar 4.8: navigasi bawah panel admin, terpisah dari navigasi pasien.
export function AdminNav() {
  const pathname = usePathname();

  // Halaman masuk tidak memakai navigasi bawah.
  if (pathname === "/admin/login") return null;

  return (
    <nav
      aria-label="Navigasi admin"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around md:max-w-2xl">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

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
