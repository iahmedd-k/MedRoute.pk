import { Suspense } from "react";
import { PublicHeader } from "@/components/layout/public-header";
import { PrimaryLink } from "@/components/marketing/links";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Wordmark } from "@/components/marketing/wordmark";

export default function PublicGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <Suspense
        fallback={
          <header className="border-b border-line bg-paper/92">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
              <Wordmark />
              <PrimaryLink href="/sign-up">Start a plan</PrimaryLink>
            </div>
          </header>
        }
      >
        <PublicHeader />
      </Suspense>
      <div id="content" className="flex flex-1 flex-col">
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
