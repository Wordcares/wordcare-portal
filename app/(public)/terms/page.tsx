import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-5 px-4 py-14 text-slate-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold">
      <h1 className="text-3xl font-bold">Terms &amp; Conditions</h1>
      <p className="text-sm text-slate-500">Please have these terms reviewed by your legal adviser before publishing.</p>
      <h2>1. The portal</h2>
      <p>The Wordcare Client Portal lets Wordcare clients view the status of their applications, documents, appointments and payments. It is provided as a convenience and does not replace written advice from your counsellor.</p>
      <h2>2. Your account</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Keep your password confidential. Do not share your login with anyone.</li>
        <li>Tell us immediately if you think someone else has accessed your account.</li>
        <li>We may suspend access to protect your account or our systems.</li>
      </ul>
      <h2>3. Accuracy of information</h2>
      <p>We update the portal as quickly as possible, but statuses may change before they appear here. Decisions on visas, admissions and permits are made only by the relevant embassy, university, employer or government authority. Wordcare does not guarantee any outcome.</p>
      <h2>4. Documents you upload</h2>
      <p>You confirm that any document you upload is genuine and complete. Submitting false or altered documents may lead to refusal of your application and termination of our services.</p>
      <h2>5. Fees</h2>
      <p>Fees, refunds and payment terms are governed by your signed service agreement with Wordcare. Payment information in the portal is for your reference.</p>
      <h2>6. Changes</h2>
      <p>We may update these terms. Continued use of the portal after changes means you accept the updated terms.</p>
      <h2>7. Governing law</h2>
      <p>These terms are governed by the laws of Pakistan, and the courts of Lahore have jurisdiction.</p>
    </article>
  );
}
