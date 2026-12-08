import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <h1 className="mt-6 text-3xl font-bold">Page not found</h1>
      <p className="max-w-md text-slate-500">The page does not exist, or you do not have permission to view it.</p>
      <Button asChild variant="brand"><Link href="/">Go to home page</Link></Button>
    </div>
  );
}
