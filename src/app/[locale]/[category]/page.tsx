import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/header-client";
import { EntryFaq, EntryHeadCode, entryH1, EntryIntro, JsonLd } from "@/components/seo-blocks";
import { ShopGrid } from "@/components/ShopGrid";
import { type Dict, fmt, hasLocale, type Locale, localePath } from "@/i18n";
import { categoryList } from "@/lib/analytics";
import { pounds, productName } from "@/lib/format";
import { isSilver } from "@/lib/kinds";
import { breadcrumbList, itemListJsonLd, routeParams } from "@/lib/seo";
import { getSeoEntry, getWeightList, isBar, priceVars, type Weight } from "@/lib/seo-data";
import { seoMetadata } from "@/lib/seo-page";
import { getArticles, getPricesOrNull, getProducts } from "@/lib/server-api";
import { CATEGORY_URLS, mergeBars, SHOP_LINKS, SILVER } from "@/lib/shop-links";
import { getTexts } from "@/lib/site-texts";
import { ArticleCards } from "@/components/home-sections";
import { CategoryPriceTable } from "@/components/CategoryPriceTable";
import type { Product } from "@/lib/types";

/** The page's pieces: silver by its metal, else those of any of the page's category slugs. */
const pick = (products: Product[], slugs: readonly string[]) =>
  products.filter((p) => (slugs[0] === SILVER ? isSilver(p) : slugs.includes(p.category)));

/** Each category's own name for search ({name} in its template). */
const SEO_NAME: Record<string, keyof Dict["seoNames"]> = {
  "gold-bars": "goldBars",
  "gold-coins": "goldCoins",
  "gold-bar-pendants": "pendants",
  silver: "silver",
};

/**
 * The heading: the category's own name from the catalogue, else (silver, or a category with no
 * piece on sale right now) the menu's name for the link, so a link in the menu never leads nowhere.
 */
function pageName(t: Dict, locale: Locale, url: string, slugs: readonly string[], products: Product[]): string {
  if (slugs[0] !== SILVER && products.length > 0) {
    return locale === "ar" ? products[0].categoryNameAr : products[0].categoryNameEn;
  }
  const link = SHOP_LINKS.find((l) => l.path === `/${url}`);
  return link ? t.nav[link.label] : t.nav.shop;
}

// Built on the first visit and cached like every public page (TEC-02): without this list the page
// would be rendered on every request.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[category]">): Promise<Metadata> {
  const { locale, query, category } = await routeParams(params);
  if (!hasLocale(locale) || !CATEGORY_URLS[category]) return {};
  const [t, products, prices] = await Promise.all([getTexts(locale), getProducts(), getPricesOrNull()]);
  const shown = pick(products, CATEGORY_URLS[category]);
  return seoMetadata({
    locale,
    query,
    path: `/${category}`,
    type: "category",
    entryType: "category",
    key: category,
    vars: { ...priceVars(prices, locale), name: t.seoNames[SEO_NAME[category]] },
    // An empty category is noindex until it has products (IDX-05, PG-06).
    noindex: shown.length === 0,
  });
}

/** The weight tiles of the bars hub (PG-03): each weight's from-price, linking to its own page. */
function WeightTiles({ weights, bars, locale, t }: { weights: Weight[]; bars: Product[]; locale: Locale; t: Dict }) {
  if (!weights.length) return null;
  return (
    <div className="brands weight-tiles">
      {weights.map((w) => {
        const from = Math.min(...bars.filter((p) => p.weightGrams === w.grams).map((p) => p.pricePiastres));
        return (
          <Link className="brand-card" key={w.slug} href={localePath(locale, `/gold-bars/${w.slug}`)}>
            <b>{w.label[locale]}</b>
            <span>{Number.isFinite(from) ? `${t.weight.from} ${pounds(from)} ${t.product.egp}` : fmt(t.brands.pieces, { n: w.productCount })}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default async function CategoryPage({ params }: PageProps<"/[locale]/[category]">) {
  const { locale, category } = await routeParams(params);
  if (!hasLocale(locale)) notFound();
  const slugs = CATEGORY_URLS[category];
  if (!slugs) notFound();
  const [t, entry, raw] = await Promise.all([getTexts(locale), getSeoEntry("category", category), getProducts()]);
  // Every bar under one Bars filter: the hub has small bars merged in (TEC-05).
  const all = mergeBars(raw);
  const products = pick(raw, slugs);
  const bars = category === "gold-bars" ? raw.filter(isBar) : [];
  const weights = category === "gold-bars" ? await getWeightList(raw) : [];
  // The price table (PG-03 / PG-05): bars by weight, coins by size so the brands sit side by side, cheapest first.
  const tableRows = (category === "gold-bars" ? bars : category === "gold-coins" ? products.filter((p) => !isSilver(p)) : [])
    .slice()
    .sort((a, b) => (category === "gold-coins" ? b.weightGrams - a.weightGrams : a.weightGrams - b.weightGrams) || a.pricePiastres - b.pricePiastres);
  // The bars hub links 2-3 guides (PG-03); none when the guides cannot be read, never a failed page.
  const guides = category === "gold-bars" ? (await getArticles().catch(() => [])).slice(0, 3) : [];
  // The menu links every one of these pages, so each stays up (its filter empty) with none on sale.
  const name = entryH1(entry, locale, pageName(t, locale, category, slugs, mergeBars(products)));
  // The grid gets every piece, with all the shop's filters, and starts on this page's own: the
  // category its pieces are in (whichever of its slugs that is), else an empty filter.
  const initial = mergeBars(products)[0]?.category ?? (slugs[0] === SILVER ? "silver" : slugs[0]);

  // The visible trail and its BreadcrumbList (NAV-02): Home › Shop › this category.
  const trail = [
    { name: t.pdp.home, path: "/", locale },
    { name: t.nav.shop, path: "/shop", locale },
    { name: entry?.breadcrumbLabel?.[locale] || name, path: `/${category}`, locale },
  ];

  return (
    <div className="page buy-page">
      <JsonLd
        data={[
          breadcrumbList(trail),
          ...(products.length ? [itemListJsonLd(locale, products.map((p) => ({ name: productName(p, locale), path: `/shop/${p.slug}` })))] : []),
        ]}
      />
      <EntryHeadCode entry={entry} />
      <SiteHeader />
      <div className="band-off">
        <div className="wrap">
          <nav className="pr-crumb" aria-label={t.pdp.breadcrumb}>
            <Link href={localePath(locale, "")}>{trail[0].name}</Link>
            <span aria-hidden="true">›</span>
            <Link href={localePath(locale, "/shop")}>{trail[1].name}</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{trail[2].name}</span>
          </nav>
          <section style={{ paddingTop: "var(--s4)" }}>
            <ShopGrid
              products={all}
              initial={initial}
              list={categoryList(category)}
              heading={{ name, allHref: localePath(locale, "/shop") }}
              intro={<EntryIntro entry={entry} locale={locale} />}
              before={<WeightTiles weights={weights} bars={bars} locale={locale} t={t} />}
            />
            <CategoryPriceTable products={tableRows} locale={locale} t={t} title={category === "gold-coins" ? t.categoryTable.coinsTitle : t.categoryTable.barsTitle} />
            {guides.length ? (
              <section className="pr-sec">
                <h2>{t.articles.title}</h2>
                <ArticleCards articles={guides} locale={locale} t={t} />
                <p className="pr-note">
                  <Link className="pr-row-link" href={localePath(locale, "/guides")}>{t.articles.all}</Link>
                </p>
              </section>
            ) : null}
            <EntryFaq entry={entry} locale={locale} title={t.pages.faqTitle} />
            <div className="assure">
              {t.shop.assure.map((item) => (
                <div className="as" key={item.t}>
                  <span>{item.t}</span>
                  <p>{item.d}</p>
                </div>
              ))}
            </div>
            <p className="buy-note">{t.shop.note}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
