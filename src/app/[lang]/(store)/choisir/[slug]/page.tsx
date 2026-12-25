import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Finder } from "@/components/guide/finder";
import { JsonLd } from "@/components/shared/json-ld";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { ProductGrid } from "@/components/store/product-card";
import { publicGuide } from "@convex/lib/guide";
import { Link } from "@/i18n/client";
import { localizePath, localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { buildGuidePage } from "@/lib/guide-page";
import { faqJsonLd, itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getGuides, getGuideSeoPage } from "@/server/queries/guides";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/choisir/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [page, seo, locale] = await Promise.all([getGuideSeoPage(slug), getSeoSettings(), getLocale()]);
  if (!page) return {};
  const t = await getDictionary(locale);
  const g = page.guide;
  const ar = locale === "ar";
  const title = ar ? g.title.ar || g.title.fr : g.title.fr;
  const steps = g.questions.filter((q) => q.enabled).length;
  return localizedMetadata({
    title,
    description: (ar ? g.metaDescription?.ar : g.metaDescription?.fr) || fmt(t.guide.pageMetaDescription, { title, count: steps }),
    path: `/choisir/${g.slug}`,
    // A buying guide with nothing in stock to show is not worth a search result.
    noIndex: page.inStock === 0,
    seo,
  });
}

export default async function GuideSeoPage({ params }: PageProps<"/[lang]/choisir/[slug]">) {
  const { slug } = await params;
  const [page, locale, seo, guides] = await Promise.all([getGuideSeoPage(slug), getLocale(), getSeoSettings(), getGuides()]);
  if (!page) notFound();
  const t = await getDictionary(locale);
  const g = page.guide;
  const ar = locale === "ar";
  const tr = (l?: { fr: string; ar: string }) => (l ? (ar ? l.ar || l.fr : l.fr) : "");
  const pg = publicGuide(g, locale);
  const { tables, notes, faq } = buildGuidePage(g, page.rows, locale, t);
  const title = tr(g.title);

  return (
    <div>
      {faq.length ? <JsonLd data={faqJsonLd(faq)} /> : null}
      {seo.sdItemList && page.featured.length ? <JsonLd data={itemListJsonLd(page.featured.map((p) => ({ path: localizePath(locale, `/produit/${p.slug}`), name: localName(locale, p) })), seo)} /> : null}
      <div className="container-page pt-4">
        <Breadcrumbs items={[{ name: t.guide.allGuides, path: "/choisir" }, { name: title, path: `/choisir/${g.slug}` }]} />
      </div>
      <header className="container-page grid gap-8 pb-8 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:pb-14">
        <div>
          <span className="grid size-14 place-items-center rounded-2xl bg-halo text-nova"><CategoryIcon name={g.icon} className="size-7" /></span>
          <h1 className="display mt-5 text-[2.2rem] sm:text-[3.2rem]">{title}</h1>
          <p className="mt-4 max-w-[58ch] text-[17px] leading-7 text-foreground/85">{tr(g.intro)}</p>
          {page.inStock ? <p className="mt-3 text-muted-foreground">{plural(locale, page.inStock, t.guide.models)}</p> : null}
        </div>
        <section aria-labelledby={`q-${g.key}`} className="rounded-[28px] bg-white p-5 ring-1 ring-rule sm:p-7">
          <p className="mb-3 text-[15px] font-semibold text-nova-strong">{t.guide.tryTitle} · {fmt(t.guide.tryText, { count: pg.questions.length })}</p>
          <Finder guide={pg} embedded headingLevel={2} />
        </section>
      </header>

      {tables.length ? (
        <section aria-labelledby="bref" className="bg-white py-12 sm:py-16">
          <div className="container-page max-w-4xl">
            <h2 id="bref" className="display text-[1.8rem] sm:text-[2.3rem]">{t.guide.tableTitle}</h2>
            {tables.map((tb) => (
              <div key={tb.id} className="mt-8">
                <h3 className="text-xl font-semibold">{tb.title}</h3>
                {tb.advice ? <p className="mt-2 max-w-[68ch] leading-7 text-foreground/85">{tb.advice}</p> : null}
                <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-rule">
                  <table className="w-full text-start text-[15px]">
                    <caption className="sr-only">{tb.question}</caption>
                    <thead className="bg-aube text-muted-foreground">
                      <tr><th scope="col" className="px-4 py-3 text-start font-medium">{t.guide.tableAnswer}</th><th scope="col" className="px-4 py-3 text-start font-medium">{t.guide.tableAim}</th><th scope="col" className="px-4 py-3 text-end font-medium">{t.guide.tableCount}</th></tr>
                    </thead>
                    <tbody>
                      {tb.rows.map((r) => (
                        <tr key={r.id} className="border-t border-rule">
                          <th scope="row" className="px-4 py-3 text-start font-medium">{r.answer}</th>
                          <td className="price px-4 py-3">{r.aim}</td>
                          <td className="price px-4 py-3 text-end text-muted-foreground">{plural(locale, r.count, t.guide.countModels)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            {notes.map((n) => (
              <div key={n.id} className="mt-8">
                <h3 className="text-xl font-semibold">{n.title}</h3>
                <p className="mt-2 max-w-[68ch] leading-7 text-foreground/85">{n.advice}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {page.featured.length ? (
        <section aria-labelledby="stock" className="container-page py-12 sm:py-16">
          <h2 id="stock" className="display mb-6 text-[1.8rem] sm:text-[2.3rem]">{t.guide.inStockTitle}</h2>
          <ProductGrid products={page.featured} />
        </section>
      ) : null}

      {faq.length ? (
        <section aria-labelledby="faq" className="bg-white py-12 sm:py-16">
          <div className="container-page max-w-3xl">
            <h2 id="faq" className="display mb-4 text-[1.8rem] sm:text-[2.3rem]">{t.guide.faqTitle}</h2>
            <div className="divide-y divide-rule">
              {faq.map((f, i) => (
                <details key={f.q} open={i === 0} className="group py-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
                  <p className="pb-4 leading-7 text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <nav aria-labelledby="others" className="container-page py-12">
        <h2 id="others" className="text-lg font-semibold">{t.guide.otherGuides}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {guides.filter((x) => x.key !== g.key).map((x) => (
            <li key={x.key}><Link href={`/choisir/${x.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-[15px] font-medium ring-1 ring-rule hover:ring-nova">{tr(x.title)}</Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
