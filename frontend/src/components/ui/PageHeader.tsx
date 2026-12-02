interface PageHeaderProps {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
}

export default function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: PageHeaderProps) {
  return (
    <section className="border-b border-[#171717]/10 bg-white px-6 py-12 sm:px-10 lg:py-16">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <div className="mb-5 flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <span className="h-px w-8 bg-[#C85C3B]" />
            {eyebrow}
          </div>

          <h1 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
            {title}
          </h1>

          {description ? (
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#171717]/65 sm:text-base">
              {description}
            </p>
          ) : null}
        </div>

        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </section>
  );
}
