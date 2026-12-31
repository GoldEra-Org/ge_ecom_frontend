import type { Metadata } from "next";
import { routeParams } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getBusiness, priceVars } from "@/lib/seo-data";
import { seoMetadata } from "@/lib/seo-page";
import { LegalPage } from "@/components/LegalPage";
import { hasLocale } from "@/i18n";
import { getTexts } from "@/lib/site-texts";

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale, query } = await routeParams(params);
  if (!hasLocale(locale)) return {};
  const t = await getTexts(locale);
  return seoMetadata({ locale, query, path: "/privacy", type: "static", entryType: "static", key: "privacy", vars: { ...priceVars(null, locale), name: t.seoNames.privacy }, defaults: { description: t.seoDefaults.privacy } });
}

// The policy is edited in the dashboard (SEO → Content → Privacy policy). The text below is only the
// fallback: it shows when no text is saved for the language, so the page is never empty.
export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await routeParams(params);
  if (!hasLocale(locale)) notFound();
  const [t, business] = await Promise.all([getTexts(locale), getBusiness()]);
  const { intro, sections } = t.legal.privacy;
  return (
    <LegalPage
      locale={locale}
      pageKey="privacy"
      path="/privacy"
      defaultTitle={t.legal.privacyTitle}
      fallback={
        <>
          <p>{intro}</p>
          {sections.map((section, index) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              {section.text.map((paragraph, i) => (
                <p key={i}>
                  {paragraph}
                  {/* The contact section's sentence ends where the email begins. */}
                  {index === sections.length - 1 && i === section.text.length - 1 && business.email ? (
                    <>
                      {" "}
                      <a href={`mailto:${business.email}`} dir="ltr">{business.email}</a>
                      .
                    </>
                  ) : null}
                </p>
              ))}
            </section>
          ))}
        </>
      }
    />
  );
}
