import type { Locale } from "@/i18n";
import { Breadcrumbs } from "./Breadcrumbs";
import { SiteHeader } from "./header-client";

/** A header and one quiet column, for the screens that have no prototype: legal pages, the 404 and the error screen. */
export function PlainPage({ title, crumbs, wide = false, children }: { title: string; /** A visible trail and its BreadcrumbList (NAV-02 / SCH-03): the legal pages have one. */ crumbs?: { locale: Locale; label: string; items: { name: string; path: string }[] }; /** A wider, tighter column for a long text (the privacy policy). */ wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="plain">
      <SiteHeader />
      <main className="wrap">
        {crumbs ? <Breadcrumbs {...crumbs} /> : null}
        <div className={wide ? "plain-in plain-in--wide" : "plain-in"}>
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
