export function Card({
  title,
  icon,
  children,
  headingLevel = 3,
  polosDiDesktop = false,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  // 2 when the card sits right under the page h1 (FAQ), so levels don't skip
  headingLevel?: 2 | 3;
  // Mulai lg tanpa kotak dan ikon, untuk kolom di dalam satu panel (Beranda)
  polosDiDesktop?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      className={`rounded-2xl border border-foreground/10 bg-white p-4 shadow-sm ${
        polosDiDesktop ? "lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none" : ""
      }`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ${
            polosDiDesktop ? "lg:hidden" : ""
          }`}
        >
          {icon}
        </span>
        <Heading
          className={`font-heading text-sm font-semibold text-foreground ${
            polosDiDesktop ? "lg:text-lg" : ""
          }`}
        >
          {title}
        </Heading>
      </div>
      {children}
    </section>
  );
}
