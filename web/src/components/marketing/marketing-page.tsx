import { Reveal } from "@/components/marketing/reveal";

export function MarketingPage({
  kicker,
  title,
  lede,
  children,
}: {
  kicker: string;
  title: string;
  lede: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1">
      <Reveal>
        <header className="border-b border-line">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-moss uppercase">
              {kicker}
            </p>
            <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.08] font-medium tracking-tight text-ink sm:text-5xl">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-ink/70">{lede}</p>
          </div>
        </header>
      </Reveal>
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">{children}</div>
    </main>
  );
}
