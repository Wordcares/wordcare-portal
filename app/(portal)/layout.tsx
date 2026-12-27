import { requireClient } from "@/lib/auth";
import { clientCategory, signedUrl, unreadCount } from "@/lib/queries";
import { HelpWidget } from "@/components/help-widget";
import { PortalShell } from "./portal-shell";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await requireClient();
  const [unread, photo, category] = await Promise.all([unreadCount(), signedUrl("avatars", client.profile_photo_path, 3600), clientCategory()]);
  return (
    <PortalShell name={client.full_name} code={client.client_code} photo={photo} unread={unread}>
      {children}
      <HelpWidget chatEnabled={Boolean(process.env.ANTHROPIC_API_KEY)} clientCategory={category} />
    </PortalShell>
  );
}
