import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="site-shell policy-page">
        <p className="eyebrow">Fluentio</p>
        <h1>Terms of Service</h1>
        <p className="page-intro">
          These terms govern access to Fluentio’s language exam preparation tools, original practice questions, and AI tutoring features.
        </p>

        <section>
          <h2>1. Educational purpose &amp; exam affiliations</h2>
          <p>
            Fluentio provides original, syllabus-aligned preparation materials for JLPT, DELE, and DALF examinations. Fluentio is not affiliated with, endorsed by, or an official testing provider for JEES, the Japan Foundation, Instituto Cervantes, or France Éducation international. Readiness metrics are estimates derived from your recorded practice and do not guarantee an official test score.
          </p>
        </section>

        <section>
          <h2>2. Accounts &amp; acceptable use</h2>
          <p>
            You are responsible for maintaining the confidentiality of your credentials and for activity performed under your account. Automated scraping, bulk redistribution of practice items, or attempts to bypass server rate limits and access controls are prohibited.
          </p>
        </section>

        <section>
          <h2>3. AI tutor guidance</h2>
          <p>
            AI tutor conversations generate automated language explanations and role-play prompts for study purposes. Always confirm official exam registration deadlines, scoring rules, and test-center regulations directly with the relevant exam authority.
          </p>
        </section>

        <section>
          <h2>4. Data export &amp; account deletion</h2>
          <p>
            You may export your recorded study data or permanently delete your account at any time from{" "}
            <Link className="text-link" href="/settings">Account &amp; settings</Link>.
          </p>
        </section>

        <Link className="text-link" href="/">Return to Fluentio</Link>
      </main>
      <SiteFooter />
    </>
  );
}
