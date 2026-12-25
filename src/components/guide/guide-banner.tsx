import { CategoryIcon } from "@/components/shared/category-icon";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import type { GuideSummary } from "@/server/queries/guides";

/** "Pas sûr ? Lancer le guide" strip, shown on listings and product pages. */
export async function GuideBanner({ guide }: { guide: GuideSummary }) {
  const locale = await getLocale();
  const t = await getDictionary(locale);
  const name = localName(locale, { name: guide.name.fr, nameAr: guide.name.ar });
  return (
    <Link href={`/guide/${guide.key}`} className="group flex items-center gap-4 rounded-[22px] bg-white p-4 ring-1 ring-rule transition-colors hover:ring-nova sm:p-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-halo text-nova"><CategoryIcon name={guide.icon} className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-muted-foreground">{t.guide.launchFor}</span>
        <span className="block text-lg font-semibold leading-6">{locale === "ar" ? guide.title.ar || guide.title.fr : guide.title.fr}</span>
      </span>
      <span className="hidden shrink-0 rounded-full bg-nova px-4 py-2.5 text-[15px] font-semibold text-white group-hover:bg-nova-strong sm:inline-block">{fmt(t.guide.startNamed, { name })}</span>
    </Link>
  );
}
