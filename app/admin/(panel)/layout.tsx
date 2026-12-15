import { RequireAdmin } from "@/components/admin/RequireAdmin";

// Semua halaman panel berada di grup ini; /admin/login sengaja di luar grup.
export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RequireAdmin>{children}</RequireAdmin>;
}
