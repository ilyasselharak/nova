import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Finder } from "@/components/guide/finder";
import { publicGuide } from "@convex/lib/guide";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/lib/seo-server";
import { getGuide } from "@/server/queries/guides";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;
export function generateStaticParams() {
  return [];
}

// The step-by-step tool. Not indexed: its indexable twin is the buying-guide page /choisir/<slug>.
export async function generateMetadata({ params }: PageProps<"/[lang]/guide/[key]">): Promise<Metadata> {
  const { key } = await params;
  const [g, seo, locale] = await Promise.all([getGuide(key), getSeoSettings(), getLocale()]);
  if (!g) return {};
  const t = await getDictionary(locale);
  const name = localName(locale, { name: g.name.fr, nameAr: g.name.ar });
  return localizedMetadata({
    title: fmt(t.guide.guideMetaTitle, { name, count: g.questions.filter((q) => q.enabled).length }),
    description: t.guide.heroText,
    path: `/guide/${g.key}`,
    noIndex: true,
    seo,
  });
}

export default async function GuidePage({ params }: PageProps<"/[lang]/guide/[key]">) {
  const { key } = await params;
  const [g, locale] = await Promise.all([getGuide(key), getLocale()]);
  if (!g) notFound();
  const t = await getDictionary(locale);
  const pg = publicGuide(g, locale);
  return (
    // has-sticky-cta hides the bottom navigation: the answers own the thumb zone here.
    <div className="has-sticky-cta">
      <div className="container-page max-w-3xl pb-16 pt-5 sm:pt-10">
        <p className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[15px]">
          <span className="font-semibold text-nova-strong">{pg.title}</span>
          <Link href={`/choisir/${g.slug}`} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">{t.guide.tableTitle}</Link>
        </p>
        <Finder guide={pg} />
      </div>
    </div>
  );
}
