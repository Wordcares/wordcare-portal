import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY } from "@/lib/labels";
import { FORMS } from "@/lib/application-form";
import { publicOptions } from "@/lib/public-options";
import { CATEGORY_ORDER, isCategory } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { ApplicationForm } from "./application-form";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ country?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return isCategory(category) ? { title: FORMS[category].title, description: FORMS[category].intro } : {};
}

export default async function ApplyCategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const form = FORMS[category];
  const options = await publicOptions();
  // Service pages on wordcares.com can link to /apply/study?country=Italy
  const { country } = await searchParams;
  const wanted = typeof country === "string" ? country.trim().toLowerCase() : "";
  const destination = options.countries.find((c) => c.toLowerCase() === wanted);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <nav aria-label="Application type" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 text-center text-sm font-semibold">
        {CATEGORY_ORDER.map((c) => (
          <Link key={c} href={`/apply/${c}`} aria-current={c === category ? "page" : undefined}
            className={cn("rounded-lg px-2 py-2", c === category ? "bg-white text-navy shadow-sm" : "text-slate-600 hover:text-navy")}>
            {CATEGORY[c].short}
          </Link>
        ))}
      </nav>
      <h1 className="mt-8 text-3xl font-bold">{form.title}</h1>
      <p className="mt-2 text-slate-600">{form.intro}</p>
      <ApplicationForm key={category} category={category} countries={options.countries} services={options.services[category]} destination={destination} />
    </div>
  );
}
