import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { CONTACT } from "@/lib/contact";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="flex items-center gap-2 text-sm font-medium sm:gap-3">
          <Link href="/contact" className="hidden px-2 text-slate-600 hover:text-navy sm:inline">Contact</Link>
          <a href={CONTACT.website} className="hidden px-2 text-slate-600 hover:text-navy sm:inline">wordcares.com</a>
          <Button asChild variant="outline" size="sm">
            <Link href="/login">Client Login</Link>
          </Button>
          <Button asChild variant="brand" size="sm">
            <Link href="/apply">Apply</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div className="space-y-3">
          <Logo light />
          <p className="text-sm">Wordcare Consultants Pvt Ltd.
            <br />
            Study, immigration and visit visa guidance.</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Contact</p>
          <p className="flex items-center gap-2"><Phone className="size-4" /> {CONTACT.phone}</p>
          <p className="flex items-center gap-2"><Mail className="size-4" /> {CONTACT.email}</p>
          <p className="flex items-center gap-2"><MapPin className="size-4" /> {CONTACT.address}</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Portal</p>
          <p><Link href="/apply" className="hover:text-white">Apply</Link></p>
          <p><Link href="/login" className="hover:text-white">Client Login</Link></p>
          <p><Link href="/contact" className="hover:text-white">Contact Wordcare</Link></p>
          <p><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></p>
          <p><Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link></p>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Wordcare Consultants (SMC-PVT) Ltd. All rights reserved.
      </p>
    </footer>
  );
}
