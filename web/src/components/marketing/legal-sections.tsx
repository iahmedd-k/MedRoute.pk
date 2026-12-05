function anchor(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function LegalSections({
  sections,
  closing,
}: {
  sections: readonly { title: string; body: string }[];
  closing?: React.ReactNode;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[13rem_1fr] lg:gap-16">
      <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
        <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-ink/40 uppercase">
          On this page
        </p>
        <ol className="mt-4 space-y-2.5">
          {sections.map((section, index) => (
            <li key={section.title}>
              <a
                href={`#${anchor(section.title)}`}
                className="flex gap-3 text-sm leading-5 text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine"
              >
                <span className="font-mono text-[11px] text-ink/35">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="max-w-3xl space-y-10">
        {sections.map((section, index) => (
          <section key={section.title} id={anchor(section.title)} className="scroll-mt-28">
            <p className="font-mono text-[11px] tracking-[0.16em] text-moss uppercase">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-2 text-lg font-semibold text-ink">{section.title}</h2>
            <p className="mt-2 text-sm leading-7 text-ink/75">{section.body}</p>
          </section>
        ))}
        {closing}
      </div>
    </div>
  );
}
