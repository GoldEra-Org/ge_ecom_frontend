import type { Locale } from "@/i18n";
import { getPage } from "@/lib/seo-data";
import { getTexts } from "@/lib/site-texts";
import { PlainPage } from "./PlainPage";

/**
 * A legal page (privacy policy, terms) whose title and text are edited in the dashboard (SEO → Content).
 * The text comes from GET /pages/:key, already cleaned by the backend, and a save in the dashboard
 * refreshes it at once (tag `page:<key>`). With no text saved for this language, `fallback` stands in,
 * so the page is never empty (the backend down, or a text cleared on purpose).
 */
export async function LegalPage({
  locale,
  pageKey,
  path,
  defaultTitle,
  fallback,
}: {
  locale: Locale;
  pageKey: "privacy" | "terms";
  path: string;
  defaultTitle: string;
  fallback: React.ReactNode;
}) {
  const [t, page] = await Promise.all([getTexts(locale), getPage(pageKey)]);
  const title = page?.title?.[locale]?.trim() || defaultTitle;
  const body = page?.bodyHtml?.[locale]?.trim();
  return (
    <PlainPage wide title={title} crumbs={{ locale, label: t.pdp.breadcrumb, items: [{ name: t.pdp.home, path: "/" }, { name: title, path }] }}>
      {body ? <div className="policy-html" dangerouslySetInnerHTML={{ __html: body }} /> : fallback}
    </PlainPage>
  );
}
