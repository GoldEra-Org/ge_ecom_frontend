import type { Metadata } from "next";
import { routeParams } from "@/lib/seo";
import { notFound } from "next/navigation";
import { priceVars } from "@/lib/seo-data";
import { seoMetadata } from "@/lib/seo-page";
import { LegalPage } from "@/components/LegalPage";
import { hasLocale } from "@/i18n";
import { getTexts } from "@/lib/site-texts";

export async function generateMetadata({ params }: PageProps<"/[locale]/terms">): Promise<Metadata> {
  const { locale, query } = await routeParams(params);
  if (!hasLocale(locale)) return {};
  const t = await getTexts(locale);
  return seoMetadata({ locale, query, path: "/terms", type: "static", entryType: "static", key: "terms", vars: { ...priceVars(null, locale), name: t.seoNames.terms }, defaults: { description: t.seoDefaults.terms } });
}

// The terms are edited in the dashboard (SEO → Content → Terms and conditions). Until a text is saved
// for the language, the page says so in the prototype's own "to confirm" style.
export default async function TermsPage({ params }: PageProps<"/[locale]/terms">) {
  const { locale } = await routeParams(params);
  if (!hasLocale(locale)) notFound();
  const t = await getTexts(locale);
  return (
    <LegalPage
      locale={locale}
      pageKey="terms"
      path="/terms"
      defaultTitle={t.legal.termsTitle}
      fallback={
        <p>
          <span className="tbc">{t.legal.pending}</span>
        </p>
      }
    />
  );
}
