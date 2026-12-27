import { HelpWidget } from "@/components/help-widget";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <HelpWidget chatEnabled={Boolean(process.env.ANTHROPIC_API_KEY)} />
    </div>
  );
}
