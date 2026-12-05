import { PrimaryLink, SecondaryLink } from "@/components/marketing/links";

export function CloseBand({
  title,
  body,
  primaryHref = "/sign-up",
  primaryLabel = "Create your plan",
  secondaryHref,
  secondaryLabel,
}: {
  title: string;
  body?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="mt-16 flex flex-col gap-6 rounded-xl bg-ink px-6 py-8 text-paper sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-xl">
        <p className="font-serif text-2xl leading-snug sm:text-3xl">{title}</p>
        {body ? <p className="mt-3 text-sm leading-6 text-paper/70">{body}</p> : null}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <PrimaryLink href={primaryHref} light>
          {primaryLabel}
        </PrimaryLink>
        {secondaryHref && secondaryLabel ? (
          <SecondaryLink href={secondaryHref} onDark>
            {secondaryLabel}
          </SecondaryLink>
        ) : null}
      </div>
    </div>
  );
}
