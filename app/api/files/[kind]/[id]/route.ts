import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Secure file download. The row is read with the caller's own session,
 * so Row Level Security decides whether they may see it. A short-lived
 * signed URL (60 seconds) is then issued for the private file.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));

  let path: string | null = null;
  let name = "file";
  if (kind === "document") {
    const { data } = await supabase.from("documents").select("file_path, file_name").eq("id", id).maybeSingle();
    path = data?.file_path ?? null;
    name = data?.file_name ?? name;
  } else if (kind === "receipt") {
    const { data } = await supabase.from("payments").select("receipt_path, receipt_approved, invoice_no").eq("id", id).maybeSingle();
    const { data: isStaff } = await supabase.rpc("is_staff");
    if (data && (data.receipt_approved || isStaff)) {
      path = data.receipt_path;
      name = `receipt-${data.invoice_no}`;
    }
  }
  if (!path) return new NextResponse("Not found", { status: 404 });

  const { data: signed } = await supabase.storage.from("documents").createSignedUrl(path, 60, { download: name });
  if (!signed?.signedUrl) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(signed.signedUrl);
}
