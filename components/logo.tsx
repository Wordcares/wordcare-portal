
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  light = false,
  href = "/",
  className,
}: {
  light?: boolean;
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2.5", className)}
      aria-label="Wordcare Immigration & Education"
    >
      <Image
        src="/wordcare-logo.jpeg"
        alt="Wordcare Immigration & Education"
        width={180}
        height={70}
        priority
        className="h-10 w-auto object-contain"
      />
    </Link>
  );
}
