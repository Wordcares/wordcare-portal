import type { Metadata } from "next";
import { CategoryCards } from "@/components/category-cards";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to Wordcare for study, visit visa or immigration guidance.",
};

export default function ApplyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-3xl font-bold">What do you want to apply for?</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Choose one to open its form. It takes a few minutes, and you do not need any documents yet.</p>
      <div className="mt-8"><CategoryCards /></div>
    </div>
  );
}
