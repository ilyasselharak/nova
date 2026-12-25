import { ArrowUpRight, Search } from "lucide-react";
import { Star } from "@/components/guide/star";
import { CategoryIcon } from "@/components/shared/category-icon";
import { JsonLd } from "@/components/shared/json-ld";
import { ProductRail } from "@/components/store/product-card";
import { Link } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { imageUrl } from "@/lib/images";
import { itemListJsonLd, keywordList } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getHomeCollections } from "@/server/queries/catalog";
import { getGuides } from "@/server/queries/guides";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;

export async function generateMetadata() {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const t = await getDictionary(locale);
  const ogKey = seo.homeOgImageKey || seo.ogImageKey;
  // Homepage SEO is edited in Admin → SEO → Page d'accueil (French and Arabic); empty = built-in text.
  const ar = locale === "ar";
  return localizedMetadata({
    title: ar ? seo.homeTitleAr || `${t.home.metaTitle} | ${t.brand.name}` : seo.homeTitle || `${t.home.metaTitle} | ${t.brand.name}`,
    absoluteTitle: true,
    description: ar ? seo.homeDescriptionAr || t.home.metaDescription : seo.homeDescription || t.home.metaDescription,
    path: "/",
    keywords: ar ? keywordList(seo.homeKeywordsAr, seo.defaultKeywordsAr) : keywordList(seo.homeKeywords, seo.defaultKeywords),
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    ogTitle: ar ? seo.homeOgTitleAr || seo.ogTitleAr : seo.homeOgTitle || seo.ogTitle,
    ogDescription: ar ? seo.homeOgDescriptionAr || seo.ogDescriptionAr : seo.homeOgDescription || seo.ogDescription,
    seo,
  });
}

export default async function HomePage() {
  const locale = await getLocale();
  const [t, guides, collections, seo] = await Promise.all([getDictionary(locale), getGuides(), getHomeCollections(), getSeoSettings()]);
  const ar = locale === "ar";
  const tr = (l: { fr: string; ar: string }) => (ar ? l.ar || l.fr : l.fr);
  const h1 = (ar ? seo.homeH1Ar : seo.homeH1) || t.home.heroTitle;
  const seoText = ar ? seo.homeSeoTextAr : seo.homeSeoText;
  const seoParagraphs = seoText ? seoText.split(/\n{2,}/) : [t.home.seoText1, t.home.seoText2];
  const how = [t.home.how1, t.home.how2, t.home.how3];

  return (
    <>
      {seo.sdItemList && guides.length ? <JsonLd data={itemListJsonLd(guides.map((g) => ({ path: localizePath(locale, `/choisir/${g.slug}`), name: tr(g.title) })), seo)} /> : null}

      {/* The hero is the question itself: "I'm looking for…" and the answers are the appliances. */}
      <section className="relative overflow-hidden pb-12 pt-8 sm:pb-16 sm:pt-14" aria-labelledby="home-h1">
        <Star className="pointer-events-none absolute -top-10 end-[-3rem] size-56 text-halo sm:size-80" />
        <div className="container-page relative">
          <h1 id="home-h1" className="display text-[clamp(2.6rem,9vw,4.6rem)] leading-[1.02]">{h1}</h1>
          <p className="mt-3 max-w-[36rem] text-[17px] leading-7 text-foreground/80">{t.guide.heroText}</p>
          {guides.length ? (
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {guides.map((g) => (
                <li key={g.key}>
                  <Link href={`/guide/${g.key}`} aria-label={fmt(t.guide.startNamed, { name: tr(g.name) })} className="answer tile h-full min-h-32">
                    <CategoryIcon name={g.icon} className="size-7 text-nova" />
                    <span>
                      <span className="block text-[17px] font-semibold leading-snug sm:text-lg">{tr(g.article)}</span>
                      <span className="mt-1 block text-[13px] text-muted-foreground">{plural(locale, g.steps, t.guide.stepsCount)}</span>
                    </span>
                  </Link>
                </li>
              ))}
              <li className="col-span-2 sm:col-span-3 lg:col-span-5">
                <Link href="/recherche" className="flex min-h-16 items-center gap-3 rounded-2xl px-4 text-[17px] font-semibold text-nova-strong ring-1 ring-rule hover:bg-white">
                  <Search className="size-5" aria-hidden />
                  <span className="flex-1">{t.guide.knowWhat}<span className="block text-[14px] font-normal text-muted-foreground">{t.guide.knowWhatHint}</span></span>
                  <ArrowUpRight className="size-5 rtl:-scale-x-100" aria-hidden />
                </Link>
              </li>
            </ul>
          ) : (
            <Link href="/recherche" className="mt-8 inline-flex h-12 items-center rounded-full bg-nova px-6 font-semibold text-white">{t.guide.knowWhat}</Link>
          )}
        </div>
      </section>

      <section className="bg-ink py-12 text-white sm:py-16" aria-labelledby="home-how">
        <div className="container-page">
          <h2 id="home-how" className="display text-[1.9rem] sm:text-[2.4rem]">{t.home.howTitle}</h2>
          <ol className="mt-7 grid gap-6 sm:grid-cols-3">
            {how.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-lg font-semibold text-white" aria-hidden>{i + 1}</span>
                <p className="pt-1.5 leading-7 text-white/85">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {collections.deals.length ? (
        <section className="container-page py-12 sm:py-16" aria-labelledby="home-deals">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
            <h2 id="home-deals" className="display text-[1.9rem] sm:text-[2.4rem]">{t.home.dealsTitle}</h2>
            <Link href="/promotions" className="py-1 text-[15px] font-semibold text-nova-strong underline decoration-2 underline-offset-4">{t.home.dealsLink}</Link>
            <p className="w-full text-muted-foreground">{t.home.dealsText}</p>
          </div>
          <ProductRail products={collections.deals} />
        </section>
      ) : null}

      {guides.length ? (
        <section className="bg-white py-12 sm:py-16" aria-labelledby="home-guides">
          <div className="container-page max-w-4xl">
            <h2 id="home-guides" className="display text-[1.9rem] sm:text-[2.4rem]">{t.home.guidesTitle}</h2>
            <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.home.guidesText}</p>
            <ul className="mt-6 divide-y divide-rule border-y border-rule">
              {guides.map((g) => (
                <li key={g.key}>
                  <Link href={`/choisir/${g.slug}`} className="flex min-h-14 items-center gap-3 py-3 text-[17px] hover:text-nova-strong">
                    <CategoryIcon name={g.icon} className="size-5 shrink-0 text-nova" />
                    <span className="flex-1">{tr(g.title)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="home-seo">
        <div className="container-page max-w-3xl py-12">
          <h2 id="home-seo" className="text-2xl font-semibold">{(ar ? seo.homeSeoHeadingAr : seo.homeSeoHeading) || t.home.seoTitle}</h2>
          {seoParagraphs.map((p, i) => <p key={i} className="mt-4 leading-7 text-foreground/85">{p}</p>)}
        </div>
      </section>
    </>
  );
}
