import Link from "next/link";
import { type Dict, localePath, type Locale } from "@/i18n";
import { karatLabel, pounds, productName, weightText } from "@/lib/format";
import type { Product } from "@/lib/types";

/** The weight as the piece is sold: the usual fractions, else up to two decimals (a 15.55 g bar is not "15.6"). */
function tableWeight(grams: number, t: Dict): string {
  const text = [0.25, 0.5, 0.75].includes(grams) ? weightText(grams) : String(Math.round(grams * 100) / 100);
  return `${text} ${grams <= 1 ? t.product.gram : t.product.grams}`;
}

/**
 * A plain price table of a category's pieces, from the catalogue (PG-03 / PG-05): the piece, its
 * brand, weight, karat and price today, each row linking to the piece. It answers the "price today"
 * searches in the page's own HTML, and puts the brands side by side. Nothing when there are no pieces.
 */
export function CategoryPriceTable({ products, locale, t, title }: { products: Product[]; locale: Locale; t: Dict; title: string }) {
  if (!products.length) return null;
  return (
    <section className="pr-sec">
      <h2>{title}</h2>
      <div className="pdp-table-wrap">
        <table className="pr-table">
          <thead>
            <tr>
              <th scope="col">{t.categoryTable.product}</th>
              <th scope="col">{t.categoryTable.brand}</th>
              <th scope="col">{t.categoryTable.weight}</th>
              <th scope="col">{t.categoryTable.karat}</th>
              <th scope="col">{t.categoryTable.price}</th>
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
                <td>{tableWeight(p.weightGrams, t)}</td>
                <td>{karatLabel(p.karat, t)}</td>
                <td>{pounds(p.pricePiastres)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pr-note">{t.categoryTable.note}</p>
    </section>
  );
}
