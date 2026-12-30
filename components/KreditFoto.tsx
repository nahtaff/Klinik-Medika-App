// Atribusi wajib lisensi CC BY 2.0. Kedua file di app/_foto adalah potongan
// dari satu foto yang sama; kreditnya cukup di halaman FAQ.
const SUMBER =
  "https://commons.wikimedia.org/wiki/File:Female_doctor_writing_in_her_planner_from_above.jpg";

export function KreditFoto() {
  return (
    <p className="text-xs text-foreground/60">
      Foto Beranda dan Jadwal:{" "}
      <a
        href={SUMBER}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-primary"
      >
        Shixart1985 (Nenad Stojković)
      </a>
      ,{" "}
      <a
        href="https://creativecommons.org/licenses/by/2.0/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-primary"
      >
        CC BY 2.0
      </a>
      , dipotong
    </p>
  );
}
