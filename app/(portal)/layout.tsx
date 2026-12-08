import { requireClient } from "@/lib/auth";
import { signedUrl, unreadCount } from "@/lib/queries";
import { PortalShell } from "./portal-shell";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await requireClient();
  const [unread, photo] = await Promise.all([unreadCount(), signedUrl("avatars", client.profile_photo_path, 3600)]);
  return (
    <PortalShell name={client.full_name} code={client.client_code} photo={photo} unread={unread}>
      {children}
    </PortalShell>
  );
}
