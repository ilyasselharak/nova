import type { Metadata } from "next";
import { CategoryIcon } from "@/components/shared/category-icon";
import { PageBand } from "@/components/store/page-band";
import { Link } from "@/i18n/client";
import { plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/lib/seo-server";
import { getGuides } from "@/server/queries/guides";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const [seo, t] = await Promise.all([getSeoSettings(), getDictionary()]);
  return localizedMetadata({ title: t.home.guidesTitle, description: t.home.guidesText, path: "/choisir", seo });
}

/** Every buying guide, one line each. */
export default async function GuidesIndex() {
  const [guides, locale] = await Promise.all([getGuides(), getLocale()]);
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  return (
    <>
      <PageBand crumbs={[{ name: t.guide.allGuides, path: "/choisir" }]} title={t.home.guidesTitle} text={t.home.guidesText} />
      <div className="container-page max-w-4xl pb-16 pt-4">
        <ul className="divide-y divide-rule rounded-[28px] bg-white ring-1 ring-rule">
          {guides.map((g) => (
            <li key={g.key}>
              <Link href={`/choisir/${g.slug}`} className="flex items-center gap-4 p-4 hover:bg-aube sm:p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-halo text-nova"><CategoryIcon name={g.icon} className="size-6" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold">{ar ? g.title.ar || g.title.fr : g.title.fr}</span>
                  <span className="block text-[15px] text-muted-foreground">{plural(locale, g.count, t.guide.models)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
