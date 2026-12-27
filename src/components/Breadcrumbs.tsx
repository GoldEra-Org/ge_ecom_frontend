import Link from "next/link";
import { JsonLd } from "@/components/seo-blocks";
import { localePath, type Locale } from "@/i18n";
import { breadcrumbList } from "@/lib/seo";

/**
 * The visible trail of a page (NAV-02): every step but the last is a link, the last is the page
 * itself. `withSchema` adds the matching BreadcrumbList (SCH-03), for pages that carry no other
 * structured data of their own; pages that merge it into a larger list pass it false.
 */
export function Breadcrumbs({
  locale,
  label,
  items,
  withSchema = true,
}: {
  locale: Locale;
  /** The nav's accessible name (t.pdp.breadcrumb). */
  label: string;
  /** Home first, the current page last; `path` is the address without its language. */
  items: { name: string; path: string }[];
  withSchema?: boolean;
}) {
  return (
    <>
      {withSchema ? <JsonLd data={breadcrumbList(items.map((item) => ({ ...item, locale })))} /> : null}
      <nav className="pr-crumb" aria-label={label}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <span key={item.path} style={{ display: "contents" }}>
              {i > 0 ? <span aria-hidden="true">›</span> : null}
              {last ? <span aria-current="page">{item.name}</span> : <Link href={localePath(locale, item.path === "/" ? "" : item.path)}>{item.name}</Link>}
            </span>
          );
        })}
      </nav>
    </>
  );
}
