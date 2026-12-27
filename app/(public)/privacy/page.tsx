import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-5 px-4 py-14 text-slate-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Wordcare Consultants (SMC-PVT) Ltd., Lahore, Pakistan. Please have this policy reviewed by your legal adviser before publishing.</p>
      <h2>1. Who we are</h2>
      <p>Wordcare Consultants (SMC-PVT) Ltd. (&ldquo;Wordcare&rdquo;, &ldquo;we&rdquo;) provides study, immigration and visit visa consultancy services. This policy explains how we handle personal information in the Wordcare Client Portal.</p>
      <h2>2. Information we collect</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Identity and contact details: name, passport number, CNIC, date of birth, phone, email and address.</li>
        <li>Application information: education, employment, travel history, financial and family documents you provide.</li>
        <li>Application form answers: what you tell us in the study, visit or immigration form, before you become a client.</li>
        <li>Account information: login activity and security logs.</li>
      </ul>
      <h2>3. How we use it</h2>
      <p>We use your information only to provide our services: preparing and tracking your applications, communicating with universities, employers, embassies and authorities on your instruction, keeping you updated, issuing invoices and meeting legal obligations.</p>
      <h2>4. How we protect it</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Documents are stored in private, encrypted storage and are only shown through short-lived secure links.</li>
        <li>Passport numbers are never used as passwords and are masked on screen.</li>
        <li>Only authorised Wordcare staff can see your file, according to their role. All changes are logged.</li>
        <li>Passwords are stored as secure hashes; we never see them.</li>
      </ul>
      <h2>5. Sharing</h2>
      <p>We share information only with the institutions and authorities involved in your application, with service providers who host our systems under confidentiality, or where the law requires. We do not sell your data.</p>
      <p>Questions typed into the automated assistant are sent to Anthropic, the company that provides the AI service, to write a reply. We do not save these conversations in the portal, and our provider may keep them for a limited time under its own terms. Please do not type passport, CNIC or card numbers there. Messages you send on WhatsApp are also handled by WhatsApp under its own terms.</p>
      <h2>6. How long we keep it</h2>
      <p>We keep your records for as long as your file is active and for a reasonable period afterwards to meet legal, accounting and dispute-resolution requirements, after which they are deleted.</p>
      <h2>7. Your rights</h2>
      <p>You may ask to see, correct or delete your information, or withdraw consent for optional uses, by contacting us. Some records must be kept by law.</p>
      <h2>8. Contact</h2>
      <p>For privacy questions, contact Wordcare at info@wordcares.com or visit our Lahore office.</p>
    </article>
  );
}
