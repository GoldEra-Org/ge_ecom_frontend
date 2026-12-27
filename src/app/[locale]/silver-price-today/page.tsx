import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/header-client";
import { EntryHeadCode, entryH1, EntryIntro, JsonLd } from "@/components/seo-blocks";
import { SilverPricesView } from "@/components/silver-prices-live";
import { fmt, hasLocale } from "@/i18n";
import { cairoDate, cairoTime, poundsParts } from "@/lib/format";
import { isSilver } from "@/lib/kinds";
import { breadcrumbList, faqPageJsonLd, webPageJsonLd, routeParams } from "@/lib/seo";
import { getSeoEntry, priceVars } from "@/lib/seo-data";
import { seoMetadata } from "@/lib/seo-page";
import { getPrices, getPricesOrNull, getPriceHistory, getProducts } from "@/lib/server-api";
import { getTexts } from "@/lib/site-texts";

export async function generateMetadata({ params }: PageProps<"/[locale]/silver-price-today">): Promise<Metadata> {
  const { locale, query } = await routeParams(params);
  if (!hasLocale(locale)) return {};
  const [t, prices] = await Promise.all([getTexts(locale), getPricesOrNull()]);
  return seoMetadata({
    locale,
    query,
    path: "/silver-price-today",
    type: "static",
    entryType: "static",
    key: "silver-price-today",
    // The silver price in the description (SLV-02): silver only, with the live price and the day of the last update.
    vars: {
      ...priceVars(prices, locale),
      name: t.seoNames.silverPrice,
      silver_buy: prices ? poundsParts(prices.silver.buyPiastres).full : "",
      silver_sell: prices ? poundsParts(prices.silver.sellPiastres).full : "",
      updated: prices ? cairoDate(prices.updatedAt, locale) : "",
    },
    defaults: { description: t.seoDefaults.silver },
  });
}

export default async function SilverPricesPage({ params }: PageProps<"/[locale]/silver-price-today">) {
  const { locale } = await routeParams(params);
  if (!hasLocale(locale)) notFound();
  const [t, entry, prices, history, catalogue] = await Promise.all([getTexts(locale), getSeoEntry("static", "silver-price-today"), getPrices(), getPriceHistory("silver", 30), getProducts()]);
  const name = entryH1(entry, locale, t.prices.silverTitle);
  // Every silver piece, lightest first (SLV-02), and the page's questions: the dashboard's when it has
  // saved some, else the built-in ones with today's price in the first answer.
  const pieces = catalogue.filter(isSilver).sort((a, b) => a.weightGrams - b.weightGrams || a.pricePiastres - b.pricePiastres);
  const saved = (entry?.faq ?? []).map((f) => ({ q: f.q?.[locale] ?? "", a: f.a?.[locale] ?? "" })).filter((f) => f.q.trim() && f.a.trim());
  const answers = { date: cairoDate(prices.updatedAt, locale), time: cairoTime(prices.updatedAt), buy: poundsParts(prices.silver.buyPiastres).full, sell: poundsParts(prices.silver.sellPiastres).full };
  const faq = saved.length ? saved : t.prices.silverFaq.map((f) => ({ q: fmt(f.q, answers), a: fmt(f.a, answers) }));
  return (
    <div className="page buy-page">
      <JsonLd
        data={[
          webPageJsonLd({ locale, path: "/silver-price-today", name, dateModified: prices.updatedAt }),
          breadcrumbList([
            { name: t.prices.crumbHome, path: "/", locale },
            { name: entry?.breadcrumbLabel?.[locale] || t.prices.silverTitle, path: "/silver-price-today", locale },
          ]),
          faqPageJsonLd(faq),
        ]}
      />
      <EntryHeadCode entry={entry} />
      <SiteHeader />
      <SilverPricesView initial={prices} history={history} products={pieces} faq={faq} h1={name}>
        <EntryIntro entry={entry} locale={locale} />
      </SilverPricesView>
    </div>
  );
}
