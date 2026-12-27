"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { FaqList } from "@/components/home-client";
import { PriceChart } from "@/components/PriceChart";
import { fmt, localePath } from "@/i18n";
import { cairoDate, cairoTime, changeLine, poundsParts, pounds, productName, weightLabel } from "@/lib/format";
import { changeSinceUpdate, historyRows } from "@/lib/history-table";
import { useLivePrices } from "@/lib/live-prices";
import { useLiveProducts } from "@/lib/live-products";
import type { PriceHistory, Prices, Product } from "@/lib/types";
import { useI18n } from "./Providers";

/** Prices older than a day count as stale (PG-02), as on the gold page. */
const STALE_MS = 24 * 60 * 60 * 1000;

/** The weights the price table quotes: a gram, 100 g, a kilo and the troy ounce. */
const UNITS = [
  { key: "unitGram", grams: 1 },
  { key: "unit100g", grams: 100 },
  { key: "unitKilo", grams: 1000 },
  { key: "unitOunce", grams: 31.1035 },
] as const;

/**
 * The silver 999 price page (SLV-02): today's price and its change since the last update, the price
 * by weight, the chart with its numbers as a table, the silver pieces on sale, what moves the price,
 * and the questions. `faq` is the page's questions (the dashboard's, or the built-in ones).
 */
export function SilverPricesView({
  initial,
  history,
  products: rendered,
  faq,
  h1,
  children,
}: {
  initial: Prices;
  history: PriceHistory;
  products: Product[];
  faq: { q: string; a: string }[];
  h1?: string;
  children?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const { prices } = useLivePrices({ prices: initial });
  const products = useLiveProducts(rendered);
  const [now] = useState(() => Date.now());
  const silver = prices?.silver;
  if (!prices || !silver) return null;
  const stale = now - new Date(prices.updatedAt).getTime() > STALE_MS;
  // The change since the last update, as on the gold page and the ticker (PG-02): null with nothing to compare.
  const change = changeSinceUpdate(history.points, silver.buyPiastres);
  const changeText = change === null ? "—" : changeLine(change, locale, "").text;
  const down = change !== null && change < 0;
  const rows = historyRows(history.points);

  return (
    <div className="band-off pr-band">
      <div className="wrap">
        <Link className="back pdp-back" href={localePath(locale, `/gold-price-today`)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3 5 8l5 5" />
          </svg>
          {t.prices.backToGold}
        </Link>
        <section className="pr-head">
          <h1>{h1 || t.prices.silverTitle}</h1>

          <p>{t.prices.silverSub}</p>
          <p className="pr-updated">
            <span className="live" />
            {fmt(t.prices.updated, { time: cairoTime(prices.updatedAt), date: cairoDate(prices.updatedAt, locale) })}
          </p>
          {stale ? <p className="pr-note pr-stale" role="note">{fmt(t.prices.staleNote, { date: cairoDate(prices.updatedAt, locale) })}</p> : null}
        </section>

        <div className="pr-cards pr-silver">
          <article className="pr-card main">
            <h2 className="pr-k">{t.prices.silverCard}</h2>
            <b className="pr-buy">{poundsParts(silver.buyPiastres).full}</b>
            <span className="pr-unit">
              {t.board.buy} · {t.prices.perGram}
            </span>
            <div className="pr-pair">
              <span>{t.board.sell}</span>
              <em>{poundsParts(silver.sellPiastres).full}</em>
            </div>
            <span className={`pr-chg${change === null ? " none" : down ? " down" : ""}`}>
              {change === null ? "—" : changeLine(change, locale, t.prices.silverSince).text}
            </span>
          </article>
        </div>

        {children}

        <section className="pr-sec">
          <h2>{t.prices.silverTableTitle}</h2>
          <table className="pr-table">
            <thead>
              <tr>
                <th scope="col">{t.prices.weightCol}</th>
                <th scope="col">{t.prices.colBuy}</th>
                <th scope="col">{t.prices.colSell}</th>
                <th scope="col">{t.prices.colSince}</th>
              </tr>
            </thead>
            <tbody>
              {UNITS.map((unit) => (
                <tr key={unit.key}>
                  <th scope="row">{t.prices[unit.key]}</th>
                  <td>{poundsParts(Math.round(silver.buyPiastres * unit.grams)).full}</td>
                  <td>{poundsParts(Math.round(silver.sellPiastres * unit.grams)).full}</td>
                  <td className={`pr-today${down ? " down" : ""}`}>{changeText}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pr-note">{t.prices.perGram} · {t.prices.silverSub}</p>
        </section>

        <section className="pr-sec">
          <h2>{t.prices.chartSilver}</h2>
          <PriceChart metal="silver" initial={history} initialDays={30} initialPrices={prices} />
          {/* The chart's numbers as a table, for readers and search engines (SLV-02): the last price of each day. */}
          {rows.length > 0 ? (
            <details className="pr-history">
              <summary>{t.prices.silverHistoryTable}</summary>
              <table className="pr-table">
                <thead>
                  <tr>
                    <th scope="col">{t.prices.historyDay}</th>
                    <th scope="col">{t.prices.silverHistoryBuy}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((point) => (
                    <tr key={point.at}>
                      <th scope="row">{cairoDate(point.at, locale)}</th>
                      <td>{poundsParts(point.buyPiastres).full}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : null}
        </section>

        {products.length > 0 ? (
          <section className="pr-sec">
            <h2>{t.prices.silverPiecesTitle}</h2>
            <div className="pdp-table-wrap">
              <table className="pr-table">
                <thead>
                  <tr>
                    <th scope="col">{t.making.colProduct}</th>
                    <th scope="col">{t.compare.brand}</th>
                    <th scope="col">{t.compare.weight}</th>
                    <th scope="col">{t.compare.price}</th>
                    <th scope="col">{t.weight.stock}</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <th scope="row">
                        <Link className="pr-row-link" href={localePath(locale, `/shop/${p.slug}`)}>
                          {productName(p, locale)}
                        </Link>
                      </th>
                      <td className="pr-text">{(locale === "ar" ? p.manufacturerAr : p.manufacturerEn) || "—"}</td>
                      <td>{weightLabel(p.weightGrams, t)}</td>
                      <td>{pounds(p.pricePiastres)} <small>{t.product.egp}</small></td>
                      <td className="pr-text">{p.inStock === false ? t.weight.outOfStock : t.weight.inStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <section className="pr-sec pr-read">
          <h2>{t.prices.silverMovesTitle}</h2>
          {t.prices.silverMovesBody.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        {faq.length > 0 ? (
          <section className="pr-sec">
            <h2>{t.pages.faqTitle}</h2>
            <FaqList items={faq} id="silver-faq" />
          </section>
        ) : null}

        <Link className="gold-btn pr-cta" href={localePath(locale, `/silver`)}>
          {t.prices.shopSilver}
        </Link>
      </div>
    </div>
  );
}
