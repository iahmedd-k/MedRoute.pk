import { PublicHeader } from "@/components/layout/public-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function AuthGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <PublicHeader />
      <div id="content" className="flex flex-1 flex-col">
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
