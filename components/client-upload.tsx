"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

const ALLOWED = ["application/pdf", "image/jpeg", "image/png", "image/webp", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const MAX_BYTES = 10 * 1024 * 1024;

export function ClientUpload({ documentId, clientId, applicationId }: { documentId: string; clientId: string; applicationId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onFile(file: File) {
    setError(null);
    if (!ALLOWED.includes(file.type)) return setError("Please upload a PDF, JPG, PNG, WEBP or Word file.");
    if (file.size > MAX_BYTES) return setError("The file is larger than 10 MB.");
    setBusy(true);
    const supabase = createClient();
    const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
    const path = `${clientId}/${applicationId}/${crypto.randomUUID()}-${safe}`;
    const up = await supabase.storage.from("documents").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return setError("Upload failed. Please try again.");
    }
    const { error: rpcError } = await supabase.rpc("client_attach_document", {
      p_document_id: documentId,
      p_file_path: path,
      p_file_name: file.name.slice(0, 120),
    });
    setBusy(false);
    if (rpcError) return setError("This document can no longer be uploaded. Please contact Wordcare.");
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <input ref={input} type="file" className="hidden" accept={ALLOWED.join(",")}
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <Button size="sm" variant="brand" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader className="animate-spin" /> : <Upload />} Upload
      </Button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
